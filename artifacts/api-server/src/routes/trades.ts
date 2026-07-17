import { Router } from "express";
import { db, usersTable, holdingsTable, transactionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getCoinPrice, getCoinName } from "../lib/cryptoPrices";
import { BuyCoinBody, SellCoinBody } from "@workspace/api-zod";

const router = Router();

function requireAuth(req: any, res: any): number | null {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return userId;
}

router.post("/trades/buy", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = BuyCoinBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { symbol, amount } = parsed.data;
  const sym = symbol.toUpperCase();

  if (amount <= 0) {
    res.status(400).json({ error: "Amount must be positive" });
    return;
  }

  try {
    const price = getCoinPrice(sym);
    if (!price) {
      res.status(400).json({ error: "Coin not found" });
      return;
    }

    const total = amount * price;

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const currentBalance = parseFloat(user.balance);
    if (currentBalance < total) {
      res.status(400).json({ error: "Insufficient funds" });
      return;
    }

    const newBalance = currentBalance - total;

    // Update or create holding
    const [existing] = await db
      .select()
      .from(holdingsTable)
      .where(and(eq(holdingsTable.userId, userId), eq(holdingsTable.symbol, sym)))
      .limit(1);

    if (existing) {
      const existingAmount = parseFloat(existing.amount);
      const existingAvg = parseFloat(existing.avgBuyPrice);
      const newAmount = existingAmount + amount;
      const newAvg = (existingAmount * existingAvg + amount * price) / newAmount;

      await db
        .update(holdingsTable)
        .set({ amount: newAmount.toFixed(8), avgBuyPrice: newAvg.toFixed(8) })
        .where(eq(holdingsTable.id, existing.id));
    } else {
      await db.insert(holdingsTable).values({
        userId,
        symbol: sym,
        amount: amount.toFixed(8),
        avgBuyPrice: price.toFixed(8),
      });
    }

    await db.update(usersTable).set({ balance: newBalance.toFixed(8) }).where(eq(usersTable.id, userId));

    await db.insert(transactionsTable).values({
      userId,
      symbol: sym,
      coinName: getCoinName(sym),
      type: "buy",
      amount: amount.toFixed(8),
      price: price.toFixed(8),
      total: total.toFixed(8),
    });

    res.json({ symbol: sym, amount, price, total, newBalance, type: "buy" });
  } catch (err) {
    req.log.error({ err }, "Buy error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/trades/sell", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = SellCoinBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { symbol, amount } = parsed.data;
  const sym = symbol.toUpperCase();

  if (amount <= 0) {
    res.status(400).json({ error: "Amount must be positive" });
    return;
  }

  try {
    const price = getCoinPrice(sym);
    if (!price) {
      res.status(400).json({ error: "Coin not found" });
      return;
    }

    const [holding] = await db
      .select()
      .from(holdingsTable)
      .where(and(eq(holdingsTable.userId, userId), eq(holdingsTable.symbol, sym)))
      .limit(1);

    if (!holding || parseFloat(holding.amount) < amount) {
      res.status(400).json({ error: "Insufficient holdings" });
      return;
    }

    const total = amount * price;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const newBalance = parseFloat(user.balance) + total;
    const newAmount = parseFloat(holding.amount) - amount;

    await db
      .update(holdingsTable)
      .set({ amount: newAmount.toFixed(8) })
      .where(eq(holdingsTable.id, holding.id));

    await db.update(usersTable).set({ balance: newBalance.toFixed(8) }).where(eq(usersTable.id, userId));

    await db.insert(transactionsTable).values({
      userId,
      symbol: sym,
      coinName: getCoinName(sym),
      type: "sell",
      amount: amount.toFixed(8),
      price: price.toFixed(8),
      total: total.toFixed(8),
    });

    res.json({ symbol: sym, amount, price, total, newBalance, type: "sell" });
  } catch (err) {
    req.log.error({ err }, "Sell error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
