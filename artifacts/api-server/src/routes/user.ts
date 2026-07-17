import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/user/profile", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const referrals = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.referredById, userId));

    res.json({
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone,
      balance: parseFloat(user.balance),
      referralCode: user.referralCode,
      referralCount: referrals.length,
      joinedAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Get user profile error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/user/referral", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const referrals = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.referredById, userId))
      .orderBy(usersTable.createdAt);

    const totalBonusEarned = referrals.length * 500; // $500 per referral

    res.json({
      referralCode: user.referralCode,
      referralCount: referrals.length,
      totalBonusEarned,
      referredUsers: referrals.map((r) => ({
        displayName: r.displayName,
        joinedAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Get referral stats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
