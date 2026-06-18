"use client"

import { useState } from "react"
import { useSimStore } from "@/lib/simulation/store"
import { simular } from "@/lib/simulation/engine"
import { DEFAULT_PARAMS, type SimParams } from "@/lib/simulation/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { PlayIcon, RotateCcwIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface ParamField {
  key: keyof SimParams
  label: string
  description: string
  min?: number
  max?: number
  step?: number
  isFloat?: boolean
}

const PARAM_FIELDS: ParamField[] = [
  { key: "nContactos", label: "N Contactos", description: "Cantidad de servidores de contacto", min: 1, max: 10 },
  { key: "nEntrevistadores", label: "N Entrevistadores", description: "Cantidad de entrevistadores", min: 1, max: 10 },
  { key: "minInicio", label: "Minuto inicio", description: "Minuto de inicio de jornada", min: 0 },
  { key: "minFin", label: "Minuto fin", description: "Minuto de cierre de jornada", min: 1 },
  { key: "mediaInterarriboMin", label: "Media interarribo (min)", description: "Media exponencial entre llegadas", min: 0.1, step: 0.1, isFloat: true },
  { key: "edadMin", label: "Edad mínima", description: "Edad mínima uniforme", min: 1 },
  { key: "edadMax", label: "Edad máxima", description: "Edad máxima uniforme", min: 1 },
  { key: "pVuelve", label: "P(vuelve)", description: "Prob. de que una persona vuelva si todos ocupados", min: 0, max: 1, step: 0.05, isFloat: true },
  { key: "pAcepta", label: "P(acepta)", description: "Prob. de que acepte la entrevista", min: 0, max: 1, step: 0.05, isFloat: true },
  { key: "mediaEntrevistaMin", label: "Media entrevista (min)", description: "Media exponencial de duración de entrevista", min: 0.1, step: 0.1, isFloat: true },
  { key: "rk4H", label: "RK4 h (paso)", description: "Tamaño de paso en RK4", min: 0.01, step: 0.01, isFloat: true },
  { key: "segPorUnidadRk4", label: "Seg por unidad RK4", description: "Segundos reales por unidad de tiempo RK4", min: 1, isFloat: true },
  { key: "maxIteraciones", label: "Max iteraciones", description: "Límite de iteraciones de simulación", min: 1, max: 10000 },
  { key: "seed", label: "Semilla RNG", description: "Semilla para reproducibilidad", min: 0 },
]

export function ParamPanel() {
  const { store, setStore } = useSimStore()
  const [localParams, setLocalParams] = useState<SimParams>(store.params)
  const [expanded, setExpanded] = useState(true)

  function handleChange(key: keyof SimParams, value: string, isFloat: boolean) {
    const parsed = isFloat ? parseFloat(value) : parseInt(value, 10)
    if (!isNaN(parsed)) {
      setLocalParams((p) => ({ ...p, [key]: parsed }))
    }
  }

  function handleRun() {
    setStore((s) => ({ ...s, isRunning: true, params: localParams }))
    // run in next tick to allow UI to update
    setTimeout(() => {
      try {
        const result = simular(localParams)
        setStore((s) => ({ ...s, result, isRunning: false }))
      } catch (e) {
        console.error("[v0] Simulation error:", e)
        setStore((s) => ({ ...s, isRunning: false }))
      }
    }, 10)
  }

  function handleReset() {
    setLocalParams(DEFAULT_PARAMS)
    setStore((s) => ({ ...s, params: DEFAULT_PARAMS, result: null }))
  }

  return (
    <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold tracking-tight">Parametros de simulacion</span>
          {store.result && (
            <Badge variant="secondary" className="text-xs">
              {store.result.vectorEstado.length - 1} iteraciones
            </Badge>
          )}
        </div>
        {expanded ? (
          <ChevronUpIcon className="size-4 text-muted-foreground" />
        ) : (
          <ChevronDownIcon className="size-4 text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <>
          <Separator />
          <div className="p-5">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {PARAM_FIELDS.map((f) => (
                <div key={f.key} className="flex flex-col gap-1">
                  <Label htmlFor={f.key} className="text-xs text-muted-foreground truncate" title={f.description}>
                    {f.label}
                  </Label>
                  <Input
                    id={f.key}
                    type="number"
                    value={localParams[f.key] as number}
                    min={f.min}
                    max={f.max}
                    step={f.step ?? 1}
                    onChange={(e) => handleChange(f.key, e.target.value, f.isFloat ?? false)}
                    className="h-8 text-sm"
                  />
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-3">
              <Button
                onClick={handleRun}
                disabled={store.isRunning}
                size="sm"
                className="gap-2"
              >
                <PlayIcon className="size-3.5" />
                {store.isRunning ? "Simulando..." : "Ejecutar simulacion"}
              </Button>
              <Button
                onClick={handleReset}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <RotateCcwIcon className="size-3.5" />
                Restablecer
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
