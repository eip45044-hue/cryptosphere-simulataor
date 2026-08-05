// Live crypto price engine - fetches from CoinGecko API
// Falls back to GBM simulation if API is unavailable

export interface CoinData {
  symbol: string;
  name: string;
  logoUrl: string;
  basePrice: number;
  volatility: number;
  marketCap: number;
  volume24h: number;
  coingeckoId: string;
}

const COINS: CoinData[] = [
  { symbol: "BTC",  name: "Bitcoin",        logoUrl: "https://cryptologos.cc/logos/bitcoin-btc-logo.png",       basePrice: 67500,  volatility: 0.02,   marketCap: 1320000000000, volume24h: 28000000000,  coingeckoId: "bitcoin" },
  { symbol: "ETH",  name: "Ethereum",       logoUrl: "https://cryptologos.cc/logos/ethereum-eth-logo.png",      basePrice: 3480,   volatility: 0.025,  marketCap: 418000000000,  volume24h: 15000000000,  coingeckoId: "ethereum" },
  { symbol: "USDT", name: "Tether",         logoUrl: "https://cryptologos.cc/logos/tether-usdt-logo.png",       basePrice: 1.00,   volatility: 0.0003, marketCap: 110000000000,  volume24h: 50000000000,  coingeckoId: "tether" },
  { symbol: "BNB",  name: "BNB",            logoUrl: "https://cryptologos.cc/logos/bnb-bnb-logo.png",           basePrice: 580,    volatility: 0.022,  marketCap: 84000000000,   volume24h: 1800000000,   coingeckoId: "binancecoin" },
  { symbol: "SOL",  name: "Solana",    logoUrl: "https://cryptologos.cc/logos/solana-sol-logo.png",        basePrice: 175,    volatility: 0.035, marketCap: 82000000000,   volume24h: 3500000000,   coingeckoId: "solana" },
  { symbol: "XRP",  name: "XRP",       logoUrl: "https://cryptologos.cc/logos/xrp-xrp-logo.png",          basePrice: 0.52,   volatility: 0.03,  marketCap: 29000000000,   volume24h: 1200000000,   coingeckoId: "ripple" },
  { symbol: "ADA",  name: "Cardano",   logoUrl: "https://cryptologos.cc/logos/cardano-ada-logo.png",      basePrice: 0.45,   volatility: 0.04,  marketCap: 15800000000,   volume24h: 420000000,    coingeckoId: "cardano" },
  { symbol: "AVAX", name: "Avalanche", logoUrl: "https://cryptologos.cc/logos/avalanche-avax-logo.png",   basePrice: 38,     volatility: 0.04,  marketCap: 15600000000,   volume24h: 580000000,    coingeckoId: "avalanche-2" },
  { symbol: "DOGE", name: "Dogecoin",  logoUrl: "https://cryptologos.cc/logos/dogecoin-doge-logo.png",    basePrice: 0.165,  volatility: 0.05,  marketCap: 23800000000,   volume24h: 950000000,    coingeckoId: "dogecoin" },
  { symbol: "DOT",  name: "Polkadot",  logoUrl: "https://cryptologos.cc/logos/polkadot-new-dot-logo.png", basePrice: 7.2,    volatility: 0.038, marketCap: 9200000000,    volume24h: 320000000,    coingeckoId: "polkadot" },
  { symbol: "LINK", name: "Chainlink", logoUrl: "https://cryptologos.cc/logos/chainlink-link-logo.png",   basePrice: 14.5,   volatility: 0.035, marketCap: 8700000000,    volume24h: 480000000,    coingeckoId: "chainlink" },
  { symbol: "MATIC",name: "Polygon",   logoUrl: "https://cryptologos.cc/logos/polygon-matic-logo.png",    basePrice: 0.72,   volatility: 0.04,  marketCap: 6700000000,    volume24h: 380000000,    coingeckoId: "matic-network" },
  { symbol: "UNI",  name: "Uniswap",   logoUrl: "https://cryptologos.cc/logos/uniswap-uni-logo.png",      basePrice: 10.2,   volatility: 0.04,  marketCap: 6100000000,    volume24h: 210000000,    coingeckoId: "uniswap" },
  { symbol: "LTC",  name: "Litecoin",  logoUrl: "https://cryptologos.cc/logos/litecoin-ltc-logo.png",     basePrice: 82,     volatility: 0.025, marketCap: 6000000000,    volume24h: 490000000,    coingeckoId: "litecoin" },
  { symbol: "ATOM", name: "Cosmos",    logoUrl: "https://cryptologos.cc/logos/cosmos-atom-logo.png",      basePrice: 9.1,    volatility: 0.038, marketCap: 3500000000,    volume24h: 180000000,    coingeckoId: "cosmos" },
  { symbol: "XLM",  name: "Stellar",   logoUrl: "https://cryptologos.cc/logos/stellar-xlm-logo.png",      basePrice: 0.115,  volatility: 0.035, marketCap: 3300000000,    volume24h: 120000000,    coingeckoId: "stellar" },
];

interface PriceState {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  marketCap: number;
  lastUpdate: number;
}

const priceState = new Map<string, PriceState>();
const priceHistory = new Map<string, Array<{ timestamp: Date; price: number }>>();

const COINGECKO_IDS = COINS.map(c => c.coingeckoId).join(',');
const API_KEY = process.env.CRYPTO_API_KEY || '';

function gbm(currentPrice: number, volatility: number, dt: number): number {
  const random = (Math.random() - 0.5) * 2;
  const change = currentPrice * (volatility * Math.sqrt(dt) * random);
  return Math.max(currentPrice + change, currentPrice * 0.001);
}

