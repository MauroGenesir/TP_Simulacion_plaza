"use client"

import { useState, useMemo } from "react"
import { useSimStore } from "@/lib/simulation/store"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import type { TablaRK4 } from "@/lib/simulation/types"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 10

function TablaRK4Card({ entry, index }: { entry: TablaRK4; index: number }) {
  const [expanded, setExpanded] = useState(index < 3)

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/40 transition-colors"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold font-mono">
            Persona #{entry.personaId}
          </span>
          <Badge variant="outline" className="text-xs font-mono">
            edad = {entry.edad}
          </Badge>
          <Badge variant="secondary" className="text-xs font-mono">
            t_fin = {entry.tFin}
          </Badge>
          <Badge className="text-xs font-mono bg-violet-500/15 text-violet-700 dark:text-violet-400 border-0">
            {entry.tabla.length} pasos
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground ml-4">{expanded ? "ocultar" : "ver tabla"}</span>
      </button>

      {expanded && (
        <div className="border-t border-border">
          <ScrollArea className="w-full">
              <Table className="text-xs whitespace-nowrap">
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-muted-foreground w-12 text-center">Paso</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-muted-foreground text-center">t</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-muted-foreground text-center">E</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-amber-600 dark:text-amber-400 text-center">K1</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-blue-600 dark:text-blue-400 text-center">K2</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-violet-600 dark:text-violet-400 text-center">K3</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-rose-600 dark:text-rose-400 text-center">K4</TableHead>
                  <TableHead className="px-3 py-2 font-mono font-semibold text-xs text-muted-foreground text-center">dE/dt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entry.tabla.map((row, i) => (
                  <TableRow key={i} className={cn(
                    "transition-colors",
                    row["dE/dt"] > 0 && i > 0
                      ? "bg-emerald-500/10 hover:bg-emerald-500/15"
                      : "hover:bg-muted/30"
                  )}>
                    <TableCell className="px-3 py-1.5 font-mono text-muted-foreground text-center">{i + 1}</TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-center">{row.t}</TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-center">{row.E}</TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-center text-amber-700 dark:text-amber-300">{row.K1}</TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-center text-blue-700 dark:text-blue-300">{row.K2}</TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-center text-violet-700 dark:text-violet-300">{row.K3}</TableCell>
                    <TableCell className="px-3 py-1.5 font-mono text-center text-rose-700 dark:text-rose-300">{row.K4}</TableCell>
                    <TableCell className={cn(
                      "px-3 py-1.5 font-mono font-semibold text-center",
                      row["dE/dt"] > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                    )}>
                      {row["dE/dt"]}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <div className="border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground font-mono">
            ODE: dE/dt = (t&sup2; &minus; E) &times; h&sup2; &nbsp;|&nbsp; h = paso RK4 &nbsp;|&nbsp; condicion de parada: dE/dt &gt; 0
          </div>
        </div>
      )}
    </div>
  )
}

export function RK4Section() {
  const { store } = useSimStore()
  const [personaFilter, setPersonaFilter] = useState("")
  const [page, setPage] = useState(0)

  const tablas = store.result?.tablasRk4 ?? []

  const filtered = useMemo(() => {
    if (!personaFilter.trim()) return tablas
    const q = personaFilter.toLowerCase()
    return tablas.filter(
      (t: TablaRK4) =>
        String(t.personaId).includes(q) ||
        String(t.edad).includes(q) ||
        String(t.tFin).includes(q)
    )
  }, [tablas, personaFilter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageEntries = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  if (tablas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 py-16 text-center">
        <p className="text-sm font-medium text-muted-foreground">
          No hay tablas RK4 disponibles
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Ejecuta la simulacion para generar las integraciones RK4
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">Tablas Runge-Kutta 4</span>
          <Badge variant="secondary">{filtered.length} personas</Badge>
        </div>
        <Input
          placeholder="Buscar por persona, edad..."
          value={personaFilter}
          onChange={(e) => { setPersonaFilter(e.target.value); setPage(0) }}
          className="h-8 text-sm w-56"
        />
      </div>

      <div className="rounded-md border border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">ODE:</span>{" "}
        <span className="font-mono">dE/dt = (t² − E) × h²</span>
        {" · "}
        Se integra desde{" "}
        <span className="font-mono">t=0, E=edad</span> hasta que{" "}
        <span className="font-mono text-emerald-600 dark:text-emerald-400">dE/dt &gt; 0</span>.{" "}
        El <span className="font-mono">t_fin</span> se convierte a minutos reales via{" "}
        <span className="font-mono">(t_fin × seg_por_unidad) / 60</span>.
      </div>

      <div className="flex flex-col gap-3">
        {pageEntries.map((entry: TablaRK4, i: number) => (
          <TablaRK4Card key={entry.personaId} entry={entry} index={i} />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Pagina {page + 1} de {totalPages} ({filtered.length} entradas)</span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              aria-label="Pagina anterior"
            >
              <ChevronLeftIcon className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              aria-label="Pagina siguiente"
            >
              <ChevronRightIcon className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
