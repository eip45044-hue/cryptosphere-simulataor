import { useState, useEffect, useCallback } from 'react';
import {
  X, TrendingUp, TrendingDown, Zap, ChevronDown,
  Info, AlertTriangle, Loader2, BarChart2, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getGetMeQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

/* ─── types ─── */
interface FuturesPosition {
  id: number;
  symbol: string;
  side: 'long' | 'short';
  leverage: number;
  margin: number;
  positionSize: number;
  entryPrice: number;
  currentPrice: number;
  liquidationPrice: number;
  contractType: string;
  settleCurrency: string;
  status: string;
  unrealizedPnl: number;
  pnlPct: number;
  createdAt: string;
  closedAt: string | null;
}

interface Props {
  symbol: string;
  price: number;
  onClose: () => void;
}

/* ─── constants ─── */
const LEVERAGES = [1, 2, 5, 10, 20, 50, 100];
const SETTLE_CURRENCIES = ['USDT', 'USDC'];
const CONTRACT_TYPES = ['Perpetual', 'Quarterly'] as const;

/* ─── helpers ─── */
const BASE = import.meta.env.BASE_URL?.replace(/\/$/, '') ?? '';
async function apiFetch(path: string, opts?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(opts?.headers ?? {}) },
    ...opts,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
  return json;
}

