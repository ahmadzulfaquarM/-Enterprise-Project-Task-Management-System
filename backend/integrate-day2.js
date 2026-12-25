import {readFileSync,writeFileSync,appendFileSync} from "node:fs";
const file = "src/routes/index.js";
const source = readFileSync(file,"utf8");
const target = /export\s+default\s+router\s*;?/;
if (!source.includes("database.routes.js")) {
  if (!target.test(source)) throw new Error("Expected Day 1 router. See docs/DAY2.md for manual registration.");
  writeFileSync(file,'import databaseRoutes from "./database.routes.js";\n'+source.replace(target,m=>'router.use("/", databaseRoutes);\n\n'+m));
}
if (!/^DATABASE_URL=/m.test(readFileSync(".env.example","utf8"))) {
  appendFileSync(".env.example",'\nDATABASE_URL="mysql://USER:PASSWORD@127.0.0.1:3306/eptms_dev"\n');
}
console.log("Day 2 router and template ready. Configure backend/.env locally.");
