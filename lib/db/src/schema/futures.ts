import { pgTable, serial, integer, text, numeric, timestamp, boolean } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const futuresPositionsTable = pgTable("futures_positions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(),              // 'long' | 'short'
  leverage: integer("leverage").notNull(),
  margin: numeric("margin", { precision: 20, scale: 8 }).notNull(),
  positionSize: numeric("position_size", { precision: 20, scale: 8 }).notNull(),
  entryPrice: numeric("entry_price", { precision: 20, scale: 8 }).notNull(),
  liquidationPrice: numeric("liquidation_price", { precision: 20, scale: 8 }).notNull(),
  contractType: text("contract_type").notNull(),   // 'Perpetual' | 'Quarterly'
  settleCurrency: text("settle_currency").notNull(), // 'USDT' | 'USDC'
  status: text("status").notNull().default("open"),  // 'open' | 'closed'
  closedPrice: numeric("closed_price", { precision: 20, scale: 8 }),
  pnl: numeric("pnl", { precision: 20, scale: 8 }),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type FuturesPosition = typeof futuresPositionsTable.$inferSelect;
