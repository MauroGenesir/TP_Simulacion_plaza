"use client"

import { useSimStore } from "@/lib/simulation/store"
import { cn } from "@/lib/utils"
import { TableIcon, FunctionSquareIcon, BarChart3Icon, FlaskConicalIcon } from "lucide-react"

export type SimTab = "simulacion" | "rk4" | "metricas"

const TABS: { id: SimTab; label: string; icon: React.ElementType; description: string }[] = [
  {
    id: "simulacion",
    label: "Simulacion",
    icon: TableIcon,
    description: "Vector estado iteracion a iteracion",
  },
  {
    id: "rk4",
    label: "Runge-Kutta 4",
    icon: FunctionSquareIcon,
    description: "Tablas de integracion ODE por persona",
  },
  {
    id: "metricas",
    label: "Metricas",
    icon: BarChart3Icon,
    description: "Estadisticas y graficos del sistema",
  },
]

interface SimNavProps {
  active: SimTab
  onChange: (tab: SimTab) => void
}

export function SimNav({ active, onChange }: SimNavProps) {
  const { store } = useSimStore()
  const hasResult = !!store.result

  return (
    <nav aria-label="Secciones de simulacion">
      <div className="flex gap-1 rounded-lg border border-border bg-muted/40 p-1">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = active === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              disabled={!hasResult && tab.id !== "simulacion"}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50",
                !hasResult && tab.id !== "simulacion" && "opacity-40 cursor-not-allowed pointer-events-none"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="size-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          )
        })}
      </div>
      {/* active tab description */}
      <p className="mt-2 text-xs text-muted-foreground pl-1">
        {TABS.find((t) => t.id === active)?.description}
      </p>
    </nav>
  )
}
