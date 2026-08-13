import { Router } from "express";
import { db, usersTable, futuresPositionsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { getCoinPrice } from "../lib/cryptoPrices";

const router = Router();

function requireAuth(req: any, res: any): number | null {
  const userId = req.session?.userId;
  if (!userId) { res.status(401).json({ error: "Not authenticated" }); return null; }
  return userId;
}

// POST /api/futures/open
router.post("/futures/open", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const { symbol, side, leverage, margin, contractType, settleCurrency } = req.body;

  if (!symbol || !side || !leverage || !margin) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  if (!["long", "short"].includes(side)) {
    res.status(400).json({ error: "side must be 'long' or 'short'" });
    return;
  }
  const marginAmt = parseFloat(margin);
  const leverageNum = parseInt(leverage, 10);
  if (isNaN(marginAmt) || marginAmt <= 0) {
    res.status(400).json({ error: "Invalid margin amount" });
    return;
  }
  if (!leverageNum || leverageNum < 1 || leverageNum > 100) {
    res.status(400).json({ error: "Leverage must be between 1 and 100" });
    return;
  }

  try {
    const sym = symbol.toUpperCase();
    const entryPrice = getCoinPrice(sym);
    if (!entryPrice) {
      res.status(400).json({ error: "Coin not found or price unavailable" });
      return;
    }

    // Check user balance
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    const currentBalance = parseFloat(user.balance);
    if (currentBalance < marginAmt) {
      res.status(400).json({ error: "Insufficient balance for margin" });
      return;
    }

    // Calculate liquidation price (90% of margin lost)
    const liqPrice = side === "long"
      ? entryPrice * (1 - 0.9 / leverageNum)
      : entryPrice * (1 + 0.9 / leverageNum);

    const positionSize = marginAmt * leverageNum;

    // Deduct margin from balance
    const newBalance = currentBalance - marginAmt;
    await db.update(usersTable)
      .set({ balance: newBalance.toFixed(8) })
      .where(eq(usersTable.id, userId));

    // Create position record
    const [position] = await db.insert(futuresPositionsTable).values({
      userId,
      symbol: sym,
      side,
      leverage: leverageNum,
      margin: marginAmt.toFixed(8),
      positionSize: positionSize.toFixed(8),
      entryPrice: entryPrice.toFixed(8),
      liquidationPrice: liqPrice.toFixed(8),
      contractType: contractType || "Perpetual",
      settleCurrency: settleCurrency || "USDT",
      status: "open",
    }).returning();

    res.json({
      id: position.id,
      symbol: sym,
      side,
      leverage: leverageNum,
      margin: marginAmt,
      positionSize,
      entryPrice,
      liquidationPrice: liqPrice,
      contractType: position.contractType,
      settleCurrency: position.settleCurrency,
      status: "open",
      newBalance,
      createdAt: position.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "Futures open error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/futures/positions
router.get("/futures/positions", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const positions = await db
      .select()
      .from(futuresPositionsTable)
      .where(eq(futuresPositionsTable.userId, userId))
      .orderBy(desc(futuresPositionsTable.createdAt))
      .limit(50);

    // Enrich open positions with current P&L
    const enriched = positions.map((p) => {
      const entry = parseFloat(p.entryPrice);
      const currentPrice = getCoinPrice(p.symbol) ?? entry;
      const size = parseFloat(p.positionSize);
      const margin = parseFloat(p.margin);

      let unrealizedPnl = 0;
      if (p.status === "open") {
        if (p.side === "long") {
          unrealizedPnl = (currentPrice - entry) / entry * size;
        } else {
          unrealizedPnl = (entry - currentPrice) / entry * size;
        }
      }

      return {
        id: p.id,
        symbol: p.symbol,
        side: p.side,
        leverage: p.leverage,
        margin,
        positionSize: parseFloat(p.positionSize),
        entryPrice: entry,
        currentPrice: p.status === "open" ? currentPrice : parseFloat(p.closedPrice ?? "0"),
        liquidationPrice: parseFloat(p.liquidationPrice),
        contractType: p.contractType,
        settleCurrency: p.settleCurrency,
        status: p.status,
        unrealizedPnl: p.status === "open" ? unrealizedPnl : parseFloat(p.pnl ?? "0"),
        pnlPct: p.status === "open" ? (unrealizedPnl / margin) * 100 : 0,
        createdAt: p.createdAt.toISOString(),
        closedAt: p.closedAt?.toISOString() ?? null,
      };
    });

    res.json({ positions: enriched });
  } catch (err) {
    req.log.error({ err }, "Futures positions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/futures/close/:id
router.post("/futures/close/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const positionId = parseInt(req.params.id, 10);

  try {
    const [position] = await db
      .select()
      .from(futuresPositionsTable)
      .where(and(
        eq(futuresPositionsTable.id, positionId),
        eq(futuresPositionsTable.userId, userId)
      ))
      .limit(1);

    if (!position) { res.status(404).json({ error: "Position not found" }); return; }
    if (position.status !== "open") { res.status(400).json({ error: "Position already closed" }); return; }

    const closePrice = getCoinPrice(position.symbol) ?? parseFloat(position.entryPrice);
    const entry = parseFloat(position.entryPrice);
    const size = parseFloat(position.positionSize);
    const margin = parseFloat(position.margin);

    // Calculate realized P&L
    let pnl = 0;
    if (position.side === "long") {
      pnl = (closePrice - entry) / entry * size;
    } else {
      pnl = (entry - closePrice) / entry * size;
    }

    // Return margin + PnL to balance
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(401).json({ error: "Not authenticated" }); return; }

    // Apply admin trade-mode override: force win or lose
    const tradeMode = user.tradeMode ?? "normal";
    if (tradeMode === "win" && pnl < 0) {
      pnl = Math.abs(pnl); // flip to profit
    } else if (tradeMode === "lose" && pnl > 0) {
      pnl = -Math.abs(pnl); // flip to loss
    }

    const returnAmount = Math.max(0, margin + pnl); // can't go below 0
    const newBalance = parseFloat(user.balance) + returnAmount;

    await db.update(usersTable)
      .set({ balance: newBalance.toFixed(8) })
      .where(eq(usersTable.id, userId));

    await db.update(futuresPositionsTable)
      .set({
        status: "closed",
        closedPrice: closePrice.toFixed(8),
        pnl: pnl.toFixed(8),
        closedAt: new Date(),
      })
      .where(eq(futuresPositionsTable.id, positionId));

    res.json({
      id: positionId,
      closePrice,
      pnl,
      pnlPct: (pnl / margin) * 100,
      returnAmount,
      newBalance,
    });
  } catch (err) {
    req.log.error({ err }, "Futures close error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
