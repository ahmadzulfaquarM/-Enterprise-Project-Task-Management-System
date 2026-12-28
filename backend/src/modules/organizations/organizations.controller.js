import {sendSuccess} from "../../utils/apiResponse.js";
import * as service from "./organizations.service.js";
import * as repo from "./organizations.repository.js";
import {parseId} from "./access.js";

export const create=async(req,res)=>sendSuccess(res,201,"Organization created",
  await service.create(req.user.id,req.body));
export const mine=async(req,res)=>sendSuccess(res,200,"My organizations",
  await repo.mine(req.user.id));
export const members=async(req,res)=>sendSuccess(res,200,"Members",
  await repo.members(req.orgId));
export const invite=async(req,res)=>sendSuccess(res,201,"Invitation created",
  await service.invite(req.orgId,req.user.id,req.body));
export const accept=async(req,res)=>sendSuccess(res,201,"Membership created",
  await service.accept(req.user,req.body.token));
export const changeRole=async(req,res)=>sendSuccess(res,200,"Role updated",
  await service.changeRole(req.orgId,req.user.id,parseId(req.params.userId),req.body.role));
