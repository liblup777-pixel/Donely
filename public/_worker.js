// Cloudflare Pages. Only /api/home-login/* requests use this worker.
const cookie = "__Host-donely-install";
const host = "https://fqesuunqpdwhwmiynrim.supabase.co";
const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,"0")).join("");
function reply(status, body = null, ticket) {
  const headers = new Headers({"Cache-Control":"private, no-store","Content-Type":"application/json","X-Content-Type-Options":"nosniff"});
  if (ticket !== undefined) headers.set("Set-Cookie",
    cookie+"="+ticket+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+(ticket ? 900 : 0));
  return new Response(body,{status,headers});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/home-login/")) return env.ASSETS.fetch(request);
    if (request.method !== "POST" || request.headers.get("origin") !== url.origin ||
      request.headers.get("x-donely-app") !== "1") return reply(403);
    if (url.pathname === "/api/home-login/clear") return reply(204,null,"");
    if (url.pathname === "/api/home-login/prepare") {
      const auth = request.headers.get("authorization");
      const key = request.headers.get("apikey");
      if (!auth || !key) return reply(401);
      const ticket = hex(crypto.getRandomValues(new Uint8Array(32)));
      const digest = hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ticket)));
      const res = await fetch(host+"/rest/v1/rpc/prepare_install",{
        method:"POST", headers:{authorization:auth,apikey:key,"content-type":"application/json"},
        body: JSON.stringify({ticket_hash:digest}), redirect:"manual"
      });
      if (!res.ok || await res.json() !== true) return reply(401,null,"");
      return reply(204,null,ticket);
    }
    if (url.pathname !== "/api/home-login/redeem") return reply(404);
    const ticket = (request.headers.get("cookie") || "").split(/;\s*/).find(x => x.startsWith(cookie+"="))?.slice(cookie.length+1);
    if (!ticket || !/^[0-9a-f]{64}$/.test(ticket)) return reply(204);
    const res = await fetch(host+"/functions/v1/home-login",{
      method:"POST",headers:{"x-install-ticket":ticket},redirect:"manual"
    });
    if (res.status === 401) return reply(204,null,"");
    if (res.status !== 200) return reply(503);
    return reply(200,res.body,"");
  }
};