/* ─── component ─── */
export default function FuturesModal({ symbol, price, onClose }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  /* tabs */
  const [tab, setTab] = useState<'open' | 'positions'>('open');

  /* open-position form */
  const [contractType, setContractType] = useState<'Perpetual' | 'Quarterly'>('Perpetual');
  const [settleCurrency, setSettleCurrency] = useState('USDT');
  const [leverage, setLeverage] = useState(10);
  const [side, setSide] = useState<'long' | 'short'>('long');
  const [margin, setMargin] = useState('');
  const [showLevDrop, setShowLevDrop] = useState(false);
  const [opening, setOpening] = useState(false);

  /* user balance */
  const [userBalance, setUserBalance] = useState<number | null>(null);

  /* positions */
  const [positions, setPositions] = useState<FuturesPosition[]>([]);
  const [loadingPos, setLoadingPos] = useState(false);
  const [closingId, setClosingId] = useState<number | null>(null);

  /* derived */
  const marginAmt   = parseFloat(margin) || 0;
  const positionSize = marginAmt * leverage;
  const contracts   = positionSize > 0 ? (positionSize / price).toFixed(6) : '0.000000';
  const liqPrice    = side === 'long'
    ? price * (1 - 0.9 / leverage)
    : price * (1 + 0.9 / leverage);
  const fundingRate = contractType === 'Perpetual' ? '0.01%' : 'N/A';
  const expiryLabel = contractType === 'Quarterly' ? 'Sep 27, 2026' : 'Never';

  /* load positions + balance */
  const loadPositions = useCallback(async () => {
    setLoadingPos(true);
    try {
      const [posData, meData] = await Promise.all([
        apiFetch('/api/futures/positions'),
        apiFetch('/api/auth/me').catch(() => null),
      ]);
      setPositions(posData.positions ?? []);
      if (meData?.balance != null) setUserBalance(meData.balance);
    } catch {
      /* unauthenticated – silently ignore */
    } finally {
      setLoadingPos(false);
    }
  }, []);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  /* open position */
  const handleOpen = async () => {
    if (marginAmt <= 0) return;
    if (userBalance !== null && marginAmt > userBalance) {
      toast({
        title: 'Insufficient Balance',
        description: `Available: $${userBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        variant: 'destructive',
      });
      return;
    }
    setOpening(true);
    try {
      const result = await apiFetch('/api/futures/open', {
        method: 'POST',
        body: JSON.stringify({
          symbol,
          side,
          leverage,
          margin: marginAmt,
          contractType,
          settleCurrency,
        }),
      });
      toast({
        title: `${side === 'long' ? '📈 Long' : '📉 Short'} Position Opened`,
        description: `${leverage}× ${symbol}/${settleCurrency} · Entry $${result.entryPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })} · Margin $${marginAmt.toFixed(2)}`,
      });
      setMargin('');
      queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      await loadPositions();
      setTab('positions');
    } catch (err: any) {
      toast({ title: 'Failed to Open Position', description: err.message, variant: 'destructive' });
    } finally {
      setOpening(false);
    }
  };

  /* close position */
  const handleClose = async (posId: number) => {
    setClosingId(posId);
    try {
      const result = await apiFetch(`/api/futures/close/${posId}`, { method: 'POST' });
      const pnl = result.pnl as number;
      toast({
        title: pnl >= 0 ? '✅ Position Closed — Profit' : '❌ Position Closed — Loss',
        description: `P&L: ${pnl >= 0 ? '+' : ''}$${Math.abs(pnl).toFixed(2)} (${result.pnlPct >= 0 ? '+' : ''}${result.pnlPct.toFixed(2)}%)`,
        variant: pnl >= 0 ? 'default' : 'destructive',
      });
      queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      await loadPositions();
    } catch (err: any) {
      toast({ title: 'Failed to Close', description: err.message, variant: 'destructive' });
    } finally {
      setClosingId(null);
    }
  };

  const openPositions   = positions.filter(p => p.status === 'open');
  const closedPositions = positions.filter(p => p.status === 'closed');

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[#0f1729] border border-border/60 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-gradient-to-r from-violet-900/30 to-blue-900/20 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
                <Zap className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <h2 className="font-bold text-foreground text-base">Futures — {symbol}</h2>
                <p className="text-xs text-muted-foreground">Perpetual &amp; Futures contracts</p>
              </div>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-white/5 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab switcher */}
          <div className="flex border-b border-border/50 flex-shrink-0">
            <button
              onClick={() => setTab('open')}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${tab === 'open' ? 'text-violet-400 border-b-2 border-violet-500' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Open Position
            </button>
            <button
              onClick={() => { setTab('positions'); loadPositions(); }}
              className={`flex-1 py-2.5 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${tab === 'positions' ? 'text-violet-400 border-b-2 border-violet-500' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              My Positions
              {openPositions.length > 0 && (
                <span className="bg-violet-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{openPositions.length}</span>
              )}
            </button>
          </div>

          <div className="overflow-y-auto flex-1">

            {/* ── OPEN POSITION TAB ── */}
            {tab === 'open' && (
              <div className="p-5 space-y-4">

                {/* Info banner */}
                <div className="flex items-start gap-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl p-3">
                  <Info className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-violet-300 leading-relaxed">
                    Trade Perpetual and Futures contracts settled in USDT, USDC, or other cryptos.
                    Use leverage to amplify your position — losses can exceed your margin.
                  </p>
                </div>

                {/* Contract type + settlement */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Contract Type</label>
                    <div className="flex rounded-lg border border-border overflow-hidden">
                      {CONTRACT_TYPES.map(ct => (
                        <button key={ct} onClick={() => setContractType(ct)}
                          className={`flex-1 py-2 text-xs font-medium transition-colors ${contractType === ct ? 'bg-violet-600 text-white' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
                          {ct}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Settlement</label>
                    <div className="flex rounded-lg border border-border overflow-hidden">
                      {SETTLE_CURRENCIES.map(c => (
                        <button key={c} onClick={() => setSettleCurrency(c)}
                          className={`flex-1 py-2 text-xs font-medium transition-colors ${settleCurrency === c ? 'bg-blue-600 text-white' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Market info */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="bg-card/50 rounded-lg p-2.5 text-center">
                    <div className="text-muted-foreground mb-0.5">Mark Price</div>
                    <div className="font-mono font-semibold">${price.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                  </div>
                  <div className="bg-card/50 rounded-lg p-2.5 text-center">
                    <div className="text-muted-foreground mb-0.5">Funding / 8h</div>
                    <div className="font-mono font-semibold text-green-400">{fundingRate}</div>
                  </div>
                  <div className="bg-card/50 rounded-lg p-2.5 text-center">
                    <div className="text-muted-foreground mb-0.5">Expiry</div>
                    <div className="font-mono font-semibold text-[11px]">{expiryLabel}</div>
                  </div>
                </div>

                {/* Long / Short */}
                <div className="flex rounded-xl overflow-hidden border border-border">
                  <button onClick={() => setSide('long')}
                    className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold transition-colors ${side === 'long' ? 'bg-green-600 text-white' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
                    <TrendingUp className="w-4 h-4" /> Long
                  </button>
                  <button onClick={() => setSide('short')}
                    className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold transition-colors ${side === 'short' ? 'bg-red-600 text-white' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
                    <TrendingDown className="w-4 h-4" /> Short
                  </button>
                </div>

                {/* Leverage */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs text-muted-foreground">Leverage</label>
                    <div className="relative">
                      <button onClick={() => setShowLevDrop(v => !v)}
                        className="flex items-center gap-1.5 bg-violet-600/20 border border-violet-500/30 text-violet-300 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-violet-600/30 transition-colors">
                        {leverage}× <ChevronDown className="w-3 h-3" />
                      </button>
                      {showLevDrop && (
                        <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-lg shadow-xl z-10 overflow-hidden">
                          {LEVERAGES.map(lv => (
                            <button key={lv} onClick={() => { setLeverage(lv); setShowLevDrop(false); }}
                              className={`block w-full text-left px-4 py-2 text-xs font-mono hover:bg-accent transition-colors ${leverage === lv ? 'text-violet-400 font-bold' : 'text-foreground'}`}>
                              {lv}×
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {LEVERAGES.map(lv => (
                      <button key={lv} onClick={() => setLeverage(lv)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${leverage === lv ? 'border-violet-500 bg-violet-500/20 text-violet-300' : 'border-border text-muted-foreground hover:border-violet-500/50 hover:text-violet-300'}`}>
                        {lv}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* Margin */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs text-muted-foreground">Margin ({settleCurrency})</label>
                    {userBalance !== null && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          Available: <span className="text-foreground font-mono font-semibold">${userBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setMargin(userBalance.toFixed(2))}
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
                        >
                          MAX
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <Input type="number" min="0" placeholder="0.00" value={margin}
                      onChange={e => setMargin(e.target.value)}
                      className={`pr-16 font-mono text-base h-11 bg-card/50 ${userBalance !== null && marginAmt > userBalance ? 'border-destructive focus-visible:ring-destructive' : ''}`} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">{settleCurrency}</span>
                  </div>
                  {userBalance !== null && marginAmt > userBalance && marginAmt > 0 && (
                    <p className="text-xs text-destructive mt-1">Exceeds available balance</p>
                  )}
                </div>

                {/* Position summary */}
                {marginAmt > 0 && (
                  <div className={`rounded-xl border p-3 space-y-2 text-xs ${side === 'long' ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Position Size</span>
                      <span className="font-mono font-semibold">${positionSize.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{symbol} Contracts</span>
                      <span className="font-mono">{contracts}</span>
                    </div>
                    <div className="flex justify-between border-t border-border/50 pt-2">
                      <span className="text-muted-foreground">Est. Liquidation</span>
                      <span className="font-mono font-semibold text-red-400">${liqPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                )}

                {/* Risk warning */}
                <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-[11px] text-amber-300/80 leading-relaxed">
                    Futures trading carries significant risk. Leverage amplifies both gains and losses.
                    You may lose more than your initial margin. Trade responsibly.
                  </p>
                </div>

                {/* Open button */}
                <Button
                  className={`w-full h-12 text-base font-bold ${side === 'long' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white`}
                  onClick={handleOpen}
                  disabled={opening || !margin || marginAmt <= 0 || (userBalance !== null && marginAmt > userBalance)}
                >
                  {opening
                    ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening...</>
                    : <>{side === 'long' ? <TrendingUp className="mr-2 h-5 w-5" /> : <TrendingDown className="mr-2 h-5 w-5" />}
                        Open {leverage}× {side === 'long' ? 'Long' : 'Short'} — {symbol}/{settleCurrency}
                      </>
                  }
                </Button>
              </div>
            )}

            {/* ── MY POSITIONS TAB ── */}
            {tab === 'positions' && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Open Positions</h3>
                  <button onClick={loadPositions} disabled={loadingPos}
                    className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded">
                    <RefreshCw className={`w-4 h-4 ${loadingPos ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {loadingPos ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : openPositions.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground text-sm">
                    No open positions.<br />
                    <button onClick={() => setTab('open')} className="text-violet-400 hover:text-violet-300 mt-1 text-xs underline">Open a position →</button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {openPositions.map(p => {
                      const pnlPos = p.unrealizedPnl >= 0;
                      return (
                        <div key={p.id} className={`rounded-xl border p-4 space-y-3 ${pnlPos ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${p.side === 'long' ? 'text-green-400 border-green-500/30 bg-green-500/10' : 'text-red-400 border-red-500/30 bg-red-500/10'}`}>
                                {p.side === 'long' ? '▲ LONG' : '▼ SHORT'}
                              </span>
                              <span className="font-bold text-sm">{p.symbol}/{p.settleCurrency}</span>
                              <span className="text-xs text-muted-foreground">{p.leverage}×</span>
                            </div>
                            <span className="text-xs text-muted-foreground">{p.contractType}</span>
                          </div>

                          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Entry Price</span>
                              <span className="font-mono">${p.entryPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Mark Price</span>
                              <span className="font-mono">${p.currentPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Margin</span>
                              <span className="font-mono">${p.margin.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Size</span>
                              <span className="font-mono">${p.positionSize.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Liq. Price</span>
                              <span className="font-mono text-red-400">${p.liquidationPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Unreal. P&L</span>
                              <span className={`font-mono font-bold ${pnlPos ? 'text-green-400' : 'text-red-400'}`}>
                                {pnlPos ? '+' : ''}${p.unrealizedPnl.toFixed(2)} ({pnlPos ? '+' : ''}{p.pnlPct.toFixed(2)}%)
                              </span>
                            </div>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full border-border/60 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 text-xs"
                            onClick={() => handleClose(p.id)}
                            disabled={closingId === p.id}
                          >
                            {closingId === p.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                            Close Position at Market
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Closed positions history */}
                {closedPositions.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-2 text-muted-foreground">History</h3>
                    <div className="space-y-2">
                      {closedPositions.slice(0, 5).map(p => {
                        const pnlPos = p.unrealizedPnl >= 0;
                        return (
                          <div key={p.id} className="bg-card/40 border border-border/40 rounded-lg px-3 py-2.5 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className={`font-bold ${p.side === 'long' ? 'text-green-400' : 'text-red-400'}`}>
                                {p.side === 'long' ? '▲' : '▼'} {p.symbol}
                              </span>
                              <span className="text-muted-foreground">{p.leverage}× · {p.contractType}</span>
                            </div>
                            <span className={`font-mono font-bold ${pnlPos ? 'text-green-400' : 'text-red-400'}`}>
                              {pnlPos ? '+' : ''}${p.unrealizedPnl.toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
