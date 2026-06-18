"use client"

import { useState } from "react"
import { ParamPanel } from "./param-panel"
import { StateVectorTable } from "./state-vector-table"
import { RK4Section } from "./rk4-section"
import { MetricsSection } from "./metrics-section"
import { SimNav, type SimTab } from "./sim-nav"
import { useSimStore } from "@/lib/simulation/store"
import { FlaskConicalIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export function SimDashboard() {
  const [activeTab, setActiveTab] = useState<SimTab>("simulacion")
  const { store } = useSimStore()

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <FlaskConicalIcon className="size-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold leading-none">Simulador de Encuestas</h1>
                <p className="text-xs text-muted-foreground leading-none mt-0.5">
                  Sistema de colas con Runge-Kutta 4
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {store.result && (
                <>
                  <Badge variant="outline" className="text-xs font-mono">
                    {store.params.nContactos}C / {store.params.nEntrevistadores}E
                  </Badge>
                  <Badge variant="outline" className="text-xs font-mono">
                    seed={store.params.seed}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {store.result.vectorEstado.length} eventos
                  </Badge>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5">
          {/* Parameter panel */}
          <ParamPanel />

          {/* Navigation tabs */}
          <SimNav active={activeTab} onChange={setActiveTab} />

          {/* Tab content */}
          <div>
            {activeTab === "simulacion" && <StateVectorTable />}
            {activeTab === "rk4" && <RK4Section />}
            {activeTab === "metricas" && <MetricsSection />}
          </div>
        </div>
      </main>
    </div>
  )
}
