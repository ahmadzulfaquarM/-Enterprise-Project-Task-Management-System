import db from "../src/config/prisma.js";
try {
  if (process.env.NODE_ENV !== "development" ||
      new URL(process.env.DATABASE_URL).pathname !== "/eptms_dev")
    throw new Error("Seed only runs in development against eptms_dev.");
  await db.$transaction(async tx => {
    const existing = await tx.organization.findMany({select:{slug:true}});
    if (existing.length === 2 && ["atlas","cedar"].every(s => existing.some(o=>o.slug===s))) {
      console.log("Demo organizations already exist. No edits made. Run the checks.");
      return;
    }
    if (existing.length || await tx.user.count()) throw new Error("Existing data detected. Seed cancelled.");
    const user = name => tx.user.create({data:{name,email:name.toLowerCase()+"@example.test"}});
    const asha = await user("Asha"), ravi = await user("Ravi"), mira = await user("Mira");
    for (const [name,owner,role] of [["Atlas",ravi,"MANAGER"],["Cedar",mira,"MEMBER"]]) {
      const org = await tx.organization.create({ data:{name,slug:name.toLowerCase()} });
      const orgId = org.id;
      await tx.membership.createMany({data:[
        {orgId,userId:owner.id,role:"OWNER"}, {orgId,userId:asha.id,role}
      ]});
      const project = await tx.project.create({data:{orgId,name:"Website launch"}});
      const base = {orgId,projectId:project.id};
      await tx.task.createMany({data:name==="Atlas" ? [
        {...base,title:"Design checkout",assigneeId:asha.id,status:"IN_PROGRESS"},
        {...base,title:"Review mobile layout"}
      ] : [{...base,title:"Publish release notes",assigneeId:mira.id,status:"DONE"}]});
    }
  });
} finally { await db.$disconnect(); }
