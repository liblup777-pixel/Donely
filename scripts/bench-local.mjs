// Run with @electric-sql/pglite installed locally. Synthetic fixtures, loopback only.
// Measures a synchronized burst against one WASM Postgres engine, not Supabase capacity.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { createServer, Agent, get } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = readFileSync(
  new URL("../supabase/performance.sql", import.meta.url),
  "utf8",
);
await db.exec(`
create role anon; create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select '11111111-1111-1111-1111-111111111111'::uuid$$;
create table auth.users(id uuid primary key);
create table listings(id text primary key,owner_id uuid,created_at timestamptz,kind text,deal text,title text,city text,address text,price numeric,description text,details jsonb,photos text[]);
create table chats(id text primary key,owner_id uuid,peer_id uuid,updated_at timestamptz);
create table messages(id text primary key,chat_id text,created_at timestamptz,sender_id uuid,text text,read boolean);
${sql}
insert into listings select i::text,auth.uid(),now()-i*interval '1 minute','service','sell','Item '||i,'kyrenia',null,i,repeat('sample ',50),'{}',array['https://example.test/a.jpg','https://example.test/b.jpg'] from generate_series(1,2000) i;
insert into chats select i::text,auth.uid(),null,now() from generate_series(1,200) i;
insert into messages select i::text,((i-1)/100+1)::text,now()-i*interval '1 minute',auth.uid(),repeat('sample ',12),false from generate_series(1,20000) i;
analyze listings; analyze messages;
`);
const feed = 'select feed_page(\'{"kinds":["service"]}\') as page';
const page = async (q, args) => (await db.query(q, args)).rows[0].page;
const first = await page(feed);
assert.equal(first.rows.length, 20);
assert.equal(
  (
    await page("select feed_page($1,$2,$3) as page", [
      { kinds: ["service"] },
      first.rows[19].created_at,
      "20",
    ])
  ).rows[0].id,
  "21",
);
assert.equal(
  (
    await page("select feed_page($1) as page", [
      { kinds: ["service"], search: "Item 1999" },
    ])
  ).rows[0].id,
  "1999",
);
const chat = "select chat_page($1) as page";
assert.equal((await page(chat, ["1"])).rows.length, 50);
assert.equal(
  (await page("select chat_page('1','50','older') as page")).rows[0].id,
  "100",
);
assert.equal(
  (await page("select chat_page('1','51','newer') as page")).rows[49].id,
  "1",
);
assert(
  (await page("select chat_page('1','70','around') as page")).rows.some(
    (m) => m.id === "70",
  ),
);
const server = createServer(async (req, res) => {
  if (req.url === "/warm") {
    res.end();
    return;
  }
  try {
    const id = Number(req.url.slice(1));
    const data =
      id % 5 === 0
        ? await page(chat, [String(1 + ((id / 5) % 200))])
        : await page(feed);
    res.end(JSON.stringify(data));
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(0, "127.0.0.1", 2048);
await once(server, "listening");
async function run(n) {
  const errors = new Set();
  const agents = Array.from(
    { length: n },
    () => new Agent({ keepAlive: true, maxSockets: 1 }),
  );
  const request = (i, path) =>
    new Promise((resolve, reject) => {
      get(
        {
          host: "127.0.0.1",
          port: server.address().port,
          agent: agents[i],
          path,
          signal: AbortSignal.timeout(60000),
        },
        (res) => {
          let body = "";
          res.on("data", (chunk) => (body += chunk));
          res.on("error", reject);
          res.on("end", () => resolve(body));
        },
      ).on("error", reject);
    });
  if (!process.argv.includes("--cold")) {
    for (let i = 0; i < n; i += 40)
      await Promise.all(
        agents.slice(i, i + 40).map((_, j) => request(i + j, "/warm")),
      );
  }
  const start = performance.now();
  const results = await Promise.all(
    agents.map(async (_, i) => {
      try {
        const data = JSON.parse(await request(i, "/" + i));
        assert.equal(data.rows.length, i % 5 === 0 ? 50 : 20);
        return performance.now() - start;
      } catch (e) {
        errors.add(e.code || e.message);
        return Infinity;
      }
    }),
  );
  agents.forEach((a) => a.destroy());
  results.sort((a, b) => a - b);
  console.log({
    n,
    errors,
    failed: results.filter((x) => !isFinite(x)).length,
    p50: Math.round(results[Math.ceil(0.5 * n) - 1]),
    p95: Math.round(results[Math.ceil(0.95 * n) - 1]),
    ms: Math.round(performance.now() - start),
  });
}
for (const n of [10, 50, 100, 500, 1000]) await run(n);
server.close();
await db.close();
