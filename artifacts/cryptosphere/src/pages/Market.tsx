import { useState } from 'react';
import { useGetCoins } from '@workspace/api-client-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Link } from 'wouter';
import { Search, ArrowUpRight, ArrowDownRight, SearchX } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function Market() {
  const { data: coins, isLoading } = useGetCoins({ query: { refetchInterval: 3000 } });
  const [search, setSearch] = useState('');

  const filteredCoins = coins?.filter(coin => 
    coin.symbol.toLowerCase().includes(search.toLowerCase()) || 
    coin.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Market</h1>
          <p className="text-muted-foreground mt-1">Live cryptocurrency prices and market metrics.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search symbol or name..." 
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[250px]">Asset</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">24h Change</TableHead>
                <TableHead className="text-right hidden md:table-cell">24h Volume</TableHead>
                <TableHead className="text-right hidden md:table-cell">Market Cap</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(10).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-8 w-[150px]" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[80px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[60px] ml-auto" /></TableCell>
                    <TableCell className="text-right hidden md:table-cell"><Skeleton className="h-6 w-[100px] ml-auto" /></TableCell>
                    <TableCell className="text-right hidden md:table-cell"><Skeleton className="h-6 w-[120px] ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : filteredCoins?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <SearchX className="h-8 w-8 mb-2 opacity-20" />
                      <p>No coins found matching "{search}"</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredCoins?.map((coin) => (
                  <TableRow key={coin.symbol} className="hover:bg-muted/30 cursor-pointer transition-colors group">
                    <TableCell>
                      <Link href={`/market/${coin.symbol}`} className="flex items-center gap-3 w-full outline-none">
                        <img src={coin.logoUrl} alt={coin.name} className="w-8 h-8 rounded-full bg-muted" />
                        <div>
                          <div className="font-semibold">{coin.symbol}</div>
                          <div className="text-xs text-muted-foreground">{coin.name}</div>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      <Link href={`/market/${coin.symbol}`} className="block w-full outline-none">
                        ${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <Link href={`/market/${coin.symbol}`} className={`flex items-center justify-end w-full outline-none ${coin.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {coin.change24h >= 0 ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                        {Math.abs(coin.change24h).toFixed(2)}%
                      </Link>
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground text-sm hidden md:table-cell">
                      <Link href={`/market/${coin.symbol}`} className="block w-full outline-none">
                        ${(coin.volume24h / 1000000).toFixed(2)}M
                      </Link>
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground text-sm hidden md:table-cell">
                      <Link href={`/market/${coin.symbol}`} className="block w-full outline-none">
                        ${(coin.marketCap / 1000000000).toFixed(2)}B
                      </Link>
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
