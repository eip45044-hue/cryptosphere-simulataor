import { Router } from "express";
import { getAllCoins, getCoinBySymbol, getHistory } from "../lib/cryptoPrices";

const router = Router();

router.get("/market/coins", (_req, res) => {
  res.json(getAllCoins());
});

router.get("/market/coins/:symbol", (req, res) => {
  const coin = getCoinBySymbol(req.params.symbol);
  if (!coin) {
    res.status(404).json({ error: "Coin not found" });
    return;
  }
  res.json(coin);
});

router.get("/market/coins/:symbol/history/:period", (req, res) => {
  const { symbol, period } = req.params;
  const validPeriods = ["1h", "24h", "7d", "30d"];
  const p = validPeriods.includes(period) ? period : "24h";
  const history = getHistory(symbol, p);
  if (!history) {
    res.status(404).json({ error: "Coin not found" });
    return;
  }
  res.json(history);
});

export default router;
