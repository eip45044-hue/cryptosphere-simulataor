const API_BASE = '/api';
const KEY_STORAGE = 'admin_key';

export function getAdminKey(): string {
  return localStorage.getItem(KEY_STORAGE) ?? '';
}

export function setAdminKey(key: string) {
  localStorage.setItem(KEY_STORAGE, key);
}

export function clearAdminKey() {
  localStorage.removeItem(KEY_STORAGE);
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': getAdminKey(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw Object.assign(new Error(err.error ?? 'Request failed'), {
      status: res.status,
    });
  }
  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};

// ── Types ────────────────────────────────────────────────────────────────────
export interface AdminStats {
  totalUsers: number;
  totalTrades: number;
  totalVolume: number;
  bannedUsers: number;
  totalBalance: number;
  todayTrades: number;
}

export type TradeMode = 'normal' | 'win' | 'lose';

export interface AdminUser {
  id: number;
  displayName: string;
  email: string | null;
  phone: string | null;
  balance: number;
  portfolioValue: number;
  totalValue: number;
  referralCode: string;
  isBanned: boolean;
  isAdmin: boolean;
  tradeMode: TradeMode;
  tradeCount: number;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUser {
  holdings: {
    symbol: string;
    amount: number;
    avgBuyPrice: number;
    currentPrice: number;
    value: number;
  }[];
  recentTransactions: {
    id: number;
    symbol: string;
    coinName: string;
    type: string;
    amount: number;
    price: number;
    total: number;
    createdAt: string;
  }[];
}

export interface AdminUsersResponse {
  users: AdminUser[];
  page: number;
  limit: number;
}
