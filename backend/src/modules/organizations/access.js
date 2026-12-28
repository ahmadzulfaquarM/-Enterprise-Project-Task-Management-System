import db from "../../config/prisma.js";
import ApiError from "../../utils/ApiError.js";
import {membership} from "./organizations.repository.js";

export function parseId(value) {
  if(!/^[1-9]\d*$/.test(value) || Number(value)>2147483647)
    throw new ApiError(400,"Expected a positive integer ID");
  return Number(value);
}
export async function requireMembership(req,res,next) {
  req.orgId=parseId(req.params.orgId);
  const row=await membership(db,req.orgId,req.user.id);
  if(!row) throw new ApiError(404,"Organization unavailable");
  req.orgRole=row.role;
  next();
}
export function allow(...roles) {
  return (req,res,next)=>roles.includes(req.orgRole)
    ? next() : next(new ApiError(403,"Permission denied"));
}
export const canInvite=(role,target)=>
  (role==="OWNER" && ["ADMIN","MANAGER","MEMBER"].includes(target)) ||
  (role==="ADMIN" && target==="MEMBER");
