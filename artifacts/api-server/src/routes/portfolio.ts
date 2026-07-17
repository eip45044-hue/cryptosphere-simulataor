import { Router } from "express";
import { db, usersTable, holdingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getCoinBySymbol, getAllCoins } from "../lib/cryptoPrices";

const router = Router();

function requireAuth(req: any, res: any): number | null {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return userId;
}

router.get("/portfolio", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const holdings = await db.select().from(holdingsTable).where(eq(holdingsTable.userId, userId));

    const allCoins = getAllCoins();
    const coinPriceMap = new Map(allCoins.map((c) => [c.symbol, c]));

    const enrichedHoldings = holdings
      .filter((h) => parseFloat(h.amount) > 0)
      .map((h) => {
        const coin = coinPriceMap.get(h.symbol);
        const currentPrice = coin?.price ?? 0;
        const amount = parseFloat(h.amount);
        const avgBuyPrice = parseFloat(h.avgBuyPrice);
        const totalValue = amount * currentPrice;
        const profitLoss = totalValue - amount * avgBuyPrice;
        const profitLossPct = avgBuyPrice > 0 ? ((currentPrice - avgBuyPrice) / avgBuyPrice) * 100 : 0;
        return {
          symbol: h.symbol,
          name: coin?.name ?? h.symbol,
          logoUrl: coin?.logoUrl ?? "",
          amount,
          avgBuyPrice,
          currentPrice,
          totalValue,
          profitLoss,
          profitLossPct,
        };
      });

    const investedValue = enrichedHoldings.reduce((s, h) => s + h.totalValue, 0);
    const cashBalance = parseFloat(user.balance);

    res.json({
      holdings: enrichedHoldings,
      balance: cashBalance,
      totalValue: cashBalance + investedValue,
    });
  } catch (err) {
    req.log.error({ err }, "Get portfolio error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/portfolio/summary", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const holdings = await db.select().from(holdingsTable).where(eq(holdingsTable.userId, userId));
    const allCoins = getAllCoins();
    const coinPriceMap = new Map(allCoins.map((c) => [c.symbol, c]));

    let investedValue = 0;
    let totalCost = 0;
    let dailyChange = 0;

    for (const h of holdings) {
      const amount = parseFloat(h.amount);
      if (amount <= 0) continue;
      const coin = coinPriceMap.get(h.symbol);
      if (!coin) continue;
      const currentPrice = coin.price;
      const avgBuyPrice = parseFloat(h.avgBuyPrice);
      investedValue += amount * currentPrice;
      totalCost += amount * avgBuyPrice;
      // 24h change approximation
      const prevPrice = currentPrice / (1 + coin.change24h / 100);
      dailyChange += amount * (currentPrice - prevPrice);
    }

    const cashBalance = parseFloat(user.balance);
    const totalValue = cashBalance + investedValue;
    const totalProfitLoss = investedValue - totalCost;
    const totalProfitLossPct = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0;
    const change24hPct = investedValue > 0 ? (dailyChange / (investedValue - dailyChange)) * 100 : 0;

    res.json({
      totalValue,
      cashBalance,
      investedValue,
      totalProfitLoss,
      totalProfitLossPct,
      change24h: dailyChange,
      change24hPct,
    });
  } catch (err) {
    req.log.error({ err }, "Get portfolio summary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
