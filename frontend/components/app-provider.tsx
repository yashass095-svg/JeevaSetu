"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import {
  getDemoSnapshot,
  getServerDemoSnapshot,
  subscribeDemoStore,
} from "@/lib/demo-store";
import type { DemoData } from "@/types";

const DemoDataContext = createContext<DemoData | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const data = useSyncExternalStore(
    subscribeDemoStore,
    getDemoSnapshot,
    getServerDemoSnapshot,
  );

  return (
    <DemoDataContext.Provider value={data}>{children}</DemoDataContext.Provider>
  );
}

export function useDemoData() {
  const data = useContext(DemoDataContext);
  if (!data) throw new Error("useDemoData must be used inside AppProvider.");
  return data;
}
