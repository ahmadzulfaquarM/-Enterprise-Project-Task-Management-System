import {Router} from "express";
import {z} from "zod";
import {rateLimit} from "express-rate-limit";
import {authenticate} from "../auth/auth.service.js";
import validate from "../../middlewares/validate.js";
import {requireMembership,allow} from "./access.js";
import * as c from "./organizations.controller.js";

const router=Router();
const limited=rateLimit({windowMs:60000,limit:30,message:{success:false,message:"Try again later",errors:[]}});
const role=z.enum(["ADMIN","MANAGER","MEMBER"]);
const body=fields=>validate(z.strictObject(fields));
router.use((req,res,next)=>{res.set("Cache-Control","no-store");next();},authenticate);
router.get("/",c.mine);
router.post("/",limited,body({
  name:z.string().trim().min(2).max(100),
  slug:z.string().trim().toLowerCase().min(3).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
}),c.create);
router.post("/invitations/accept",limited,body({token:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}),c.accept);
router.get("/:orgId/members",requireMembership,c.members);
router.post("/:orgId/invitations",limited,requireMembership,allow("OWNER","ADMIN"),
  body({email:z.string().trim().toLowerCase().email().max(191),role:role.default("MEMBER")}),c.invite);
router.patch("/:orgId/members/:userId/role",requireMembership,allow("OWNER"),body({role}),c.changeRole);
export default router;
