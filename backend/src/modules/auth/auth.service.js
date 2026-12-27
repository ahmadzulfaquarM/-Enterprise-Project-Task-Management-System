import "dotenv/config";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import ApiError from "../../utils/ApiError.js";
import * as repo from "./auth.repository.js";

const key = process.env.JWT_SECRET;
if (!/^[a-f0-9]{64}$/i.test(key ?? "")) throw Error("Expected JWT_SECRET with 64 random hex characters");
const claims = { issuer: "eptms", audience: "eptms-api" };
const randomToken = () => randomBytes(32).toString("base64url");
const digest = value => createHash("sha256").update(value).digest("hex");
const invalid = () => new ApiError(401, "Invalid or expired session");
const dummy = bcrypt.hash(randomToken(), 12);

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    return await repo.createUser({ name, email, passwordHash });
  } catch (err) {
    if (err.code === "P2002") throw new ApiError(409, "Email unavailable");
    throw err;
  }
}

function issue(session, refresh) {
  const accessToken = jwt.sign({ sid: session.id }, key, {
    ...claims, subject: String(session.userId), algorithm: "HS256", expiresIn: "15m",
    jwtid: randomUUID()
  });
  return { accessToken, refresh, expires: session.expiresAt };
}

export async function login({ email, password }) {
  const user = await repo.byEmail(email);
  // Do comparable work for missing accounts and passwordless Day 2 users.
  const match = await bcrypt.compare(password, user?.passwordHash ?? await dummy);
  if (!match || !user?.passwordHash) throw new ApiError(401, "Invalid email or password");
  const token = randomToken();
  const session = await repo.createSession({
    id: randomUUID(), userId: user.id, tokenHash: digest(token),
    expiresAt: new Date(Date.now() + 7 * 86400000)
  });
  return issue(session, token);
}

export async function refresh(token) {
  if (typeof token !== "string" || token.length !== 43) throw invalid();
  const fresh = randomToken();
  const session = await repo.rotate(digest(token), digest(fresh));
  if (!session) throw invalid();
  return issue(session, fresh);
}

export async function logout(token) {
  if (typeof token === "string" && token.length === 43) await repo.revoke(digest(token));
}

export async function authenticate(req, res, next) {
  const token = /^Bearer (\S+)$/i.exec(req.get("authorization") ?? "")?.[1];
  let payload;
  try {
    payload = jwt.verify(token, key, { ...claims, algorithms: ["HS256"] });
  } catch { throw invalid(); }
  if (typeof payload.sid !== "string" || !Number.isSafeInteger(Number(payload.sub)) ||
      !Number.isInteger(payload.exp)) throw invalid();
  const session = await repo.active(payload.sid, Number(payload.sub));
  if (!session) throw invalid();
  req.user = session.user;
  req.sessionId = payload.sid;
  next();
}
