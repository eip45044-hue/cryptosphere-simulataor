import { useState, useMemo } from 'react';
import { useParams, Link } from 'wouter';
import {
  useGetCoin,
  useGetCoinHistory,
  useGetCoins,
  useBuyCoin,
  useSellCoin,
  useGetPortfolio,
  getGetPortfolioQueryKey,
  getGetPortfolioSummaryQueryKey,
  getGetTransactionsQueryKey,
  getGetMeQueryKey
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Loader2, Info, ArrowLeftRight, ChevronDown, Zap } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import FuturesModal from '@/components/FuturesModal';

// Chart colours as explicit hex-ish values (CSS vars can fail inside recharts SVG)
const SUCCESS_COLOR = '#22c55e';
const DANGER_COLOR  = '#ef4444';

export default function CoinDetail() {
  const { symbol } = useParams<{ symbol: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [period, setPeriod] = useState('24h');
  const [tradeAmount, setTradeAmount] = useState('');
  const [showFutures, setShowFutures] = useState(false);

  // Convert state
  const [convertFrom, setConvertFrom] = useState('');
  const [convertTo, setConvertTo] = useState('');
  const [convertAmount, setConvertAmount] = useState('');

  const { data: coin, isLoading: loadingCoin, error: coinError } = useGetCoin(symbol ?? '', { query: { refetchInterval: 3000, enabled: !!symbol } });
  const { data: history, isLoading: loadingHistory } = useGetCoinHistory(symbol ?? '', period, { query: { enabled: !!symbol } });
  const { data: portfolio } = useGetPortfolio();
  const { data: allCoins } = useGetCoins();

  const buyMutation  = useBuyCoin();
  const sellMutation = useSellCoin();

  const holding = portfolio?.holdings.find(h => h.symbol === symbol);
  const maxSell = holding?.amount ?? 0;

  const isPositive  = (coin?.change24h ?? 0) >= 0;
  const chartColor  = isPositive ? SUCCESS_COLOR : DANGER_COLOR;

  const chartData = useMemo(() => {
    if (!history) return [];
    // Downsample to max 200 points to keep the chart fast
    const MAX_PTS = 200;
    const pts = history.length > MAX_PTS
      ? history.filter((_, i) => i % Math.ceil(history.length / MAX_PTS) === 0)
      : history;
    return pts.map(p => ({
      time: new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date(p.timestamp).toLocaleDateString(),
      price: p.price,
    }));
  }, [history]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPortfolioSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  };

  const handleTrade = (type: 'buy' | 'sell') => {
    const amt = parseFloat(tradeAmount);
    if (isNaN(amt) || amt <= 0) {
      toast({ title: 'Invalid amount', description: 'Please enter a valid amount greater than 0', variant: 'destructive' });
      return;
    }
    const mutation = type === 'buy' ? buyMutation : sellMutation;
    mutation.mutate({ data: { symbol: symbol!, amount: amt } }, {
      onSuccess: (result) => {
        toast({
          title: 'Trade Executed',
          description: `Successfully ${type === 'buy' ? 'bought' : 'sold'} ${result.amount} ${result.symbol} for $${result.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        });
        setTradeAmount('');
        invalidateAll();
      },
      onError: (err: any) => {
        toast({ title: 'Trade Failed', description: err.error || 'An error occurred', variant: 'destructive' });
      },
    });
  };

  const handleConvert = () => {
    const amt = parseFloat(convertAmount);
    if (isNaN(amt) || amt <= 0) {
      toast({ title: 'Invalid amount', description: 'Enter a valid amount', variant: 'destructive' });
      return;
    }
    const fromSymbol = convertFrom || symbol!;
    const toSymbol   = convertTo;
    if (!toSymbol || toSymbol === fromSymbol) {
      toast({ title: 'Select target coin', description: 'Choose a different coin to convert to', variant: 'destructive' });
      return;
    }

    // Convert = sell fromSymbol, then buy toSymbol proportionally
    sellMutation.mutate({ data: { symbol: fromSymbol, amount: amt } }, {
      onSuccess: (sellResult) => {
        // Determine how much of toSymbol we can buy with proceeds (minus fee already deducted)
        const toPrice = allCoins?.find(c => c.symbol === toSymbol)?.price ?? 1;
        const buyable = parseFloat((sellResult.total / toPrice / 1.001).toFixed(8));
        buyMutation.mutate({ data: { symbol: toSymbol, amount: buyable } }, {
          onSuccess: (buyResult) => {
            toast({
              title: 'Conversion Complete',
              description: `Converted ${amt} ${fromSymbol} → ${buyResult.amount} ${toSymbol}`,
            });
            setConvertAmount('');
            invalidateAll();
          },
          onError: (err: any) => {
            toast({ title: 'Buy leg failed', description: err.error || 'Conversion partially failed', variant: 'destructive' });
            invalidateAll();
          },
        });
      },
      onError: (err: any) => {
        toast({ title: 'Conversion Failed', description: err.error || 'Could not sell source coin', variant: 'destructive' });
      },
    });
  };

  // ── Loading / error states ──────────────────────────────────────────────────
  if (loadingCoin) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-24 mb-6" />
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-[400px]" />
          <Skeleton className="h-[400px]" />
        </div>
      </div>
    );
  }

  if (coinError || !coin) {
    return (
      <div className="space-y-4">
        <Link href="/market" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Market
        </Link>
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg font-medium">Coin not found</p>
          <p className="text-sm mt-1">The symbol <span className="font-mono text-primary">{symbol}</span> could not be loaded.</p>
        </div>
      </div>
    );
  }

  const estimatedValue = parseFloat(tradeAmount || '0') * coin.price;
  const otherCoins = allCoins?.filter(c => c.symbol !== (convertFrom || symbol)) ?? [];

  return (
    <div className="space-y-6">
      <Link href="/market" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Market
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
        <div className="flex items-center gap-4">
          <img src={coin.logoUrl} alt={coin.name} className="w-12 h-12 rounded-full bg-card border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              {coin.name} <span className="text-lg text-muted-foreground font-normal">{coin.symbol}</span>
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-2xl font-mono font-bold">${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
              <span className={`flex items-center font-mono font-medium px-2 py-0.5 rounded-full text-xs ${isPositive ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                {isPositive ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                {Math.abs(coin.change24h).toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:flex gap-4 md:gap-8 text-sm">
          <div>
            <div className="text-muted-foreground mb-1">Market Cap</div>
            <div className="font-mono font-medium">${(coin.marketCap / 1_000_000_000).toFixed(2)}B</div>
          </div>
          <div>
            <div className="text-muted-foreground mb-1">24h Volume</div>
            <div className="font-mono font-medium">${(coin.volume24h / 1_000_000).toFixed(2)}M</div>
          </div>
          {coin.high24h && (
            <div>
              <div className="text-muted-foreground mb-1">24h High</div>
              <div className="font-mono font-medium text-green-500">${coin.high24h.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
            </div>
          )}
          {coin.low24h && (
            <div>
              <div className="text-muted-foreground mb-1">24h Low</div>
              <div className="font-mono font-medium text-red-500">${coin.low24h.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b">
            <CardTitle className="text-base font-medium">Price History</CardTitle>
            <Tabs value={period} onValueChange={setPeriod} className="w-[200px]">
              <TabsList className="grid w-full grid-cols-4 h-8">
                <TabsTrigger value="1h"  className="text-xs">1H</TabsTrigger>
                <TabsTrigger value="24h" className="text-xs">1D</TabsTrigger>
                <TabsTrigger value="7d"  className="text-xs">1W</TabsTrigger>
                <TabsTrigger value="30d" className="text-xs">1M</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingHistory ? (
              <div className="h-[350px] flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : chartData.length > 0 ? (
              <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                    <XAxis
                      dataKey={period === '1h' || period === '24h' ? 'time' : 'date'}
                      stroke="rgba(255,255,255,0.3)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      stroke="rgba(255,255,255,0.3)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `$${val >= 1 ? val.toLocaleString(undefined, { maximumFractionDigits: 0 }) : val.toFixed(4)}`}
                      width={85}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9' }}
                      itemStyle={{ color: chartColor, fontFamily: 'monospace' }}
                      labelStyle={{ color: 'rgba(255,255,255,0.5)', marginBottom: '4px' }}
                      formatter={(value: number) => [`$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`, 'Price']}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke={chartColor}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: chartColor }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[350px] flex items-center justify-center text-muted-foreground">No history data available</div>
            )}
          </CardContent>
        </Card>

        {/* Trade / Convert Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-0 flex flex-row items-center justify-between">
              <CardTitle>Trade {coin.symbol}</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFutures(true)}
                className="flex items-center gap-1.5 text-xs border-violet-500/40 text-violet-400 hover:bg-violet-500/10 hover:text-violet-300 hover:border-violet-400"
              >
                <Zap className="w-3.5 h-3.5" />
                Futures
              </Button>
            </CardHeader>
            <CardContent className="pt-4">
              <Tabs defaultValue="buy" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="buy"     className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Buy</TabsTrigger>
                  <TabsTrigger value="sell"    className="text-xs data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground">Sell</TabsTrigger>
                  <TabsTrigger value="convert" className="text-xs data-[state=active]:bg-amber-500 data-[state=active]:text-white">Convert</TabsTrigger>
                </TabsList>

                {/* BUY */}
                <TabsContent value="buy" className="space-y-4 focus-visible:outline-none">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Amount ({coin.symbol})</span>
                      <span className="font-mono text-muted-foreground text-xs">Cash: ${portfolio?.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}</span>
                    </div>
                    <div className="relative">
                      <Input type="number" placeholder="0.00" value={tradeAmount} onChange={(e) => setTradeAmount(e.target.value)} className="pr-16 font-mono text-lg h-12" />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">{coin.symbol}</div>
                    </div>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Est. Value</span><span className="font-mono">${estimatedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Fee (0.1%)</span><span className="font-mono">${(estimatedValue * 0.001).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="border-t pt-2 mt-2 flex justify-between font-medium"><span>Total Cost</span><span className="font-mono">${(estimatedValue * 1.001).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                  </div>
                  <Button className="w-full h-12 text-base font-bold" onClick={() => handleTrade('buy')} disabled={buyMutation.isPending || !tradeAmount || parseFloat(tradeAmount) <= 0}>
                    {buyMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Execute Buy'}
                  </Button>
                </TabsContent>

                {/* SELL */}
                <TabsContent value="sell" className="space-y-4 focus-visible:outline-none">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Amount ({coin.symbol})</span>
                      <span className="font-mono text-muted-foreground text-xs">Avail: {maxSell}</span>
                    </div>
                    <div className="relative">
                      <Input type="number" placeholder="0.00" value={tradeAmount} onChange={(e) => setTradeAmount(e.target.value)} className="pr-24 font-mono text-lg h-12" />
                      <Button variant="ghost" size="sm" className="absolute right-10 top-1/2 -translate-y-1/2 h-7 text-xs text-primary px-1" onClick={() => setTradeAmount(maxSell.toString())}>MAX</Button>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">{coin.symbol}</div>
                    </div>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Est. Value</span><span className="font-mono">${estimatedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Fee (0.1%)</span><span className="font-mono">${(estimatedValue * 0.001).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="border-t pt-2 mt-2 flex justify-between font-medium"><span>Total Return</span><span className="font-mono text-green-500">${(estimatedValue * 0.999).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                  </div>
                  <Button variant="destructive" className="w-full h-12 text-base font-bold" onClick={() => handleTrade('sell')} disabled={sellMutation.isPending || !tradeAmount || parseFloat(tradeAmount) <= 0 || parseFloat(tradeAmount) > maxSell}>
                    {sellMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Execute Sell'}
                  </Button>
                </TabsContent>

                {/* CONVERT */}
                <TabsContent value="convert" className="space-y-4 focus-visible:outline-none">
                  <div className="space-y-2">
                    <label className="text-sm text-muted-foreground">From</label>
                    <div className="relative">
                      <select
                        value={convertFrom || symbol}
                        onChange={(e) => setConvertFrom(e.target.value)}
                        className="w-full bg-card border border-border rounded-md h-11 px-3 pr-8 font-mono text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {allCoins?.map(c => (
                          <option key={c.symbol} value={c.symbol}>{c.symbol} — {c.name}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-muted-foreground">Amount</label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={convertAmount}
                        onChange={(e) => setConvertAmount(e.target.value)}
                        className="pr-20 font-mono text-lg h-12"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium text-sm">{convertFrom || symbol}</div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Avail: {portfolio?.holdings.find(h => h.symbol === (convertFrom || symbol))?.amount ?? 0} {convertFrom || symbol}
                    </p>
                  </div>

                  <div className="flex items-center justify-center">
                    <div className="border border-border rounded-full p-2 text-muted-foreground">
                      <ArrowLeftRight className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-muted-foreground">To</label>
                    <div className="relative">
                      <select
                        value={convertTo}
                        onChange={(e) => setConvertTo(e.target.value)}
                        className="w-full bg-card border border-border rounded-md h-11 px-3 pr-8 font-mono text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">— Select coin —</option>
                        {otherCoins.map(c => (
                          <option key={c.symbol} value={c.symbol}>{c.symbol} — {c.name}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    </div>
                  </div>

                  {convertTo && convertAmount && (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-sm">
                      <div className="flex justify-between text-muted-foreground"><span>You receive approx.</span></div>
                      <div className="font-mono font-bold text-amber-400 mt-1">
                        ≈ {(() => {
                          const fromPrice = allCoins?.find(c => c.symbol === (convertFrom || symbol))?.price ?? coin.price;
                          const toPrice   = allCoins?.find(c => c.symbol === convertTo)?.price ?? 1;
                          const proceeds  = parseFloat(convertAmount || '0') * fromPrice * 0.999;
                          return (proceeds / toPrice / 1.001).toFixed(8);
                        })()} {convertTo}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">0.1% fee applies to each leg</p>
                    </div>
                  )}

                  <Button
                    className="w-full h-12 text-base font-bold bg-amber-500 hover:bg-amber-600 text-white"
                    onClick={handleConvert}
                    disabled={buyMutation.isPending || sellMutation.isPending || !convertAmount || parseFloat(convertAmount) <= 0}
                  >
                    {(buyMutation.isPending || sellMutation.isPending) ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Convert'}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Position card */}
          {holding && holding.amount > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center text-primary">
                  <Info className="w-4 h-4 mr-2" /> Your Position
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Holdings</span><span className="font-mono font-medium">{holding.amount} {coin.symbol}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Avg. Buy Price</span><span className="font-mono font-medium">${holding.avgBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Current Value</span><span className="font-mono font-medium">${holding.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between border-t border-primary/10 pt-2">
                  <span className="text-muted-foreground">Unrealized P&L</span>
                  <span className={`font-mono font-medium flex items-center ${holding.profitLoss >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {holding.profitLoss >= 0 ? '+' : '-'}${Math.abs(holding.profitLoss).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="text-xs ml-1 opacity-80">({holding.profitLossPct >= 0 ? '+' : ''}{holding.profitLossPct.toFixed(2)}%)</span>
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Futures Modal */}
      {showFutures && coin && (
        <FuturesModal
          symbol={coin.symbol}
          price={coin.price}
          onClose={() => setShowFutures(false)}
        />
      )}
    </div>
  );
}
