"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { sessionKey } from "@/application/auth/hooks";
import { ApiError } from "@/infrastructure/api/client";

export function Providers({ children }: { children: React.ReactNode }) {
  // One client per browser tab; useState keeps it stable across re-renders.
  const [client] = useState(() => {
    // A 401 that survived the refresh attempt means the session is over: AppShell then redirects to /login.
    const onError = (error: Error) => {
      if (error instanceof ApiError && error.status === 401) queryClient.setQueryData(sessionKey, null);
    };
    const queryClient: QueryClient = new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: { queries: { staleTime: 30_000, retry: false, refetchOnWindowFocus: false } },
    });
    return queryClient;
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
