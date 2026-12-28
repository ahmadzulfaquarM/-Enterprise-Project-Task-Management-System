import request from "supertest";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFile,unlink} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
import app from "../src/app.js";
import db from "../src/config/prisma.js";

if(process.env.NODE_ENV!=="development" || process.env.INVITE_DELIVERY!=="local" ||
   new URL(process.env.DATABASE_URL).pathname!=="/eptms_dev")
  throw Error("Use local delivery and development eptms_dev only");
const api=request(app), root="/api/v1/organizations", users=[], files=[];
const slug=randomUUID();
let org;
async function account(){
  const credentials={email:randomUUID()+"@example.test",password:randomUUID()};
  const post=path=>api.post("/api/v1/auth/"+path).set("X-EPTMS","1");
  const {body}=await post("register").send({...credentials,name:"Day Four"}).expect(201);
  users.push(body.data.id);
  const login=await post("login").send(credentials).expect(200);
  const token=login.body.data.accessToken;
  return {id:body.data.id,email:credentials.email,
    call:(method,path)=>api[method](root+path).set("Authorization","Bearer "+token)};
}
try{
  const a=await account(), b=await account(), c=await account();
  await api.get(root).expect(401);
  const create=()=>a.call("post","").send({name:"Example Company",slug});
  org=(await create().expect(201)).body.data.id;
  const path="/"+org+"/members";
  await create().expect(409);
  await b.call("get",path).expect(404);
  assert.equal((await a.call("get",path).expect(200)).body.data[0].role,"OWNER");
  assert.deepEqual((await b.call("get","").expect(200)).body.data,[]);
  console.log("PASS owner created, duplicate slug and outsider blocked");
  const invite=(who,target,role)=>who.call("post","/"+org+"/invitations").send({email:target.email,role});
  async function issue(who,target,role){
    const {body}=await invite(who,target,role).expect(201);
    const id=body.data.id;
    const file=join(homedir(),".eptms-inbox",id+".txt");
    files.push(file);
    return {id,token:await readFile(file,"utf8")};
  }
  const accept=(who,token)=>who.call("post","/invitations/accept").send({token});
  const old=await issue(a,b,"MEMBER");
  const fresh=await issue(a,b,"MEMBER");
  await accept(b,old.token).expect(400);
  await accept(c,fresh.token).expect(400);
  const pair=await Promise.all([accept(b,fresh.token),accept(b,fresh.token)]);
  assert.deepEqual(pair.map(r=>r.status).sort(),[201,400]);
  await accept(b,fresh.token).expect(400);
  assert.equal((await b.call("get",path).expect(200)).body.data.length,2);
  console.log("PASS wrong account, replaced token, double acceptance and replay");
  const change=(who,id,role)=>who.call("patch",path+"/"+id+"/role").send({role});
  await invite(b,c,"MEMBER").expect(403);
  await change(b,b.id,"ADMIN").expect(403);
  await change(a,a.id,"MEMBER").expect(409);
  await change(a,b.id,"ADMIN").expect(200);
  await invite(b,c,"ADMIN").expect(403);
  const pending=await issue(b,c,"MEMBER");
  await change(a,b.id,"MANAGER").expect(200);
  await accept(c,pending.token).expect(400);
  await invite(b,c,"MEMBER").expect(403);
  const exp=await issue(a,c,"MANAGER");
  await db.invitation.update({where:{id:exp.id},data:{expiresAt:new Date(0)}});
  await accept(c,exp.token).expect(400);
  console.log("PASS role checks, owner protection, demotion and expiry");
} finally {
  try {
    if(org){
      await db.membership.deleteMany({where:{orgId:org,userId:{in:users}}});
      await db.organization.deleteMany({where:{id:org,slug}});
    }
    await db.user.deleteMany({where:{id:{in:users},email:{endsWith:"@example.test"}}});
    for(const file of files) await unlink(file).catch(()=>{});
  } finally { await db.$disconnect(); }
}
