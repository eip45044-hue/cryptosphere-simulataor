import { useGetPortfolio } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'wouter';
import { ArrowUpRight, ArrowDownRight, PieChart, Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Portfolio() {
  const { data: portfolio, isLoading } = useGetPortfolio();

  const totalValue = portfolio?.totalValue ?? 0;
  const holdingsValue = portfolio?.holdings.reduce((sum, h) => sum + h.totalValue, 0) ?? 0;
  
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Portfolio</h1>
        <p className="text-muted-foreground mt-1">Manage your holdings and track performance.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-2">Total Balance</div>
            {isLoading ? <Skeleton className="h-10 w-40" /> : (
              <div className="text-4xl font-bold font-mono text-white">
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card className="bg-card">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center">
              <PieChart className="w-4 h-4 mr-2" /> Asset Allocation
            </div>
            {isLoading ? <Skeleton className="h-10 w-full" /> : (
              <div className="space-y-2 mt-4">
                <div className="h-2 rounded-full flex overflow-hidden">
                  <div 
                    className="bg-primary h-full" 
                    style={{ width: `${totalValue > 0 ? (portfolio!.balance / totalValue) * 100 : 100}%` }}
                    title="Cash"
                  />
                  <div 
                    className="bg-chart-2 h-full" 
                    style={{ width: `${totalValue > 0 ? (holdingsValue / totalValue) * 100 : 0}%` }}
                    title="Crypto"
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground font-mono">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    Cash: {totalValue > 0 ? ((portfolio!.balance / totalValue) * 100).toFixed(1) : 100}%
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-chart-2" />
                    Crypto: {totalValue > 0 ? ((holdingsValue / totalValue) * 100).toFixed(1) : 0}%
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Holdings</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Asset</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Price / Avg Buy</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right">Unrealized P&L</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(3).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-10 w-[150px]" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[80px] ml-auto" /></TableCell>
                    <TableCell className="text-right hidden sm:table-cell"><Skeleton className="h-10 w-[100px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[100px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-10 w-[120px] ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : portfolio?.holdings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <Coins className="h-10 w-10 mb-3 opacity-20" />
                      <p className="mb-4">You don't have any cryptocurrency holdings yet.</p>
                      <Button asChild variant="outline">
                        <Link href="/market">Go to Market</Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                portfolio?.holdings.map((holding) => (
                  <TableRow key={holding.symbol} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <Link href={`/market/${holding.symbol}`} className="flex items-center gap-3 group outline-none">
                        <img src={holding.logoUrl} alt={holding.name} className="w-8 h-8 rounded-full bg-muted" />
                        <div>
                          <div className="font-semibold group-hover:text-primary transition-colors">{holding.symbol}</div>
                          <div className="text-xs text-muted-foreground">{holding.name}</div>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {holding.amount} <span className="text-muted-foreground text-xs">{holding.symbol}</span>
                    </TableCell>
                    <TableCell className="text-right hidden sm:table-cell">
                      <div className="font-mono text-sm">${holding.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
                      <div className="font-mono text-xs text-muted-foreground mt-0.5">${holding.avgBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      ${holding.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <div className={`font-medium ${holding.profitLoss >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {holding.profitLoss >= 0 ? '+' : '-'}${Math.abs(holding.profitLoss).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className={`text-xs mt-0.5 flex items-center justify-end ${holding.profitLossPct >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {holding.profitLossPct >= 0 ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                        {Math.abs(holding.profitLossPct).toFixed(2)}%
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
