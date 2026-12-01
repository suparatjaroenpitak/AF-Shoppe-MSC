"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { useMscStore } from "@/hooks/use-store";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

function ThemeAndToasts() {
  const theme = useMscStore((s) => s.theme);
  const toasts = useMscStore((s) => s.toasts);
  const dismissToast = useMscStore((s) => s.dismissToast);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="surface-card flex items-center gap-3 rounded-xl px-4 py-3 shadow-xl text-sm"
        >
          {toast.type === "success" && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
          {toast.type === "error" && <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />}
          {toast.type === "info" && <Info className="h-4 w-4 text-cyan-500 shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-slate-400 hover:text-slate-200"
            aria-label="Close notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <ThemeAndToasts />
      </QueryClientProvider>
    </SessionProvider>
  );
}
