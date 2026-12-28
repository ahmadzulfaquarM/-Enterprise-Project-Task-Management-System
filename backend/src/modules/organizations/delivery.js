import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {homedir} from "node:os";
import ApiError from "../../utils/ApiError.js";

// The local inbox is only for testing. It never sends an email.
export function deliveryMode() {
  if(process.env.NODE_ENV==="development" && process.env.INVITE_DELIVERY==="local")
    return "local";
  if(process.env.SMTP_URL?.startsWith("smtps://") && process.env.INVITE_FROM) return "email";
  throw new ApiError(503,"Invitation delivery is not configured");
}
export async function deliver(mode,invite,token) {
  if(mode==="local") {
    const directory=join(homedir(),".eptms-inbox");
    await mkdir(directory,{recursive:true,mode:0o700});
    await writeFile(join(directory,invite.id+".txt"),token,{flag:"wx",mode:0o600});
    return;
  }
  const {default:mailer}=await import("nodemailer");
  const transport=mailer.createTransport(process.env.SMTP_URL);
  await transport.sendMail({from:process.env.INVITE_FROM,to:invite.email,
    subject:"EPTMS invitation",text:"Sign in with this email and accept with the following single-use code within 24 hours. Do not share it.\n"+token});
}
