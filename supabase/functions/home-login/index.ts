import { createClient } from "npm:@supabase/supabase-js@2.109.0";
import { Buffer } from "node:buffer";

const opts = { auth: { persistSession:false, autoRefreshToken:false, detectSessionInUrl:false } };
const headers = { "Cache-Control":"no-store" };
const reject = (status = 401) => new Response(null, {status, headers});

// This endpoint exchanges a single-use ticket, never a caller-provided identity.
Deno.serve(async req => {
  if (req.method !== "POST") return reject(405);
  const ticket = req.headers.get("x-install-ticket");
  if (!ticket || !/^[0-9a-f]{64}$/.test(ticket)) return reject();
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opts);
  const digest = Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ticket))).toString("hex");
  const { data: row, error } = await admin.rpc("redeem_install", {ticket_hash:digest}).maybeSingle();
  if (error) return reject(503);
  if (!row?.owner || !row.address) return reject();

  // An independent session avoids sharing a rotating refresh token with Safari.
  const link = await admin.auth.admin.generateLink({ type:"magiclink", email:row.address });
  if (link.error || link.data.user.id !== row.owner) return reject();
  const client = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, opts);
  const result = await client.auth.verifyOtp({ type:"email", token_hash:link.data.properties.hashed_token });
  const session = result.data.session;
  if (result.error || session?.user.id !== row.owner) return reject();
  return Response.json({access_token:session.access_token,refresh_token:session.refresh_token},{headers});
});