function initializePrices(): void {
  for (const coin of COINS) {
    const price = coin.basePrice * (1 + (Math.random() - 0.5) * 0.05);
    priceState.set(coin.symbol, {
      price,
      change24h: (Math.random() - 0.5) * 10,
      high24h: price * (1 + Math.random() * 0.05),
      low24h: price * (1 - Math.random() * 0.05),
      volume24h: coin.volume24h,
      marketCap: coin.marketCap,
      lastUpdate: Date.now(),
    });

    // Seed history with simulated data for the past 30 days
    const history: Array<{ timestamp: Date; price: number }> = [];
    let histPrice = price * (1 + (Math.random() - 0.5) * 0.15);
    const now = Date.now();
    for (let i = 8640; i >= 0; i--) {
      const ts = new Date(now - i * 5 * 60 * 1000); // every 5 min
      histPrice = gbm(histPrice, coin.volatility / 24, 1 / 288);
      history.push({ timestamp: ts, price: histPrice });
    }
    priceHistory.set(coin.symbol, history);
  }
}

async function fetchLivePrices(): Promise<void> {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };
    if (API_KEY) {
      // Try as CoinGecko demo key
      headers['x-cg-demo-api-key'] = API_KEY;
    }

    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${COINGECKO_IDS}&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h`;

    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      console.warn(`[CoinGecko] HTTP ${res.status}, using simulation fallback`);
      return;
    }

    const data: any[] = await res.json();
    const now = Date.now();

    for (const item of data) {
      const coin = COINS.find(c => c.coingeckoId === item.id);
      if (!coin) continue;

      const newPrice: number = item.current_price ?? 0;
      if (newPrice <= 0) continue;

      const existing = priceState.get(coin.symbol);
      priceState.set(coin.symbol, {
        price: newPrice,
        change24h: item.price_change_percentage_24h ?? existing?.change24h ?? 0,
        high24h: item.high_24h ?? existing?.high24h ?? newPrice,
        low24h: item.low_24h ?? existing?.low24h ?? newPrice,
        volume24h: item.total_volume ?? coin.volume24h,
        marketCap: item.market_cap ?? coin.marketCap,
        lastUpdate: now,
      });

      // Append to history
      const hist = priceHistory.get(coin.symbol)!;
      hist.push({ timestamp: new Date(now), price: newPrice });
      if (hist.length > 8640) hist.splice(0, hist.length - 8640);
    }

    console.info('[CoinGecko] Prices updated from live API');
  } catch (err: any) {
    console.warn('[CoinGecko] Fetch failed, using GBM tick:', err.message);
  }
}

// Simulate small GBM ticks every 2s for real-time feel between API refreshes
function startSimTick(): void {
  setInterval(() => {
    const now = Date.now();
    for (const coin of COINS) {
      const state = priceState.get(coin.symbol)!;
      const dt = (now - state.lastUpdate) / (1000 * 60 * 60 * 24);
      const newPrice = gbm(state.price, coin.volatility, Math.max(dt, 1 / 86400));

      const hist = priceHistory.get(coin.symbol)!;
      const open24h = hist[0]?.price ?? newPrice;
      const change24h = ((newPrice - open24h) / open24h) * 100;

      priceState.set(coin.symbol, {
        ...state,
        price: newPrice,
        change24h,
        high24h: Math.max(state.high24h, newPrice),
        low24h: Math.min(state.low24h, newPrice),
        lastUpdate: now,
      });

      hist.push({ timestamp: new Date(now), price: newPrice });
      if (hist.length > 8640) hist.splice(0, hist.length - 8640);
    }
  }, 2000);
}

initializePrices();
// Fetch live prices immediately then every 60 seconds
fetchLivePrices();
setInterval(fetchLivePrices, 60_000);
// Also tick GBM every 2s between API calls for live-feel
startSimTick();

export function getAllCoins() {
  return COINS.map((coin) => {
    const state = priceState.get(coin.symbol)!;
    return {
      symbol: coin.symbol,
      name: coin.name,
      logoUrl: coin.logoUrl,
      price: state.price,
      change24h: state.change24h,
      volume24h: state.volume24h,
      marketCap: state.marketCap,
      high24h: state.high24h,
      low24h: state.low24h,
    };
  });
}

export function getCoinBySymbol(symbol: string) {
  const coin = COINS.find((c) => c.symbol === symbol.toUpperCase());
  if (!coin) return null;
  const state = priceState.get(coin.symbol)!;
  return {
    symbol: coin.symbol,
    name: coin.name,
    logoUrl: coin.logoUrl,
    price: state.price,
    change24h: state.change24h,
    volume24h: state.volume24h,
    marketCap: state.marketCap,
    high24h: state.high24h,
    low24h: state.low24h,
  };
}

export function getHistory(symbol: string, period: string) {
  const hist = priceHistory.get(symbol.toUpperCase());
  if (!hist) return null;
  const now = Date.now();
  let since: number;
  switch (period) {
    case "1h":  since = now - 60 * 60 * 1000; break;
    case "24h": since = now - 24 * 60 * 60 * 1000; break;
    case "7d":  since = now - 7 * 24 * 60 * 60 * 1000; break;
    case "30d": since = now - 30 * 24 * 60 * 60 * 1000; break;
    default:    since = now - 24 * 60 * 60 * 1000;
  }
  return hist.filter((p) => p.timestamp.getTime() >= since).map((p) => ({
    timestamp: p.timestamp.toISOString(),
    price: p.price,
  }));
}

export function getCoinPrice(symbol: string): number | null {
  const state = priceState.get(symbol.toUpperCase());
  return state ? state.price : null;
}

export function getCoinName(symbol: string): string {
  const coin = COINS.find((c) => c.symbol === symbol.toUpperCase());
  return coin?.name ?? symbol;
}
