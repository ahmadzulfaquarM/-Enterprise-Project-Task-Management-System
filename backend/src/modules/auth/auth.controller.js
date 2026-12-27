import * as service from "./auth.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";
const cookie = {
  httpOnly: true, sameSite: "strict", path: "/api/v1/auth",
  secure: process.env.NODE_ENV === "production"
};
function respond(res, result) {
  res.cookie("eptms_refresh", result.refresh, { ...cookie, expires: result.expires });
  return sendSuccess(res, 200, "Authenticated", { accessToken: result.accessToken });
}
export async function register(req, res) {
  return sendSuccess(res, 201, "Account created", await service.register(req.body));
}
export async function login(req, res) {
  return respond(res, await service.login(req.body));
}
export async function refresh(req, res) {
  return respond(res, await service.refresh(req.cookies.eptms_refresh));
}
export async function logout(req, res) {
  await service.logout(req.cookies.eptms_refresh);
  res.clearCookie("eptms_refresh", cookie);
  return sendSuccess(res, 200, "Signed out");
}
export function me(req, res) {
  return sendSuccess(res, 200, "Current user", req.user);
}
