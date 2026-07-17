import { useGetPortfolioSummary, useGetCoins, useGetTransactions } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wallet, Activity, ArrowUpRight, ArrowDownRight, TrendingUp, History, ArrowRightLeft } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetPortfolioSummary();
  const { data: coins, isLoading: loadingCoins } = useGetCoins({ query: { refetchInterval: 3000 } });
  const { data: transactions, isLoading: loadingTx } = useGetTransactions();

  const isPositive = (summary?.change24hPct ?? 0) >= 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Your terminal overview and market snapshot.</p>
        </div>
        <Button asChild>
          <Link href="/market">
            Trade Now
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Value</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-[120px]" /> : (
              <>
                <div className="text-2xl font-bold font-mono">${summary?.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <div className={`text-xs font-mono mt-1 flex items-center ${isPositive ? 'text-success' : 'text-destructive'}`}>
                  {isPositive ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                  {Math.abs(summary?.change24hPct ?? 0).toFixed(2)}% (24h)
                </div>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Cash Balance</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-[100px]" /> : (
              <div className="text-2xl font-bold font-mono">${summary?.cashBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Invested</CardTitle>
            <PieChartIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-[100px]" /> : (
              <div className="text-2xl font-bold font-mono">${summary?.investedValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total P&L</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-[120px]" /> : (
              <>
                <div className={`text-2xl font-bold font-mono ${summary && summary.totalProfitLoss >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {summary && summary.totalProfitLoss >= 0 ? '+' : '-'}${Math.abs(summary?.totalProfitLoss ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className={`text-xs font-mono mt-1 ${summary && summary.totalProfitLossPct >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {summary && summary.totalProfitLossPct >= 0 ? '+' : ''}{(summary?.totalProfitLossPct ?? 0).toFixed(2)}% All time
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Market Movers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loadingCoins ? (
                Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
              ) : (
                coins?.slice(0, 5).map(coin => (
                  <Link key={coin.symbol} href={`/market/${coin.symbol}`}>
                    <div className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg cursor-pointer transition-colors border border-transparent hover:border-border">
                      <div className="flex items-center gap-3">
                        <img src={coin.logoUrl} alt={coin.name} className="w-8 h-8 rounded-full bg-muted" />
                        <div>
                          <p className="font-semibold text-sm">{coin.symbol}</p>
                          <p className="text-xs text-muted-foreground">{coin.name}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-medium">${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</p>
                        <p className={`text-xs font-mono flex items-center justify-end ${coin.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {coin.change24h >= 0 ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                          {Math.abs(coin.change24h).toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
            <div className="mt-4 pt-4 border-t">
              <Button variant="ghost" className="w-full" asChild>
                <Link href="/market">View Full Market</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loadingTx ? (
                Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
              ) : transactions?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                  <History className="h-8 w-8 mb-2 opacity-20" />
                  <p>No recent transactions</p>
                </div>
              ) : (
                transactions?.slice(0, 5).map(tx => (
                  <div key={tx.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === 'buy' ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>
                        <ArrowRightLeft className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-medium text-sm capitalize">{tx.type} {tx.symbol}</p>
                        <p className="text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm">{tx.type === 'buy' ? '+' : '-'}{tx.amount} {tx.symbol}</p>
                      <p className="font-mono text-xs text-muted-foreground">${tx.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 pt-4 border-t">
              <Button variant="ghost" className="w-full" asChild>
                <Link href="/transactions">View History</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PieChartIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  );
}
