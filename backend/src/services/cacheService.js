const store = new Map();

export const getCached = async (key, ttlMs, fetcher) => {
  const entry = store.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data;
  }
  const data = await fetcher();
  store.set(key, { data, expiresAt: Date.now() + ttlMs });
  return data;
};

export const clearPublicCache = () => {
  store.clear();
};
