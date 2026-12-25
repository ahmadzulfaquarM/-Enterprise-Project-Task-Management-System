import assert from "node:assert/strict";
import db from "../src/config/prisma.js";
try {
  if (process.env.NODE_ENV !== "development" || new URL(process.env.DATABASE_URL).pathname !== "/eptms_dev")
    throw new Error("Use development and eptms_dev only.");
  const org = slug => db.organization.findUniqueOrThrow({ where: { slug } });
  const atlas = await org("atlas"), cedar = await org("cedar");
  const mira = await db.user.findUniqueOrThrow({ where: { email: "mira@example.test" } });
  const projects = await db.project.findMany({ where: { orgId: atlas.id } });
  const other = await db.project.findFirstOrThrow({ where: { orgId: cedar.id } });
  const orgId = atlas.id;
  // Raw SQL first. The tagged template binds orgId as a value.
  const raw = await db.$queryRaw`SELECT id, title FROM tasks WHERE org_id = ${orgId} ORDER BY id`;
  const rows = await db.task.findMany({ where: { orgId }, select: { id: true, title: true }, orderBy: { id: "asc" } });
  assert.deepEqual(rows, raw);
  assert.deepEqual(rows.map(t => t.title).sort(), ["Design checkout", "Review mobile layout"]);
  assert.equal(projects.length, 1);
  console.log("PASS Atlas query matches SQL and excludes Cedar");
  const base = { orgId, projectId: projects[0].id, title: "Rollback probe" };
  for (const data of [{ ...base, assigneeId: mira.id }, { ...base, projectId: other.id }]) {
    await assert.rejects(db.$transaction(async tx => {
      await tx.task.create({ data });
      throw new Error("Invalid write accepted. Rolling back.");
    }), (error) => {
      const message = error.message ?? "";

      return (
        error.code === "P2003" ||
        (
          error.name === "PrismaClientUnknownRequestError" &&
          /code:\s*(1216|1452)\b/.test(message) &&
          message.includes("foreign key constraint fails")
        )
      );
    });
  }
  console.log("PASS cross-organization assignee and project both rejected");
} finally { await db.$disconnect(); }
