import { useState, useMemo } from 'react';
import { useParams, Link } from 'wouter';
import { 
  useGetCoin, 
  useGetCoinHistory, 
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
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Loader2, Info } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

export default function CoinDetail() {
  const { symbol } = useParams();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [period, setPeriod] = useState('24h');
  const [tradeAmount, setTradeAmount] = useState('');
  
  const { data: coin, isLoading: loadingCoin } = useGetCoin(symbol || '', { query: { refetchInterval: 3000 } });
  const { data: history, isLoading: loadingHistory } = useGetCoinHistory(symbol || '', period);
  const { data: portfolio } = useGetPortfolio();
  
  const buyMutation = useBuyCoin();
  const sellMutation = useSellCoin();

  const holding = portfolio?.holdings.find(h => h.symbol === symbol);
  const maxSell = holding?.amount || 0;
  
  const isPositive = (coin?.change24h ?? 0) >= 0;
  const chartColor = isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))';

  const chartData = useMemo(() => {
    if (!history) return [];
    return history.map(p => ({
      time: new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date(p.timestamp).toLocaleDateString(),
      price: p.price
    }));
  }, [history]);

  const handleTrade = (type: 'buy' | 'sell') => {
    const amountNum = parseFloat(tradeAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({ title: 'Invalid amount', description: 'Please enter a valid amount greater than 0', variant: 'destructive' });
      return;
    }

    const mutation = type === 'buy' ? buyMutation : sellMutation;
    
    mutation.mutate({ data: { symbol: symbol!, amount: amountNum } }, {
      onSuccess: (result) => {
        toast({
          title: `Trade Executed`,
          description: `Successfully ${type === 'buy' ? 'bought' : 'sold'} ${result.amount} ${result.symbol} for $${result.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        });
        setTradeAmount('');
        // Invalidate queries to update balance and portfolio instantly
        queryClient.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPortfolioSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: 'Trade Failed', description: err.error || 'An error occurred', variant: 'destructive' });
      }
    });
  };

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

  if (!coin) {
    return <div className="text-center py-20 text-muted-foreground">Coin not found.</div>;
  }

  const estimatedValue = parseFloat(tradeAmount || '0') * coin.price;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Link href="/market" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Market
      </Link>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
        <div className="flex items-center gap-4">
          <img src={coin.logoUrl} alt={coin.name} className="w-12 h-12 rounded-full bg-card border" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              {coin.name} <span className="text-lg text-muted-foreground font-normal">{coin.symbol}</span>
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-2xl font-mono font-bold">${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
              <span className={`flex items-center font-mono font-medium px-2 py-0.5 rounded-full text-xs ${isPositive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                {isPositive ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                {Math.abs(coin.change24h).toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:flex gap-4 md:gap-8 text-sm">
          <div>
            <div className="text-muted-foreground mb-1">Market Cap</div>
            <div className="font-mono font-medium">${(coin.marketCap / 1000000000).toFixed(2)}B</div>
          </div>
          <div>
            <div className="text-muted-foreground mb-1">24h Volume</div>
            <div className="font-mono font-medium">${(coin.volume24h / 1000000).toFixed(2)}M</div>
          </div>
          {coin.high24h && (
            <div>
              <div className="text-muted-foreground mb-1">24h High</div>
              <div className="font-mono font-medium">${coin.high24h.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
            </div>
          )}
          {coin.low24h && (
            <div>
              <div className="text-muted-foreground mb-1">24h Low</div>
              <div className="font-mono font-medium">${coin.low24h.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b">
            <CardTitle className="text-base font-medium">Price History</CardTitle>
            <Tabs value={period} onValueChange={setPeriod} className="w-[200px]">
              <TabsList className="grid w-full grid-cols-4 h-8">
                <TabsTrigger value="1h" className="text-xs">1H</TabsTrigger>
                <TabsTrigger value="24h" className="text-xs">1D</TabsTrigger>
                <TabsTrigger value="7d" className="text-xs">1W</TabsTrigger>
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
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis 
                      dataKey={period === '1h' || period === '24h' ? 'time' : 'date'} 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={30}
                    />
                    <YAxis 
                      domain={['auto', 'auto']}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `$${val.toLocaleString()}`}
                      width={80}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--foreground))', fontFamily: 'var(--font-mono)' }}
                      labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '4px' }}
                      formatter={(value: number) => [`$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`, 'Price']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="price" 
                      stroke={chartColor} 
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: chartColor }}
                      isAnimationActive={true}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[350px] flex items-center justify-center text-muted-foreground">
                No history data available
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Trade {coin.symbol}</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="buy" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="buy" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Buy</TabsTrigger>
                  <TabsTrigger value="sell" className="data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground">Sell</TabsTrigger>
                </TabsList>
                
                <TabsContent value="buy" className="space-y-4 focus-visible:outline-none">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Amount ({coin.symbol})</span>
                      <span className="font-mono text-muted-foreground">Avail: ${portfolio?.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}</span>
                    </div>
                    <div className="relative">
                      <Input 
                        type="number" 
                        placeholder="0.00" 
                        value={tradeAmount}
                        onChange={(e) => setTradeAmount(e.target.value)}
                        className="pr-16 font-mono text-lg h-12"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                        {coin.symbol}
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Est. Value</span>
                      <span className="font-mono">${estimatedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Fee (0.1%)</span>
                      <span className="font-mono">${(estimatedValue * 0.001).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="border-t pt-2 mt-2 flex justify-between font-medium">
                      <span>Total Cost</span>
                      <span className="font-mono">${(estimatedValue * 1.001).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>

                  <Button 
                    className="w-full h-12 text-lg font-bold" 
                    onClick={() => handleTrade('buy')}
                    disabled={buyMutation.isPending || !tradeAmount || parseFloat(tradeAmount) <= 0}
                  >
                    {buyMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Execute Buy'}
                  </Button>
                </TabsContent>
                
                <TabsContent value="sell" className="space-y-4 focus-visible:outline-none">
                   <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Amount ({coin.symbol})</span>
                      <span className="font-mono text-muted-foreground">Avail: {maxSell}</span>
                    </div>
                    <div className="relative">
                      <Input 
                        type="number" 
                        placeholder="0.00" 
                        value={tradeAmount}
                        onChange={(e) => setTradeAmount(e.target.value)}
                        className="pr-16 font-mono text-lg h-12"
                      />
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="absolute right-12 top-1/2 -translate-y-1/2 h-8 text-xs text-primary"
                        onClick={() => setTradeAmount(maxSell.toString())}
                      >
                        MAX
                      </Button>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                        {coin.symbol}
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Est. Value</span>
                      <span className="font-mono">${estimatedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Fee (0.1%)</span>
                      <span className="font-mono">${(estimatedValue * 0.001).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="border-t pt-2 mt-2 flex justify-between font-medium">
                      <span>Total Return</span>
                      <span className="font-mono text-success">${(estimatedValue * 0.999).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>

                  <Button 
                    variant="destructive"
                    className="w-full h-12 text-lg font-bold" 
                    onClick={() => handleTrade('sell')}
                    disabled={sellMutation.isPending || !tradeAmount || parseFloat(tradeAmount) <= 0 || parseFloat(tradeAmount) > maxSell}
                  >
                    {sellMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Execute Sell'}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {holding && holding.amount > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center text-primary">
                  <Info className="w-4 h-4 mr-2" />
                  Your Position
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Holdings</span>
                  <span className="font-mono font-medium">{holding.amount} {coin.symbol}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Avg. Buy Price</span>
                  <span className="font-mono font-medium">${holding.avgBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Current Value</span>
                  <span className="font-mono font-medium">${holding.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-t border-primary/10 pt-2">
                  <span className="text-muted-foreground">Unrealized P&L</span>
                  <span className={`font-mono font-medium flex items-center ${holding.profitLoss >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {holding.profitLoss >= 0 ? '+' : '-'}${Math.abs(holding.profitLoss).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="text-xs ml-1 opacity-80">({holding.profitLossPct >= 0 ? '+' : ''}{holding.profitLossPct.toFixed(2)}%)</span>
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
