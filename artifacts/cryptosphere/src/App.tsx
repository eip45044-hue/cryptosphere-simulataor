import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

import { AppLayout } from '@/components/layout/AppLayout';
import AuthPage from '@/pages/Auth';
import Dashboard from '@/pages/Dashboard';
import Market from '@/pages/Market';
import CoinDetail from '@/pages/CoinDetail';
import Portfolio from '@/pages/Portfolio';
import Transactions from '@/pages/Transactions';
import Referral from '@/pages/Referral';
import Leaderboard from '@/pages/Leaderboard';
import Settings from '@/pages/Settings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function ProtectedRoutes() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/market" component={Market} />
        <Route path="/market/:symbol" component={CoinDetail} />
        <Route path="/portfolio" component={Portfolio} />
        <Route path="/transactions" component={Transactions} />
        <Route path="/referral" component={Referral} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={AuthPage} />
      {/* /register?ref=CODE — same Auth page, auto-switches to register tab */}
      <Route path="/register" component={AuthPage} />
      {/* Fallback to protected routes — use /* so multi-segment paths like /market/BTC match */}
      <Route path="/*" component={ProtectedRoutes} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
