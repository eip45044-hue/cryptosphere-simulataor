import { useGetLeaderboard, useGetMe } from '@workspace/api-client-react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Trophy, Medal, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function Leaderboard() {
  const { data: leaderboard, isLoading } = useGetLeaderboard();
  const { data: me } = useGetMe();

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="w-5 h-5 text-yellow-500 fill-yellow-500/20" />;
      case 2: return <Medal className="w-5 h-5 text-zinc-400 fill-zinc-400/20" />;
      case 3: return <Medal className="w-5 h-5 text-amber-600 fill-amber-600/20" />;
      default: return <span className="font-mono text-muted-foreground w-5 text-center">{rank}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div className="text-center py-6 mb-4">
        <div className="inline-flex items-center justify-center p-4 bg-yellow-500/10 rounded-full mb-4 text-yellow-500 ring-1 ring-yellow-500/30">
          <Trophy className="w-10 h-10" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-2">Global Leaderboard</h1>
        <p className="text-lg text-muted-foreground">
          Top traders ranked by total portfolio value.
        </p>
      </div>

      <Card className="border-primary/20 shadow-lg shadow-primary/5">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-16 text-center">Rank</TableHead>
                <TableHead>Trader</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-right">All-time ROI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(10).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-6 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-[150px]" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[120px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[80px] ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : leaderboard?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-48 text-center text-muted-foreground">
                    No data available for leaderboard.
                  </TableCell>
                </TableRow>
              ) : (
                leaderboard?.map((entry) => {
                  const isMe = me?.displayName === entry.displayName;
                  
                  return (
                    <TableRow 
                      key={entry.rank} 
                      className={`transition-colors ${isMe ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/30'}`}
                    >
                      <TableCell className="text-center py-4">
                        <div className="flex justify-center">
                          {getRankIcon(entry.rank)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs
                            ${entry.rank === 1 ? 'bg-yellow-500/20 text-yellow-500' : 
                              entry.rank === 2 ? 'bg-zinc-400/20 text-zinc-300' : 
                              entry.rank === 3 ? 'bg-amber-600/20 text-amber-500' : 
                              'bg-muted text-muted-foreground'}`}
                          >
                            {entry.displayName.charAt(0).toUpperCase()}
                          </div>
                          <span className={`font-semibold ${isMe ? 'text-primary' : ''}`}>
                            {entry.displayName}
                          </span>
                          {isMe && <Badge variant="outline" className="ml-2 bg-primary/10 text-primary border-primary/20 text-[10px] uppercase">You</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium text-[15px]">
                        ${entry.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        <div className={`flex items-center justify-end font-medium ${entry.profitLossPct >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {entry.profitLossPct >= 0 ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                          {Math.abs(entry.profitLossPct).toFixed(2)}%
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
