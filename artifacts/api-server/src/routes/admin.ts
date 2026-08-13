import { Router } from "express";
import { db, usersTable, holdingsTable, transactionsTable } from "@workspace/db";
import { eq, and, desc, ilike, or, count, sum, sql } from "drizzle-orm";
import { getAllCoins } from "../lib/cryptoPrices";

const router = Router();

// ── Admin key middleware ──────────────────────────────────────────────────────
function requireAdmin(req: any, res: any, next: any) {
  const key = req.headers["x-admin-key"];
  if (!key || key !== process.env.ADMIN_SECRET) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

router.use("/admin", requireAdmin);

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
router.get("/admin/stats", async (req, res) => {
  try {
    const [userCount] = await db.select({ count: count() }).from(usersTable);
    const [tradeCount] = await db.select({ count: count() }).from(transactionsTable);
    const [volumeRow] = await db
      .select({ total: sum(transactionsTable.total) })
      .from(transactionsTable);
    const [bannedCount] = await db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.isBanned, true));
    const [balanceRow] = await db
      .select({ total: sum(usersTable.balance) })
      .from(usersTable);

    // Today's trades
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [todayTrades] = await db
      .select({ count: count() })
      .from(transactionsTable)
      .where(sql`${transactionsTable.createdAt} >= ${today}`);

    res.json({
      totalUsers: Number(userCount.count),
      totalTrades: Number(tradeCount.count),
      totalVolume: parseFloat(volumeRow.total ?? "0"),
      bannedUsers: Number(bannedCount.count),
      totalBalance: parseFloat(balanceRow.total ?? "0"),
      todayTrades: Number(todayTrades.count),
    });
  } catch (err) {
    req.log.error({ err }, "Admin stats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/admin/users ──────────────────────────────────────────────────────
router.get("/admin/users", async (req, res) => {
  try {
    const search = (req.query.search as string) || "";
    const page = Math.max(1, parseInt((req.query.page as string) || "1", 10));
    const limit = 20;
    const offset = (page - 1) * limit;

    let query = db.select().from(usersTable).orderBy(desc(usersTable.createdAt));

    const users = await db
      .select()
      .from(usersTable)
      .where(
        search
          ? or(
              ilike(usersTable.displayName, `%${search}%`),
              ilike(usersTable.email, `%${search}%`),
              ilike(usersTable.phone, `%${search}%`),
              ilike(usersTable.referralCode, `%${search}%`)
            )
          : undefined
      )
      .orderBy(desc(usersTable.createdAt))
      .limit(limit)
      .offset(offset);

    // Get trade counts per user
    const tradeCounts = await db
      .select({ userId: transactionsTable.userId, count: count() })
      .from(transactionsTable)
      .groupBy(transactionsTable.userId);
    const tradeMap = new Map(tradeCounts.map((t) => [t.userId, Number(t.count)]));

    // Enrich with portfolio value
    const allCoins = getAllCoins();
    const coinPriceMap = new Map(allCoins.map((c) => [c.symbol, c.price]));

    const enriched = await Promise.all(
      users.map(async (u) => {
        const holdings = await db
          .select()
          .from(holdingsTable)
          .where(eq(holdingsTable.userId, u.id));
        const portfolioValue = holdings.reduce((sum, h) => {
          const price = coinPriceMap.get(h.symbol) ?? 0;
          return sum + parseFloat(h.amount) * price;
        }, 0);

        return {
          id: u.id,
          displayName: u.displayName,
          email: u.email,
          phone: u.phone,
          balance: parseFloat(u.balance),
          portfolioValue,
          totalValue: parseFloat(u.balance) + portfolioValue,
          referralCode: u.referralCode,
          isBanned: u.isBanned ?? false,
          isAdmin: u.isAdmin ?? false,
          tradeMode: u.tradeMode ?? "normal",
          tradeCount: tradeMap.get(u.id) ?? 0,
          createdAt: u.createdAt.toISOString(),
        };
      })
    );

    res.json({ users: enriched, page, limit });
  } catch (err) {
    req.log.error({ err }, "Admin list users error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /api/admin/users/:id ──────────────────────────────────────────────────
router.get("/admin/users/:id", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const holdings = await db.select().from(holdingsTable).where(eq(holdingsTable.userId, userId));
    const transactions = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, userId))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(20);

    const allCoins = getAllCoins();
    const coinPriceMap = new Map(allCoins.map((c) => [c.symbol, c.price]));

    const enrichedHoldings = holdings
      .filter((h) => parseFloat(h.amount) > 0)
      .map((h) => ({
        symbol: h.symbol,
        amount: parseFloat(h.amount),
        avgBuyPrice: parseFloat(h.avgBuyPrice),
        currentPrice: coinPriceMap.get(h.symbol) ?? 0,
        value: parseFloat(h.amount) * (coinPriceMap.get(h.symbol) ?? 0),
      }));

    const portfolioValue = enrichedHoldings.reduce((s, h) => s + h.value, 0);

    res.json({
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone,
      balance: parseFloat(user.balance),
      portfolioValue,
      totalValue: parseFloat(user.balance) + portfolioValue,
      referralCode: user.referralCode,
      isBanned: user.isBanned ?? false,
      isAdmin: user.isAdmin ?? false,
      tradeMode: user.tradeMode ?? "normal",
      createdAt: user.createdAt.toISOString(),
      holdings: enrichedHoldings,
      recentTransactions: transactions.map((t) => ({
        id: t.id,
        symbol: t.symbol,
        coinName: t.coinName,
        type: t.type,
        amount: parseFloat(t.amount),
        price: parseFloat(t.price),
        total: parseFloat(t.total),
        createdAt: t.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Admin get user error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /api/admin/users/:id/balance ───────────────────────────────────────
router.patch("/admin/users/:id/balance", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { amount, mode } = req.body; // mode: 'set' | 'add' | 'subtract'
    if (typeof amount !== "number" || isNaN(amount)) {
      res.status(400).json({ error: "Invalid amount" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    let newBalance: number;
    const current = parseFloat(user.balance);
    if (mode === "add") newBalance = current + amount;
    else if (mode === "subtract") newBalance = Math.max(0, current - amount);
    else newBalance = amount; // 'set'

    const [updated] = await db
      .update(usersTable)
      .set({ balance: String(newBalance) })
      .where(eq(usersTable.id, userId))
      .returning();

    res.json({ id: updated.id, balance: parseFloat(updated.balance) });
  } catch (err) {
    req.log.error({ err }, "Admin balance update error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /api/admin/users/:id/ban ────────────────────────────────────────────
router.patch("/admin/users/:id/ban", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { banned } = req.body;

    const [updated] = await db
      .update(usersTable)
      .set({ isBanned: !!banned })
      .where(eq(usersTable.id, userId))
      .returning();

    if (!updated) { res.status(404).json({ error: "User not found" }); return; }
    res.json({ id: updated.id, isBanned: updated.isBanned });
  } catch (err) {
    req.log.error({ err }, "Admin ban user error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /api/admin/users/:id/reset-portfolio ─────────────────────────────────
router.post("/admin/users/:id/reset-portfolio", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    // Clear all holdings and transactions, reset balance to 100000
    await db.delete(holdingsTable).where(eq(holdingsTable.userId, userId));
    await db.delete(transactionsTable).where(eq(transactionsTable.userId, userId));
    await db.update(usersTable).set({ balance: "100000" }).where(eq(usersTable.id, userId));

    res.json({ success: true, message: "Portfolio reset to $100,000" });
  } catch (err) {
    req.log.error({ err }, "Admin reset portfolio error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /api/admin/users/:id/holding ───────────────────────────────────────
// Directly add / subtract / set coin holdings for a user
router.patch("/admin/users/:id/holding", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { symbol, amount, mode } = req.body; // mode: 'set' | 'add' | 'subtract'

    if (!symbol || typeof symbol !== "string") {
      res.status(400).json({ error: "symbol is required" });
      return;
    }
    if (typeof amount !== "number" || isNaN(amount) || amount < 0) {
      res.status(400).json({ error: "Invalid amount" });
      return;
    }

    const sym = symbol.toUpperCase();

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const [existing] = await db
      .select()
      .from(holdingsTable)
      .where(and(eq(holdingsTable.userId, userId), eq(holdingsTable.symbol, sym)))
      .limit(1);

    const currentAmount = existing ? parseFloat(existing.amount) : 0;
    let newAmount: number;
    if (mode === "add")      newAmount = currentAmount + amount;
    else if (mode === "subtract") newAmount = Math.max(0, currentAmount - amount);
    else                     newAmount = amount; // 'set'

    if (existing) {
      await db
        .update(holdingsTable)
        .set({ amount: newAmount.toFixed(8) })
        .where(eq(holdingsTable.id, existing.id));
    } else if (newAmount > 0) {
      // Use current live price as avg buy price (admin gift — 0 cost)
      const { getCoinPrice } = await import("../lib/cryptoPrices");
      const price = getCoinPrice(sym) ?? 0;
      await db.insert(holdingsTable).values({
        userId,
        symbol: sym,
        amount: newAmount.toFixed(8),
        avgBuyPrice: price.toFixed(8),
      });
    }

    res.json({ symbol: sym, amount: newAmount });
  } catch (err) {
    req.log.error({ err }, "Admin holding update error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /api/admin/users/:id/password ──────────────────────────────────────
router.patch("/admin/users/:id/password", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { password } = req.body;
    if (!password || typeof password !== "string" || password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const { default: bcrypt } = await import("bcryptjs");
    const hashed = await bcrypt.hash(password, 12);

    await db.update(usersTable).set({ passwordHash: hashed }).where(eq(usersTable.id, userId));
    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    req.log.error({ err }, "Admin reset password error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /api/admin/users/:id/trade-mode ────────────────────────────────────
router.patch("/admin/users/:id/trade-mode", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const { mode } = req.body; // 'normal' | 'win' | 'lose'
    if (!["normal", "win", "lose"].includes(mode)) {
      res.status(400).json({ error: "mode must be 'normal', 'win', or 'lose'" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    await db.update(usersTable).set({ tradeMode: mode }).where(eq(usersTable.id, userId));
    res.json({ success: true, tradeMode: mode });
  } catch (err) {
    req.log.error({ err }, "Admin trade-mode update error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /api/admin/users/:id ───────────────────────────────────────────────
router.delete("/admin/users/:id", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    await db.delete(holdingsTable).where(eq(holdingsTable.userId, userId));
    await db.delete(transactionsTable).where(eq(transactionsTable.userId, userId));
    const [deleted] = await db.delete(usersTable).where(eq(usersTable.id, userId)).returning();
    if (!deleted) { res.status(404).json({ error: "User not found" }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Admin delete user error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
