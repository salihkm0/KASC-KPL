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
