"use client"

import { createContext, useContext } from "react"
import type { SimResult, SimParams } from "./types"
import { DEFAULT_PARAMS } from "./types"

export interface SimStore {
  params: SimParams
  result: SimResult | null
  isRunning: boolean
}

export const defaultStore: SimStore = {
  params: DEFAULT_PARAMS,
  result: null,
  isRunning: false,
}

// We use React context + useState at the root layout level
import { useState, type ReactNode, createElement } from "react"

interface SimContextValue {
  store: SimStore
  setStore: React.Dispatch<React.SetStateAction<SimStore>>
}

export const SimContext = createContext<SimContextValue>({
  store: defaultStore,
  setStore: () => {},
})

export function useSimStore() {
  return useContext(SimContext)
}
