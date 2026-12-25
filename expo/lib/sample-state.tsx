import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const SAMPLE_KEY = "rifi.examples.cleared.v1";

type SampleState = {
  cleared: boolean;
  clear: () => Promise<void>;
  restore: () => Promise<void>;
};

const SampleStateContext = createContext<SampleState | null>(null);

export function SampleStateProvider({ children }: { children: ReactNode }) {
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SAMPLE_KEY).then((value) => {
      setCleared(value === "true");
    });
  }, []);

  const clear = useCallback(async () => {
    setCleared(true);
    await AsyncStorage.setItem(SAMPLE_KEY, "true");
  }, []);

  const restore = useCallback(async () => {
    setCleared(false);
    await AsyncStorage.removeItem(SAMPLE_KEY);
  }, []);

  const value = useMemo(() => ({ cleared, clear, restore }), [cleared, clear, restore]);

  return <SampleStateContext.Provider value={value}>{children}</SampleStateContext.Provider>;
}

export function useSampleState(): SampleState {
  const value = useContext(SampleStateContext);
  if (!value) throw new Error("SampleStateProvider is missing");
  return value;
}