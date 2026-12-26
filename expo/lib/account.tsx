import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { getMe, type GetMeOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

type Account = {
  /** True until the saved session has been read. */
  loading: boolean;
  signedIn: boolean;
  email: string | null;
  me: GetMeOutput | null;
  /** True when the profile could not be loaded. */
  meFailed: boolean;
  verified: boolean;
  refresh: () => Promise<void>;
  setMe: (me: GetMeOutput) => void;
};

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const [me, setMe] = useState<GetMeOutput | null>(null);
  const [meFailed, setMeFailed] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      setMe(await getMe());
      setMeFailed(false);
    } catch {
      setMeFailed(true);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setMe(null);
      setMeFailed(false);
      return;
    }
    void refresh();
  }, [userId, refresh]);

  const value = useMemo<Account>(
    () => ({
      loading,
      signedIn: Boolean(userId),
      email: session?.user.email ?? null,
      me: me && me.id === userId ? me : null,
      meFailed,
      verified: me?.id === userId && me.verification === "verified" && me.accountStatus === "active",
      refresh,
      setMe,
    }),
    [loading, userId, session?.user.email, me, meFailed, refresh],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): Account {
  const value = useContext(AccountContext);
  if (!value) throw new Error("AccountProvider is missing");
  return value;
}
