import { useGetTransactions } from '@workspace/api-client-react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { History, ArrowRightLeft, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function Transactions() {
  const { data: transactions, isLoading } = useGetTransactions();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Transaction History</h1>
        <p className="text-muted-foreground mt-1">A complete record of your trading activity.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-right">Date & Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(8).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-8 w-[80px]" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-[100px]" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[80px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[80px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[100px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-6 w-[120px] ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : transactions?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-48 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <History className="h-10 w-10 mb-3 opacity-20" />
                      <p>No transaction history found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                transactions?.map((tx) => (
                  <TableRow key={tx.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <Badge variant={tx.type === 'buy' ? 'default' : 'destructive'} className="font-mono tracking-wider w-16 justify-center uppercase">
                        {tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${tx.type === 'buy' ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>
                          {tx.type === 'buy' ? <ArrowDownToLine className="w-3 h-3" /> : <ArrowUpFromLine className="w-3 h-3" />}
                        </div>
                        <div>
                          <span className="font-bold mr-2">{tx.symbol}</span>
                          <span className="text-xs text-muted-foreground hidden sm:inline">{tx.coinName}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      ${tx.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {tx.type === 'buy' ? '+' : '-'}{tx.amount}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      <span className={tx.type === 'buy' ? 'text-destructive' : 'text-success'}>
                        {tx.type === 'buy' ? '-' : '+'}${tx.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      <div>{new Date(tx.createdAt).toLocaleDateString()}</div>
                      <div className="text-xs mt-0.5">{new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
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
