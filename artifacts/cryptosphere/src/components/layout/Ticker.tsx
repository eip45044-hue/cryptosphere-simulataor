import { useGetCoins } from '@workspace/api-client-react';
import { useMemo } from 'react';
import { MoveUp, MoveDown } from 'lucide-react';

export function Ticker() {
  const { data: coins } = useGetCoins({ query: { refetchInterval: 3000 } });

  const tickerContent = useMemo(() => {
    if (!coins || coins.length === 0) return null;
    
    // Duplicate for seamless loop if needed
    const displayCoins = [...coins, ...coins, ...coins, ...coins];
    
    return displayCoins.map((coin, index) => (
      <div key={`${coin.symbol}-${index}`} className="flex items-center gap-3 shrink-0 px-6 border-r border-border/50">
        <span className="font-semibold text-muted-foreground">{coin.symbol}</span>
        <span className="font-mono">${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
        <span className={`flex items-center text-xs font-mono ${coin.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
          {coin.change24h >= 0 ? <MoveUp className="w-3 h-3 mr-1" /> : <MoveDown className="w-3 h-3 mr-1" />}
          {Math.abs(coin.change24h).toFixed(2)}%
        </span>
      </div>
    ));
  }, [coins]);

  if (!coins) return <div className="h-10 bg-card border-b flex items-center px-4"><div className="w-full h-4 bg-muted animate-pulse rounded" /></div>;

  return (
    <div className="h-10 bg-card border-b flex items-center overflow-hidden whitespace-nowrap group">
      <div className="flex animate-in fade-in duration-500" style={{ animation: 'ticker 60s linear infinite' }}>
        {tickerContent}
      </div>
      <style>{`
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .group:hover div {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}
