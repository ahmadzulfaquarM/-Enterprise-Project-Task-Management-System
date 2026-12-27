import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app.js";
import db from "../src/config/prisma.js";

if (process.env.NODE_ENV !== "development" || new URL(process.env.DATABASE_URL).pathname !== "/eptms_dev")
  throw Error("Run only on development eptms_dev");
const api = request(app);
const root = "/api/v1/auth/";
const post = path => api.post(root+path).set("X-EPTMS","1");
const me = token => api.get(root+"me").set("Authorization","Bearer "+token);
const cookie = r => r.headers["set-cookie"][0].split(";")[0];
const creds = {email:randomUUID()+"@example.test",password:randomUUID()};
const signup = {...creds,name:"Day Three"};
let id;
try {
  await post("register").send({...signup,role:"OWNER"}).expect(400);
  const r = await post("register").send(signup).expect(201);
  id = r.body.data.id;
  assert(!("passwordHash" in r.body.data));
  await post("register").send(signup).expect(409);
  await post("login").send({...creds,password:randomUUID()}).expect(401);
  await api.post(root+"login").send(creds).expect(403);
  await me("invalid").expect(401);
  console.log("PASS registration, validation and login failures");
  const a = await post("login").send(creds).expect(200);
  const b = await post("login").send(creds).expect(200);
  assert.match(a.headers["set-cookie"][0],/HttpOnly/i);
  assert.equal((await me(a.body.data.accessToken).expect(200)).body.data.id,id);
  const rotate = () => post("refresh").set("Cookie",cookie(a));
  const results = await Promise.all([rotate(),rotate()]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);
  const winner = results.find(r=>r.status===200);
  assert.notEqual(cookie(a),cookie(winner));
  await rotate().expect(401);
  console.log("PASS one refresh wins, old token rejected");
  await post("logout").set("Cookie",cookie(winner)).expect(200);
  await me(winner.body.data.accessToken).expect(401);
  await me(a.body.data.accessToken).expect(401);
  await me(b.body.data.accessToken).expect(200);
  await post("refresh").set("Cookie",cookie(winner)).expect(401);
  console.log("PASS logout revokes only the selected session");
} finally {
  try {
    if(id) await db.user.deleteMany({where:{id,email:creds.email}});
  } finally { await db.$disconnect(); }
}
