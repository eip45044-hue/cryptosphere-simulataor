import { Router } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/transactions", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  try {
    const transactions = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, userId))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(100);

    res.json(
      transactions.map((t) => ({
        id: t.id,
        symbol: t.symbol,
        coinName: t.coinName,
        type: t.type,
        amount: parseFloat(t.amount),
        price: parseFloat(t.price),
        total: parseFloat(t.total),
        createdAt: t.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Get transactions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
