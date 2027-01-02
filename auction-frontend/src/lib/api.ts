const API_URL = import.meta.env.VITE_API_URL || '/api';

export function getImageUrl(path?: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const base = API_URL.replace(/\/api\/?$/, '');
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function formatMoney(amount: number, symbol = '₹'): string {
  return `${symbol}${Number(amount || 0).toLocaleString('en-IN')}`;
}

/**
 * Tiered bid increment rule:
 * - Up to 5 Lakh (< 500,000): +25,000
 * - 5 Lakh to 10 Lakh (< 1,000,000): +50,000
 * - 10 Lakh and above (>= 1,000,000): +1,00,000
 */
export function getTierIncrement(
  currentBid: number,
  bidTiers?: Array<{ upTo: number; increment: number }>
): number {
  const tiers =
    bidTiers && bidTiers.length > 0
      ? bidTiers
      : [
          { upTo: 500000, increment: 25000 },
          { upTo: 1000000, increment: 50000 },
          { upTo: 0, increment: 100000 },
        ];
  const bounded = tiers.filter((t) => Number(t.upTo) > 0).sort((a, b) => a.upTo - b.upTo);
  for (const t of bounded) {
    if (currentBid < Number(t.upTo)) return Number(t.increment);
  }
  const fallback = tiers.find((t) => Number(t.upTo) === 0) || bounded[bounded.length - 1];
  return Number(fallback?.increment || 25000);
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit & { tokenKey?: 'kpl_auction_admin_token' | 'kpl_auction_manager_token' } = {}
): Promise<T> {
  const { tokenKey, ...fetchOpts } = options;
  const token = tokenKey ? localStorage.getItem(tokenKey) : null;
  const isFormData = fetchOpts.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(fetchOpts.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...fetchOpts,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data as T;
}
