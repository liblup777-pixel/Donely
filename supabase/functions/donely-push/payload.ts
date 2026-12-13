import { Buffer } from "node:buffer";

export type Delivery = {
  endpoint: string;
  dh: string | null;
  secret: string | null;
  kind: string | null;
  sender: string | null;
  title: string | null;
  body: string | null;
};

function short(value: string | null, max: number) {
  const clean = Array.from((value ?? "").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069\s]+/g, " ").trim());
  return clean.length > max ? clean.slice(0,max-1).join("")+"…" : clean.join("");
}

export function preview(row: Delivery) {
  if (!row.kind) return null;
  const name = short(row.sender, 42);
  if (row.kind === "message") {
    return {
      title: name && name !== "Donely" ? name + " · Donely" : "Новое сообщение · Donely",
      body: short(row.body, 115) || "Вложение в чате",
    };
  }
  return { title: short(row.title, 68) || "Donely", body: short(row.body, 115) || "Открыть уведомления Donely" };
}

const utf8 = new TextEncoder();
function join(...arrays: Uint8Array[]) {
  const bytes = new Uint8Array(arrays.reduce((n,a)=>n+a.length,0));
  let offset = 0;
  for (const a of arrays) { bytes.set(a,offset); offset+=a.length; }
  return bytes;
}

async function derive(input: ArrayBuffer, salt: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, bits: number) {
  const key = await crypto.subtle.importKey("raw",input,"HKDF",false,["deriveBits"]);
  return crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt,info},key,bits);
}

// RFC 8291 / 8188: a fresh ECDH key and salt for each single-record push.
export async function encryptPush(dh: string, secret: string, message: object) {
  const remote = new Uint8Array(Buffer.from(dh,"base64url"));
  const auth = new Uint8Array(Buffer.from(secret,"base64url"));
  if (remote.length!==65 || auth.length!==16) throw new Error("invalid_subscription");
  const ec = {name:"ECDH",namedCurve:"P-256"};
  const client = await crypto.subtle.importKey("raw",remote,ec,false,[]);
  const pair = await crypto.subtle.generateKey(ec,true,["deriveBits"]) as CryptoKeyPair;
  const local = new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey));
  const shared = await crypto.subtle.deriveBits({name:"ECDH",public:client},pair.privateKey,256);
  const input = await derive(shared,auth,join(utf8.encode("WebPush: info\0"),remote,local),256);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const raw = await derive(input,salt,utf8.encode("Content-Encoding: aes128gcm\0"),128);
  const iv = await derive(input,salt,utf8.encode("Content-Encoding: nonce\0"),96);
  const key = await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt"]);
  const clear = join(utf8.encode(JSON.stringify(message)),new Uint8Array([2]));
  const cipher = await crypto.subtle.encrypt({name:"AES-GCM",iv},key,clear);
  return join(salt,new Uint8Array([0,0,16,0,local.length]),local,new Uint8Array(cipher));
}
