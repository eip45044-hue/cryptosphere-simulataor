import { useState } from 'react';
import { LayoutDashboard, TrendingUp, PieChart, History, Users, Trophy, Settings, LogOut, Hexagon, ArrowDownToLine, ArrowRightLeft, Landmark } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useLogout, useGetMe } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { getGetMeQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Ticker } from './Ticker';
import { FinanceModal } from '@/components/FinanceModal';

type ModalTab = 'deposit' | 'transfer' | 'borrow';

const NAV_ITEMS = [
  { href: '/dashboard',     label: 'Dashboard',    icon: LayoutDashboard },
  { href: '/market',        label: 'Market',        icon: TrendingUp },
  { href: '/portfolio',     label: 'Portfolio',     icon: PieChart },
  { href: '/transactions',  label: 'Transactions',  icon: History },
  { href: '/referral',      label: 'Referral',      icon: Users },
  { href: '/leaderboard',   label: 'Leaderboard',   icon: Trophy },
  { href: '/settings',      label: 'Settings',      icon: Settings },
];

const FINANCE_BTNS: { tab: ModalTab; label: string; icon: typeof ArrowDownToLine; cls: string }[] = [
  { tab: 'deposit',  label: 'Deposit',  icon: ArrowDownToLine, cls: 'text-green-400  hover:bg-green-400/10  hover:text-green-300'  },
  { tab: 'transfer', label: 'Transfer', icon: ArrowRightLeft,  cls: 'text-blue-400   hover:bg-blue-400/10   hover:text-blue-300'   },
  { tab: 'borrow',   label: 'Borrow',   icon: Landmark,        cls: 'text-purple-400 hover:bg-purple-400/10 hover:text-purple-300' },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: user } = useGetMe();
  const logoutMutation = useLogout();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab,  setModalTab]  = useState<ModalTab>('deposit');

  const openModal = (tab: ModalTab) => { setModalTab(tab); setModalOpen(true); };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation('/');
      },
    });
  };

  return (
    <div className="min-h-[100dvh] w-full flex bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card/50 backdrop-blur-sm z-20">
        <div className="h-16 flex items-center px-6 border-b">
          <Link href="/dashboard" className="flex items-center gap-2 text-primary hover:opacity-90 transition-opacity">
            <Hexagon className="h-6 w-6 fill-primary/20" />
            <span className="font-bold text-lg tracking-tight text-white">Cryptosphere</span>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href || (location.startsWith(item.href) && item.href !== '/dashboard');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200 ${
                  isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Wallet quick actions */}
        <div className="px-4 pb-2 border-t pt-4">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">Wallet</p>
          <div className="space-y-1">
            {FINANCE_BTNS.map(({ tab, label, icon: Icon, cls }) => (
              <button
                key={tab}
                onClick={() => openModal(tab)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200 text-sm font-medium ${cls}`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t">
          <div className="flex items-center justify-between px-3 py-2 bg-muted/50 rounded-lg mb-4">
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground font-medium">Balance</span>
              <span className="font-mono text-sm font-bold">${user?.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <Ticker />

        {/* Mobile Header */}
        <header className="md:hidden h-14 border-b bg-card/50 backdrop-blur-sm flex items-center justify-between px-4 z-20">
          <Link href="/dashboard" className="flex items-center gap-2 text-primary">
            <Hexagon className="h-5 w-5 fill-primary/20" />
            <span className="font-bold">Cryptosphere</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="font-mono text-sm font-bold">
              ${user?.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            {/* Mobile wallet trigger */}
            <button
              onClick={() => openModal('deposit')}
              className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
              title="Wallet actions"
            >
              <ArrowDownToLine className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden relative">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-background to-background pointer-events-none" />
          <div className="container max-w-7xl mx-auto p-4 md:p-8 relative z-10">
            {children}
          </div>
        </div>

        {/* Mobile Nav */}
        <nav className="md:hidden h-16 border-t bg-card flex items-center justify-around px-2 z-20 shrink-0 pb-safe">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const isActive = location === item.href || (location.startsWith(item.href) && item.href !== '/dashboard');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </main>

      {/* Finance Modal */}
      <FinanceModal open={modalOpen} defaultTab={modalTab} onClose={() => setModalOpen(false)} />
    </div>
  );
}
