import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { generateReferralCode } from "../lib/referralCode";
import { RegisterBody, LoginBody } from "@workspace/api-zod";

const router = Router();

router.post("/auth/register", async (req, res) => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { email, phone, password, displayName, referralCode } = parsed.data;

  if (!email && !phone) {
    res.status(400).json({ error: "Email or phone is required" });
    return;
  }

  try {
    // Check if user already exists
    const conditions = [];
    if (email) conditions.push(eq(usersTable.email, email));
    if (phone) conditions.push(eq(usersTable.phone, phone));

    const existing = await db
      .select()
      .from(usersTable)
      .where(or(...conditions))
      .limit(1);

    if (existing.length > 0) {
      res.status(400).json({ error: "Email or phone already registered" });
      return;
    }

    // Find referrer
    let referredById: number | null = null;
    if (referralCode) {
      const referrer = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.referralCode, referralCode))
        .limit(1);
      if (referrer.length > 0) {
        referredById = referrer[0].id;
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newReferralCode = generateReferralCode();

    // Start with $100,000 virtual balance, +$500 bonus if referred
    const startingBalance = referredById ? "100500" : "100000";

    const [user] = await db
      .insert(usersTable)
      .values({
        displayName,
        email: email ?? null,
        phone: phone ?? null,
        passwordHash,
        referralCode: newReferralCode,
        referredById,
        balance: startingBalance,
      })
      .returning();

    (req.session as any).userId = user.id;

    res.status(201).json({
      user: {
        id: user.id,
        displayName: user.displayName,
        email: user.email,
        phone: user.phone,
        balance: parseFloat(user.balance),
        referralCode: user.referralCode,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (err) {
    req.log.error({ err }, "Registration error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { identifier, password } = parsed.data;

  try {
    const user = await db
      .select()
      .from(usersTable)
      .where(or(eq(usersTable.email, identifier), eq(usersTable.phone, identifier)))
      .limit(1);

    if (user.length === 0) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user[0].passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    if (user[0].isBanned) {
      res.status(403).json({ error: "Your account has been suspended. Please contact support." });
      return;
    }

    (req.session as any).userId = user[0].id;

    res.json({
      user: {
        id: user[0].id,
        displayName: user[0].displayName,
        email: user[0].email,
        phone: user[0].phone,
        balance: parseFloat(user[0].balance),
        referralCode: user[0].referralCode,
        createdAt: user[0].createdAt.toISOString(),
      },
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

router.get("/auth/me", async (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    res.json({
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone,
      balance: parseFloat(user.balance),
      referralCode: user.referralCode,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
