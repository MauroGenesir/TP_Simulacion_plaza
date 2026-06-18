"use client"

import { useState, type ReactNode } from "react"
import { SimContext, defaultStore, type SimStore } from "@/lib/simulation/store"

export function SimProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<SimStore>(defaultStore)
  return (
    <SimContext.Provider value={{ store, setStore }}>
      {children}
    </SimContext.Provider>
  )
}
