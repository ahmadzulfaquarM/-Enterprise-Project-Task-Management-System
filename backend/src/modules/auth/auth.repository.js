import db from "../../config/prisma.js";

const publicFields = { id: true, email: true, name: true };
export const createUser = data => db.user.create({ data, select: publicFields });
export const byEmail = email => db.user.findUnique({ where: { email } });
export const createSession = data => db.session.create({ data });
export const active = (id, userId) => db.session.findFirst({
  where: { id, userId, revokedAt: null, expiresAt: { gt: new Date() } },
  select: { user: { select: publicFields } }
});

// Both requests can read the same row. Only the first conditional UPDATE wins.
export function rotate(tokenHash, replacement) {
  return db.$transaction(async tx => {
    const old = await tx.session.findUnique({ where: { tokenHash } });
    if (!old) return null;
    const { count } = await tx.session.updateMany({
      where: { id: old.id, tokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { tokenHash: replacement }
    });
    return count === 1 ? old : null;
  });
}
export const revoke = tokenHash => db.session.updateMany({
  where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() }
});
