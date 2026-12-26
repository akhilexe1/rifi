import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

type Load<T> = {
  data: T | null;
  /** True only before the first answer; later reloads keep the last data on screen. */
  loading: boolean;
  failed: boolean;
  error: unknown;
  reload: () => Promise<void>;
  setData: (next: T | null) => void;
};

/** Loads when the screen gains focus (and again each time it returns), while `enabled`. */
export function useLoad<T>(load: () => Promise<T>, enabled: boolean, key: string = ""): Load<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<unknown>(null);
  const latest = useRef(load);
  latest.current = load;
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const next = await latest.current();
      if (mine !== seq.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (mine !== seq.current) return;
      setError(e);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) {
        seq.current++;
        setData(null);
        setError(null);
        setLoading(false);
        return;
      }
      void reload();
      // `key` restarts the load when the question changes (a filter, an id).
    }, [enabled, reload, key]),
  );

  return { data, loading: enabled && loading && data === null && error === null, failed: error !== null && data === null, error, reload, setData };
}
