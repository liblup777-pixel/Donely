// Empty Web Push payload. Never pass messages or user information to the push provider.
import { createClient } from "npm:@supabase/supabase-js@2.109.0";
import { Buffer } from "node:buffer";

function encode(obj: unknown) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

async function notify(endpoint: string, key: CryptoKey) {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
    !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(url.hostname)) return 410;
  const jwt = encode({typ:"JWT",alg:"ES256"}) + "." + encode({
    aud:url.origin, exp:Math.floor(Date.now()/1000)+3600, sub:"https://friends.donely-app.pages.dev/",
  });
  const sig = await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(jwt));
  const token = jwt + "." + Buffer.from(sig).toString("base64url");
  const response = await fetch(url, {method:"POST",redirect:"error",signal:AbortSignal.timeout(6000),
    headers:{TTL:"3600",Authorization:"vapid t="+token+", k="+Deno.env.get("DONELY_PUBLIC")},body:new Uint8Array()});
  await response.body?.cancel();
  return response.status;
}

Deno.serve(async req => {
  const secret = Deno.env.get("DONELY_HOOK");
  const stamp = req.headers.get("x-stamp");
  if (!secret || req.method !== "POST" || !stamp || !/^\d+$/.test(stamp) || Math.abs(Date.now()/1000-Number(stamp))>60)
    return new Response(null, {status:403});
  const { owner } = await req.json();
  const signing = await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  if (!await crypto.subtle.verify("HMAC",signing,Buffer.from(req.headers.get("x-donely") ?? "","hex"),new TextEncoder().encode(owner+":"+stamp)))
    return new Response(null, {status:403});
  const key = await crypto.subtle.importKey("jwk",JSON.parse(Buffer.from(Deno.env.get("DONELY_KEY")!, "base64url").toString()),
    {name:"ECDSA",namedCurve:"P-256"},false,["sign"]);

  const db = createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data,error} = await db.from("push_devices").select("endpoint").eq("owner_id",owner).limit(10);
  if (error) return new Response(null,{status:500});
  const results = await Promise.all(data.map(async ({endpoint}) => {
    const status = await notify(endpoint,key).catch(() => 503);
    if ([404,410].includes(status)) await db.from("push_devices").delete().eq("endpoint",endpoint);
    return status;
  }));
  return Response.json({results},{status:results.some(code=>code>=400 && ![404,410].includes(code)) ? 502 : 200});
});
