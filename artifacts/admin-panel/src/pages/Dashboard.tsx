import { useState, useEffect, useCallback } from 'react';
import {
  Users, TrendingUp, DollarSign, ShieldOff, RefreshCw,
  Search, ChevronLeft, ChevronRight, LogOut, ShieldCheck,
  ArrowUpDown, Ban, CheckCircle, Loader2, BarChart3, Activity
} from 'lucide-react';
import { api, AdminStats, AdminUser, AdminUsersResponse, clearAdminKey } from '@/lib/api';
import UserModal from '@/components/UserModal';

interface Props { onLogout: () => void }

type SortKey = 'totalValue' | 'balance' | 'tradeCount' | 'createdAt';

export default function Dashboard({ onLogout }: Props) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try { setStats(await api.get<AdminStats>('/admin/stats')); }
    catch {}
    finally { setStatsLoading(false); }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<AdminUsersResponse>(
        `/admin/users?page=${page}&search=${encodeURIComponent(search)}`
      );
      setUsers(data.users);
    } catch {}
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleRefresh = () => { loadStats(); loadUsers(); };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const sortedUsers = [...users].sort((a, b) => {
    const v1 = a[sortKey], v2 = b[sortKey];
    const cmp = v1 < v2 ? -1 : v1 > v2 ? 1 : 0;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  const fmtFull = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const statCards = [
    { label: 'Total Users', value: statsLoading ? '—' : stats?.totalUsers.toLocaleString() ?? '—', icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Total Trades', value: statsLoading ? '—' : stats?.totalTrades.toLocaleString() ?? '—', icon: TrendingUp, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Platform Volume', value: statsLoading ? '—' : (stats ? fmt(stats.totalVolume) : '—'), icon: BarChart3, color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'Banned Users', value: statsLoading ? '—' : stats?.bannedUsers.toLocaleString() ?? '—', icon: ShieldOff, color: 'text-destructive', bg: 'bg-destructive/10' },
    { label: 'Total Balance', value: statsLoading ? '—' : (stats ? fmt(stats.totalBalance) : '—'), icon: DollarSign, color: 'text-primary', bg: 'bg-primary/10' },
    { label: "Today's Trades", value: statsLoading ? '—' : stats?.todayTrades.toLocaleString() ?? '—', icon: Activity, color: 'text-success', bg: 'bg-success/10' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground">Cryptosphere Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <button
              onClick={() => { clearAdminKey(); onLogout(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {statCards.map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4">
              <div className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${s.bg} mb-3`}>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-lg font-bold font-mono text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Users Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {/* Table header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-border">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> User Management
            </h2>
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="bg-background border border-input rounded-lg pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors w-56"
                />
              </div>
              <button
                type="submit"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Search
              </button>
            </form>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-background/60">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Contact</th>
                  <th
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wide cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('totalValue')}
                  >
                    <span className="flex items-center justify-end gap-1">
                      Total Value <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                  <th
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wide cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('balance')}
                  >
                    <span className="flex items-center justify-end gap-1">
                      Balance <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                  <th
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wide cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('tradeCount')}
                  >
                    <span className="flex items-center justify-end gap-1">
                      Trades <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                  <th
                    className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wide cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('createdAt')}
                  >
                    <span className="flex items-center justify-end gap-1">
                      Joined <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center">
                      <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : sortedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted-foreground text-sm">
                      No users found
                    </td>
                  </tr>
                ) : sortedUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-background/40 transition-colors cursor-pointer"
                    onClick={() => setSelectedUserId(u.id)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-xs flex-shrink-0">
                          {u.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-foreground text-sm">{u.displayName}</p>
                          <p className="text-xs text-muted-foreground font-mono">#{u.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {u.email ?? u.phone ?? <span className="italic text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm text-primary font-medium">
                      {fmtFull(u.totalValue)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm text-foreground">
                      {fmtFull(u.balance)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-foreground">{u.tradeCount}</td>
                    <td className="px-4 py-3 text-right text-xs text-muted-foreground">{fmtDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-center">
                      {u.isBanned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">
                          <Ban className="w-3 h-3" /> Banned
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20">
                          <CheckCircle className="w-3 h-3" /> Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedUserId(u.id)}
                        className="px-3 py-1 rounded-lg bg-accent hover:bg-primary/10 hover:text-primary text-muted-foreground text-xs font-medium transition-colors border border-border hover:border-primary/30"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-muted-foreground">Page {page}</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-medium text-foreground">{page}</span>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={users.length < 20}
                className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* User Modal */}
      {selectedUserId !== null && (
        <UserModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onUpdate={() => { loadStats(); loadUsers(); }}
        />
      )}
    </div>
  );
}
