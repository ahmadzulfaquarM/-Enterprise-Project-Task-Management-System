import db from "../../config/prisma.js";
import ApiError from "../../utils/ApiError.js";

export const orgFields = {id:true, name:true, slug:true};
export const membership = (client,orgId,userId) =>
  client.membership.findUnique({where:{orgId_userId:{orgId,userId}},select:{role:true}});
export function mine(userId) {
  return db.membership.findMany({where:{userId},orderBy:{orgId:"asc"},
    select:{role:true,organization:{select:orgFields}}});
}
export function members(orgId) {
  return db.membership.findMany({where:{orgId},orderBy:{userId:"asc"},
    select:{role:true,user:{select:{id:true,name:true}}}});
}
// All membership writes for one organization take the same row lock first.
export function write(orgId, action) {
  return db.$transaction(async tx=>{
    const lock=await tx.organization.updateMany({where:{id:orgId},data:{revision:{increment:1}}});
    if (!lock.count) throw new ApiError(404,"Organization unavailable");
    return action(tx);
  });
}
