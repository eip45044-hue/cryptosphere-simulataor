import { useState, useEffect } from 'react';
import {
  X, TrendingUp, RefreshCw, Trash2, Ban, CheckCircle,
  DollarSign, ArrowUpCircle, ArrowDownCircle, Wallet, Loader2, AlertTriangle, KeyRound, Eye, EyeOff,
  TrendingDown, Minus
} from 'lucide-react';
import { api, AdminUserDetail, TradeMode } from '@/lib/api';

interface Props {
  userId: number;
  onClose: () => void;
  onUpdate: () => void;
}

type BalanceMode = 'set' | 'add' | 'subtract';
type ConfirmAction = 'delete' | 'reset' | null;

export default function UserModal({ userId, onClose, onUpdate }: Props) {
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [error, setError] = useState('');

  // Balance form
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceMode, setBalanceMode] = useState<BalanceMode>('add');
  const [balanceCoin, setBalanceCoin] = useState('USD'); // 'USD' = cash balance, otherwise coin symbol
  const [balanceError, setBalanceError] = useState('');
  const [balanceSuccess, setBalanceSuccess] = useState('');

  // Password reset form
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  // Trade mode
  const [tradeModeLoading, setTradeModeLoading] = useState(false);
  const [tradeModeSuccess, setTradeModeSuccess] = useState('');

  // Confirm dialog
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  const loadUser = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get<AdminUserDetail>(`/admin/users/${userId}`);
      setUser(data);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load user');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUser(); }, [userId]);

  const handleBalanceUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(balanceAmount);
    if (isNaN(amount) || amount < 0) { setBalanceError('Enter a valid positive amount'); return; }
    setBalanceError('');
    setBalanceSuccess('');
    setActionLoading('balance');
    try {
      if (balanceCoin === 'USD') {
        await api.patch(`/admin/users/${userId}/balance`, { amount, mode: balanceMode });
        setBalanceSuccess('Cash balance updated successfully');
      } else {
        await api.patch(`/admin/users/${userId}/holding`, { symbol: balanceCoin, amount, mode: balanceMode });
        setBalanceSuccess(`${balanceCoin} holding updated successfully`);
      }
      setBalanceAmount('');
      await loadUser();
      onUpdate();
    } catch (err: any) {
      setBalanceError(err.message ?? 'Failed to update balance');
    } finally {
      setActionLoading('');
    }
  };

  const handleBanToggle = async () => {
    if (!user) return;
    setActionLoading('ban');
    try {
      await api.patch(`/admin/users/${userId}/ban`, { banned: !user.isBanned });
      await loadUser();
      onUpdate();
    } catch (err: any) {
      setError(err.message ?? 'Failed to update ban status');
    } finally {
      setActionLoading('');
    }
  };

  const handleResetPortfolio = async () => {
    setConfirmAction(null);
    setActionLoading('reset');
    try {
      await api.post(`/admin/users/${userId}/reset-portfolio`);
      await loadUser();
      onUpdate();
    } catch (err: any) {
      setError(err.message ?? 'Failed to reset portfolio');
    } finally {
      setActionLoading('');
    }
  };

  const handleDelete = async () => {
    setConfirmAction(null);
    setActionLoading('delete');
    try {
      await api.delete(`/admin/users/${userId}`);
      onUpdate();
      onClose();
    } catch (err: any) {
      setError(err.message ?? 'Failed to delete user');
      setActionLoading('');
    }
  };

  const handleTradeModeChange = async (mode: TradeMode) => {
    if (!user || mode === user.tradeMode) return;
    setTradeModeLoading(true);
    setTradeModeSuccess('');
    try {
      await api.patch(`/admin/users/${userId}/trade-mode`, { mode });
      setTradeModeSuccess(`Trade mode set to "${mode}"`);
      await loadUser();
      onUpdate();
    } catch (err: any) {
      setError(err.message ?? 'Failed to update trade mode');
    } finally {
      setTradeModeLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) { setPwError('Password must be at least 6 characters'); return; }
    setPwError('');
    setPwSuccess('');
    setActionLoading('password');
    try {
      await api.patch(`/admin/users/${userId}/password`, { password: newPassword });
      setPwSuccess('Password updated successfully');
      setNewPassword('');
    } catch (err: any) {
      setPwError(err.message ?? 'Failed to update password');
    } finally {
      setActionLoading('');
    }
  };

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">

          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card z-10">
            <div>
              {user && (
                <>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-foreground">{user.displayName}</h2>
                    {user.isBanned && (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-destructive/15 text-destructive border border-destructive/20">
                        Banned
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{user.email ?? user.phone ?? 'No contact'} · ID #{user.id}</p>
                </>
              )}
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-accent transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : error ? (
            <div className="p-6 text-destructive text-center">{error}</div>
          ) : user ? (
            <div className="p-5 space-y-6">

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-background border border-border rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Wallet className="w-3 h-3" /> Cash Balance</p>
                  <p className="font-mono font-bold text-foreground">{fmt(user.balance)}</p>
                </div>
                <div className="bg-background border border-border rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Portfolio</p>
                  <p className="font-mono font-bold text-foreground">{fmt(user.portfolioValue)}</p>
                </div>
                <div className="bg-background border border-border rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><DollarSign className="w-3 h-3" /> Total Value</p>
                  <p className="font-mono font-bold text-primary">{fmt(user.totalValue)}</p>
                </div>
              </div>

              {/* Info */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Referral Code: </span><span className="font-mono text-foreground">{user.referralCode}</span></div>
                <div><span className="text-muted-foreground">Trades: </span><span className="text-foreground font-medium">{user.tradeCount}</span></div>
                <div><span className="text-muted-foreground">Joined: </span><span className="text-foreground">{fmtDate(user.createdAt)}</span></div>
              </div>

              {/* Balance Adjust */}
              <div className="bg-background border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" /> Adjust Balance / Holdings
                </h3>
                <form onSubmit={handleBalanceUpdate} noValidate className="space-y-3">
                  {/* Coin selector */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Asset Type</label>
                    <select
                      value={balanceCoin}
                      onChange={(e) => setBalanceCoin(e.target.value)}
                      className="w-full bg-card border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors appearance-none"
                    >
                      <option value="USD">💵 USD Cash (Cash Balance)</option>
                      <option value="USDT">🟢 USDT — Tether</option>
                      <option value="BTC">🟠 BTC — Bitcoin</option>
                      <option value="ETH">🔵 ETH — Ethereum</option>
                      <option value="BNB">🟡 BNB — BNB</option>
                      <option value="XRP">⚫ XRP — XRP</option>
                      <option value="SOL">🟣 SOL — Solana</option>
                      <option value="ADA">🔵 ADA — Cardano</option>
                      <option value="AVAX">🔴 AVAX — Avalanche</option>
                      <option value="DOGE">🐕 DOGE — Dogecoin</option>
                      <option value="DOT">🔴 DOT — Polkadot</option>
                      <option value="LINK">🔵 LINK — Chainlink</option>
                      <option value="MATIC">🟣 MATIC — Polygon</option>
                      <option value="UNI">🦄 UNI — Uniswap</option>
                      <option value="LTC">⚫ LTC — Litecoin</option>
                      <option value="ATOM">⚛️ ATOM — Cosmos</option>
                      <option value="XLM">⭐ XLM — Stellar</option>
                    </select>
                  </div>

                  {/* Mode buttons */}
                  <div className="flex gap-2">
                    {(['add', 'subtract', 'set'] as BalanceMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBalanceMode(m)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                          balanceMode === m
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card text-muted-foreground border-border hover:border-primary/40'
                        }`}
                      >
                        {m === 'add' ? '+ Add' : m === 'subtract' ? '− Subtract' : '= Set'}
                      </button>
                    ))}
                  </div>

                  {/* Amount input */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">
                        {balanceCoin === 'USD' ? '$' : balanceCoin}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Amount..."
                        value={balanceAmount}
                        onChange={(e) => setBalanceAmount(e.target.value)}
                        className={`w-full bg-card border border-input rounded-lg py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors ${balanceCoin === 'USD' ? 'pl-7 pr-3' : 'pl-16 pr-3'}`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={actionLoading === 'balance'}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-1.5"
                    >
                      {actionLoading === 'balance' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      Apply
                    </button>
                  </div>

                  {balanceCoin !== 'USD' && (
                    <p className="text-xs text-muted-foreground">
                      This adjusts the user's <span className="font-mono text-foreground">{balanceCoin}</span> coin holdings directly.
                    </p>
                  )}
                  {balanceError && <p className="text-destructive text-xs">{balanceError}</p>}
                  {balanceSuccess && <p className="text-green-400 text-xs">{balanceSuccess}</p>}
                </form>
              </div>

              {/* Password Reset */}
              <div className="bg-background border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-primary" /> Reset Password
                </h3>
                <form onSubmit={handlePasswordReset} noValidate className="space-y-3">
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="New password (min 6 chars)..."
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-card border border-input rounded-lg px-3 pr-10 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={actionLoading === 'password' || newPassword.length === 0}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {actionLoading === 'password' ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                    Set New Password
                  </button>
                  {pwError && <p className="text-destructive text-xs">{pwError}</p>}
                  {pwSuccess && <p className="text-success text-xs">{pwSuccess}</p>}
                </form>
              </div>

              {/* Holdings */}
              {user.holdings.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">Holdings</h3>
                  <div className="border border-border rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-background">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Coin</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-muted-foreground">Amount</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-muted-foreground">Value</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-muted-foreground">P&L</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {user.holdings.map((h) => {
                          const pl = (h.currentPrice - h.avgBuyPrice) * h.amount;
                          return (
                            <tr key={h.symbol} className="hover:bg-background/50">
                              <td className="px-3 py-2 font-mono font-medium text-foreground">{h.symbol}</td>
                              <td className="px-3 py-2 text-right font-mono text-muted-foreground">{h.amount.toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                              <td className="px-3 py-2 text-right font-mono text-foreground">{fmt(h.value)}</td>
                              <td className={`px-3 py-2 text-right font-mono text-xs font-medium ${pl >= 0 ? 'text-success' : 'text-destructive'}`}>
                                {pl >= 0 ? '+' : ''}{fmt(pl)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Recent Transactions */}
              {user.recentTransactions.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">Recent Transactions</h3>
                  <div className="border border-border rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-background">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Coin</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Type</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-muted-foreground">Total</th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-muted-foreground">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {user.recentTransactions.map((t) => (
                          <tr key={t.id} className="hover:bg-background/50">
                            <td className="px-3 py-2 font-mono font-medium text-foreground">{t.symbol}</td>
                            <td className="px-3 py-2">
                              <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${
                                t.type === 'buy'
                                  ? 'bg-success/10 text-success border-success/20'
                                  : 'bg-destructive/10 text-destructive border-destructive/20'
                              }`}>
                                {t.type === 'buy' ? <ArrowUpCircle className="w-3 h-3" /> : <ArrowDownCircle className="w-3 h-3" />}
                                {t.type.toUpperCase()}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-foreground text-xs">{fmt(t.total)}</td>
                            <td className="px-3 py-2 text-right text-muted-foreground text-xs">{fmtDate(t.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Danger Zone */}
              <div className="border border-destructive/20 rounded-xl p-4 bg-destructive/5">
                <h3 className="text-sm font-semibold text-destructive mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> Danger Zone
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleBanToggle}
                    disabled={actionLoading === 'ban'}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 border ${
                      user.isBanned
                        ? 'bg-success/10 text-success border-success/20 hover:bg-success/20'
                        : 'bg-warning/10 text-warning border-warning/20 hover:bg-warning/20'
                    }`}
                  >
                    {actionLoading === 'ban' ? <Loader2 className="w-4 h-4 animate-spin" /> : user.isBanned ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                    {user.isBanned ? 'Unban User' : 'Ban User'}
                  </button>

                  <button
                    onClick={() => setConfirmAction('reset')}
                    disabled={!!actionLoading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-muted/50 text-muted-foreground border border-border hover:border-warning/40 hover:text-warning transition-colors disabled:opacity-60"
                  >
                    {actionLoading === 'reset' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Reset Portfolio
                  </button>

                  <button
                    onClick={() => setConfirmAction('delete')}
                    disabled={!!actionLoading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 transition-colors disabled:opacity-60"
                  >
                    {actionLoading === 'delete' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    Delete User
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Confirm Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">
                  {confirmAction === 'delete' ? 'Delete User?' : 'Reset Portfolio?'}
                </h3>
                <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-5">
              {confirmAction === 'delete'
                ? `This will permanently delete ${user?.displayName} and all their data.`
                : `This will clear all holdings, transactions, and reset ${user?.displayName}'s balance to $100,000.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction === 'delete' ? handleDelete : handleResetPortfolio}
                className="flex-1 px-4 py-2 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 text-sm font-medium transition-colors"
              >
                {confirmAction === 'delete' ? 'Delete' : 'Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
