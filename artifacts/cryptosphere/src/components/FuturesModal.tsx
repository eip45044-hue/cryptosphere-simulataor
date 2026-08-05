import { useState } from 'react';
import { X, TrendingUp, TrendingDown, Zap, ChevronDown, Info, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface FuturesModalProps {
  symbol: string;
  price: number;
  onClose: () => void;
}

const LEVERAGES = [1, 2, 5, 10, 20, 50, 100];
const SETTLE_CURRENCIES = ['USDT', 'USDC'];
const CONTRACT_TYPES = ['Perpetual', 'Quarterly'] as const;

export default function FuturesModal({ symbol, price, onClose }: FuturesModalProps) {
  const [contractType, setContractType] = useState<'Perpetual' | 'Quarterly'>('Perpetual');
  const [settleCurrency, setSettleCurrency] = useState('USDT');
  const [leverage, setLeverage] = useState(10);
  const [side, setSide] = useState<'long' | 'short'>('long');
  const [margin, setMargin] = useState('');
  const [showLeverageDropdown, setShowLeverageDropdown] = useState(false);

  const marginAmt = parseFloat(margin) || 0;
  const positionSize = marginAmt * leverage;
  const contracts = positionSize > 0 ? (positionSize / price).toFixed(6) : '0.000000';
  const liquidationPct = side === 'long' ? (1 - 0.9 / leverage) * 100 : (1 - 0.9 / leverage) * 100;
  const liqPrice = side === 'long'
    ? price * (1 - 0.9 / leverage)
    : price * (1 + 0.9 / leverage);

  const fundingRate = contractType === 'Perpetual' ? '0.01%' : 'N/A';
  const expiryLabel = contractType === 'Quarterly' ? 'Sep 27, 2026' : 'Never';

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[#0f1729] border border-border/60 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-gradient-to-r from-violet-900/30 to-blue-900/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
                <Zap className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <h2 className="font-bold text-foreground text-base">Futures</h2>
                <p className="text-xs text-muted-foreground">Perpetual &amp; Futures contracts</p>
              </div>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-white/5 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4">

            {/* Info banner */}
            <div className="flex items-start gap-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl p-3">
              <Info className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-violet-300 leading-relaxed">
                Trade Perpetual and Futures contracts settled in USDT, USDC, or other cryptos.
                Use leverage to amplify your position — losses can exceed your margin.
              </p>
            </div>

            {/* Contract type + settle currency */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Contract Type</label>
                <div className="flex rounded-lg border border-border overflow-hidden">
                  {CONTRACT_TYPES.map(ct => (
                    <button
                      key={ct}
                      onClick={() => setContractType(ct)}
                      className={`flex-1 py-2 text-xs font-medium transition-colors ${
                        contractType === ct
                          ? 'bg-violet-600 text-white'
                          : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                      }`}
                    >
                      {ct}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Settlement</label>
                <div className="flex rounded-lg border border-border overflow-hidden">
                  {SETTLE_CURRENCIES.map(c => (
                    <button
                      key={c}
                      onClick={() => setSettleCurrency(c)}
                      className={`flex-1 py-2 text-xs font-medium transition-colors ${
                        settleCurrency === c
                          ? 'bg-blue-600 text-white'
                          : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Market info row */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-card/50 rounded-lg p-2.5 text-center">
                <div className="text-muted-foreground mb-0.5">Mark Price</div>
                <div className="font-mono font-semibold text-foreground">${price.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
              </div>
              <div className="bg-card/50 rounded-lg p-2.5 text-center">
                <div className="text-muted-foreground mb-0.5">Funding / 8h</div>
                <div className="font-mono font-semibold text-green-400">{fundingRate}</div>
              </div>
              <div className="bg-card/50 rounded-lg p-2.5 text-center">
                <div className="text-muted-foreground mb-0.5">Expiry</div>
                <div className="font-mono font-semibold text-foreground text-[11px]">{expiryLabel}</div>
              </div>
            </div>

            {/* Long / Short toggle */}
            <div className="flex rounded-xl overflow-hidden border border-border">
              <button
                onClick={() => setSide('long')}
                className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold transition-colors ${
                  side === 'long'
                    ? 'bg-green-600 text-white'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                <TrendingUp className="w-4 h-4" /> Long
              </button>
              <button
                onClick={() => setSide('short')}
                className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold transition-colors ${
                  side === 'short'
                    ? 'bg-red-600 text-white'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                <TrendingDown className="w-4 h-4" /> Short
              </button>
            </div>

            {/* Leverage selector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-muted-foreground">Leverage</label>
                <div className="relative">
                  <button
                    onClick={() => setShowLeverageDropdown(v => !v)}
                    className="flex items-center gap-1.5 bg-violet-600/20 border border-violet-500/30 text-violet-300 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-violet-600/30 transition-colors"
                  >
                    {leverage}× <ChevronDown className="w-3 h-3" />
                  </button>
                  {showLeverageDropdown && (
                    <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-lg shadow-xl z-10 overflow-hidden">
                      {LEVERAGES.map(lv => (
                        <button
                          key={lv}
                          onClick={() => { setLeverage(lv); setShowLeverageDropdown(false); }}
                          className={`block w-full text-left px-4 py-2 text-xs font-mono hover:bg-accent transition-colors ${leverage === lv ? 'text-violet-400 font-bold' : 'text-foreground'}`}
                        >
                          {lv}×
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {/* Leverage quick-select pills */}
              <div className="flex gap-1.5 flex-wrap">
                {LEVERAGES.map(lv => (
                  <button
                    key={lv}
                    onClick={() => setLeverage(lv)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${
                      leverage === lv
                        ? 'border-violet-500 bg-violet-500/20 text-violet-300'
                        : 'border-border text-muted-foreground hover:border-violet-500/50 hover:text-violet-300'
                    }`}
                  >
                    {lv}×
                  </button>
                ))}
              </div>
            </div>

            {/* Margin input */}
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Margin ({settleCurrency})</label>
              <div className="relative">
                <Input
                  type="number"
                  min="0"
                  placeholder="0.00"
                  value={margin}
                  onChange={e => setMargin(e.target.value)}
                  className="pr-16 font-mono text-base h-11 bg-card/50"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">{settleCurrency}</span>
              </div>
            </div>

            {/* Position summary */}
            {marginAmt > 0 && (
              <div className={`rounded-xl border p-3 space-y-2 text-xs ${side === 'long' ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Position Size</span>
                  <span className="font-mono font-semibold text-foreground">${positionSize.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{symbol} Contracts</span>
                  <span className="font-mono text-foreground">{contracts}</span>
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
                Futures trading carries significant risk. Leverage amplifies both gains and losses. You may lose more than your initial margin. Trade responsibly.
              </p>
            </div>

            {/* Open Position button */}
            <Button
              className={`w-full h-12 text-base font-bold ${
                side === 'long'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
              disabled={!margin || marginAmt <= 0}
            >
              {side === 'long' ? <TrendingUp className="mr-2 h-5 w-5" /> : <TrendingDown className="mr-2 h-5 w-5" />}
              Open {leverage}× {side === 'long' ? 'Long' : 'Short'} — {symbol}/{settleCurrency}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
