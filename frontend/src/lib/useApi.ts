import { useCallback, useEffect, useState } from "react";

// Small cache so moving between pages doesn't refetch static model data.
const cache = new Map<string, unknown>();

/** Drop everything cached for the previous user (called on sign-out). */
export function clearApiCache() {
  cache.clear();
}

export function useApi<T>(key: string, fetcher: () => Promise<T>, { cached = true } = {}) {
  const [data, setData] = useState<T | undefined>(() => (cached ? (cache.get(key) as T | undefined) : undefined));
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(data === undefined);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      if (cached) cache.set(key, result);
      setData(result);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (cached && cache.has(key)) return;
    void load();
  }, [key, cached, load]);

  return { data, error, loading, reload: load };
}
