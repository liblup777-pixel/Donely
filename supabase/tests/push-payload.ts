import { strict as assert } from "node:assert";
import { createECDH, randomBytes } from "node:crypto";
import { Buffer } from "node:buffer";
import ece from "npm:http_ece@1.2.1";
import { preview, encryptPush } from "../functions/donely-push/payload.ts";

Deno.test("Push is readable by the intended device only", async () => {
  const keys=createECDH("prime256v1");
  const dh=keys.generateKeys().toString("base64url");
  const auth=randomBytes(16);
  const message={dh,secret:auth.toString("base64url"),endpoint:"",sender:"Анна",body:"Добрый день!\nКак дела?",title:"Test",kind:"message"};
  const data=preview(message);
  assert.deepEqual(data,{title:"Анна · Donely",body:"Добрый день! Как дела?"});
  const encrypted=Buffer.from(await encryptPush(dh,message.secret,{id:"test",...data}));
  const plain=ece.decrypt(encrypted,{version:"aes128gcm",privateKey:keys,authSecret:auth});
  assert.deepEqual(JSON.parse(plain.toString()),{id:"test",...data});
  assert.throws(()=>ece.decrypt(encrypted,{version:"aes128gcm",privateKey:keys,authSecret:randomBytes(16)}));
  assert.equal(preview({...message,kind:null}),null);
  assert.equal(preview({...message,body:""})?.body,"Вложение в чате");
  assert.equal(preview({...message,sender:"Donely"})?.title,"Новое сообщение · Donely");
  assert.equal(preview({...message,kind:"system"})?.title,"Test");
  assert.equal(preview({...message,body:"x".repeat(150)})?.body.length,115);
});
