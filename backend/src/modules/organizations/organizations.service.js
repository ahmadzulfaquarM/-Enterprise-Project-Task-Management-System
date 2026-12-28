import {randomUUID,randomBytes,createHash} from "node:crypto";
import db from "../../config/prisma.js";
import ApiError from "../../utils/ApiError.js";
import {membership,write,orgFields} from "./organizations.repository.js";
import {canInvite} from "./access.js";
import {deliveryMode,deliver} from "./delivery.js";

const hash=token=>createHash("sha256").update(token).digest("hex");
const denied=()=>new ApiError(403,"Permission denied");
const invalid=()=>new ApiError(400,"Invalid, expired or used invitation");
const pending={acceptedAt:null,revokedAt:null};

export async function create(userId,{name,slug}) {
  try {
    // A nested Prisma write commits both rows together.
    return await db.organization.create({data:{name,slug,
      memberships:{create:{user:{connect:{id:userId}},role:"OWNER"}}},select:orgFields});
  } catch(e) {
    if(e.code==="P2002") throw new ApiError(409,"Slug already used");
    throw e;
  }
}

export async function changeRole(orgId,actor,target,role) {
  return write(orgId,async tx=>{
    if((await membership(tx,orgId,actor))?.role!=="OWNER") throw denied();
    const current=await membership(tx,orgId,target);
    if(!current) throw new ApiError(404,"Member unavailable");
    if(current.role==="OWNER") throw new ApiError(409,"Owner role is protected");
    if(current.role!==role)
      await tx.invitation.updateMany({where:{orgId,invitedBy:target,...pending},data:{revokedAt:new Date()}});
    return tx.membership.update({where:{orgId_userId:{orgId,userId:target}},data:{role}});
  });
}

export async function invite(orgId,actor,{email,role}) {
  const mode=deliveryMode();
  const token=randomBytes(32).toString("base64url");
  const row=await write(orgId,async tx=>{
    if(!canInvite((await membership(tx,orgId,actor))?.role,role)) throw denied();
    const user=await tx.user.findUnique({where:{email},select:{id:true}});
    if(user && await membership(tx,orgId,user.id)) throw new ApiError(409,"Already a member");
    await tx.invitation.updateMany({where:{orgId,email,...pending},data:{revokedAt:new Date()}});
    return tx.invitation.create({data:{id:randomUUID(),orgId,invitedBy:actor,email,role,
      tokenHash:hash(token),expiresAt:new Date(Date.now()+86400000)},
      select:{id:true,orgId:true,email:true,role:true,expiresAt:true}});
  });
  try { await deliver(mode,row,token); }
  catch {
    await db.invitation.updateMany({where:{id:row.id,...pending},data:{revokedAt:new Date()}});
    throw new ApiError(503,"Invitation delivery failed. Send a new invitation.");
  }
  return {...row,delivery:mode};
}

export async function accept(user,token) {
  const tokenHash=hash(token);
  const found=await db.invitation.findUnique({where:{tokenHash},select:{orgId:true}});
  if(!found) throw invalid();
  const {orgId}=found;
  return write(orgId,async tx=>{
    const row=await tx.invitation.findUnique({where:{tokenHash}});
    if(!row || row.orgId!==orgId || row.email!==user.email.toLowerCase()) throw invalid();
    const inviter=await membership(tx,orgId,row.invitedBy);
    if(!canInvite(inviter?.role,row.role)) throw invalid();
    const now=new Date();
    const used=await tx.invitation.updateMany({
      where:{id:row.id,orgId,...pending,expiresAt:{gt:now}},data:{acceptedAt:now}});
    if(used.count!==1) throw invalid();
    if(await membership(tx,orgId,user.id)) throw new ApiError(409,"Already a member");
    return tx.membership.create({data:{orgId,userId:user.id,role:row.role}});
  });
}
