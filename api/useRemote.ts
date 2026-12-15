import { useCallback, useEffect, useRef, useState } from 'react';

export type Remote<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: (force?: boolean) => Promise<void>;
};

export function useRemote<T>(load: (force?: boolean) => Promise<T>): Remote<T> {
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function withLoadTimeout(operation: Promise<T>, timeoutMs = 15000): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Czas pobierania danych został przekroczony.')), timeoutMs);
    });
    try {
      return await Promise.race([operation, timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const reload = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      setData(await withLoadTimeout(loadRef.current(force)));
    } catch (caught) {
      console.warn(caught);
      setError('Nie udało się pobrać danych. Sprawdź połączenie.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
