import { Router } from "express";
import { db, usersTable, holdingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getAllCoins } from "../lib/cryptoPrices";

const router = Router();

router.get("/leaderboard", async (req, res) => {
  try {
    const users = await db.select().from(usersTable).limit(50);
    const allCoins = getAllCoins();
    const coinPriceMap = new Map(allCoins.map((c) => [c.symbol, c.price]));

    const entries = await Promise.all(
      users.map(async (user) => {
        const holdings = await db
          .select()
          .from(holdingsTable)
          .where(eq(holdingsTable.userId, user.id));

        const investedValue = holdings.reduce((sum, h) => {
          const price = coinPriceMap.get(h.symbol) ?? 0;
          return sum + parseFloat(h.amount) * price;
        }, 0);

        const totalCost = holdings.reduce((sum, h) => {
          return sum + parseFloat(h.amount) * parseFloat(h.avgBuyPrice);
        }, 0);

        const cashBalance = parseFloat(user.balance);
        const totalValue = cashBalance + investedValue;
        const profitLossPct = totalCost > 0 ? ((investedValue - totalCost) / totalCost) * 100 : 0;

        return { displayName: user.displayName, totalValue, profitLossPct };
      }),
    );

    entries.sort((a, b) => b.totalValue - a.totalValue);

    res.json(
      entries.slice(0, 10).map((e, i) => ({
        rank: i + 1,
        displayName: e.displayName,
        totalValue: e.totalValue,
        profitLossPct: e.profitLossPct,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Get leaderboard error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
