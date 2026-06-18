"use client"

import { useState, useMemo, useRef } from "react"
import { useSimStore } from "@/lib/simulation/store"
import { buildColumnGroups, flattenGroups } from "@/lib/simulation/snapshot"
import type { ColGroup, ColDef } from "@/lib/simulation/snapshot"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import type { SnapshotRow } from "@/lib/simulation/types"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 20

const EVENT_COLORS: Record<string, string> = {
  llegada_con_contacto: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300",
  llegada_pasa_de_largo: "bg-red-500/20 text-red-700 dark:text-red-300",
  llegada_pasa_de_largo_vuelve: "bg-amber-500/20 text-amber-700 dark:text-amber-300",
  retorno_con_contacto: "bg-blue-500/20 text-blue-700 dark:text-blue-300",
  retorno_sin_contacto_libre: "bg-red-500/20 text-red-700 dark:text-red-300",
  retorno_fuera_horario: "bg-slate-500/20 text-slate-600 dark:text-slate-300",
  fin_contacto_acepta_entrevista: "bg-violet-500/20 text-violet-700 dark:text-violet-300",
  fin_contacto_acepta_sin_lugar: "bg-orange-500/20 text-orange-700 dark:text-orange-300",
  fin_contacto_no_acepta: "bg-pink-500/20 text-pink-700 dark:text-pink-300",
  fin_entrevista: "bg-teal-500/20 text-teal-700 dark:text-teal-300",
  cierre_horario: "bg-slate-500/20 text-slate-600 dark:text-slate-300",
  FIN_SIMULACION: "bg-primary/20 text-primary",
}

const GROUP_HEADER_COLORS: string[] = [
  "bg-amber-100/80 dark:bg-amber-900/30",
  "bg-blue-100/80 dark:bg-blue-900/30",
  "bg-green-100/80 dark:bg-green-900/30",
  "bg-violet-100/80 dark:bg-violet-900/30",
  "bg-rose-100/80 dark:bg-rose-900/30",
  "bg-cyan-100/80 dark:bg-cyan-900/30",
  "bg-orange-100/80 dark:bg-orange-900/30",
  "bg-pink-100/80 dark:bg-pink-900/30",
  "bg-emerald-100/80 dark:bg-emerald-900/30",
]

function formatCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return "-"
  if (typeof val === "boolean") return val ? "si" : "no"
  if (typeof val === "number") return isFinite(val) ? String(val) : "-"
  return String(val)
}

// Flatten groups into ordered ColDef list, and build header spans
interface HeaderSpan {
  label: string
  span: number
  colorIdx: number
  depth: number // 0 = top, 1 = sub
}

function buildHeaderSpans(
  groups: ColGroup[],
  colorOffset = 0,
  depth = 0,
): { spans: HeaderSpan[]; flatCols: ColDef[]; subSpans: HeaderSpan[] } {
  const spans: HeaderSpan[] = []
  const subSpans: HeaderSpan[] = []
  const flatCols: ColDef[] = []
  let cIdx = colorOffset

  for (const g of groups) {
    if (g.subgroups) {
      // Recurse into subgroups at depth+1
      let totalCols = 0
      for (const sg of g.subgroups) {
        const sgCols = flattenGroup(sg)
        const span = sgCols.length
        subSpans.push({ label: sg.label, span, colorIdx: (cIdx + 1) % GROUP_HEADER_COLORS.length, depth: depth + 1 })
        flatCols.push(...sgCols)
        totalCols += span
      }
      spans.push({ label: g.label, span: totalCols, colorIdx: cIdx % GROUP_HEADER_COLORS.length, depth })
      cIdx++
    } else if (g.cols) {
      spans.push({ label: g.label, span: g.cols.length, colorIdx: cIdx % GROUP_HEADER_COLORS.length, depth })
      // Add empty placeholder sub-spans so column alignment works
      subSpans.push({ label: "", span: g.cols.length, colorIdx: cIdx % GROUP_HEADER_COLORS.length, depth: depth + 1 })
      flatCols.push(...g.cols)
      cIdx++
    }
  }

  return { spans, flatCols, subSpans }
}

function flattenGroup(g: ColGroup): ColDef[] {
  if (g.cols) return g.cols
  if (g.subgroups) return g.subgroups.flatMap(flattenGroup)
  return []
}

export function StateVectorTable() {
  const { store } = useSimStore()
  const [page, setPage] = useState(0)
  const [pageJump, setPageJump] = useState("")
  const [fromIter, setFromIter] = useState("")
  const [numIter, setNumIter] = useState("")
  const [showLastRow, setShowLastRow] = useState(false)
  const tableRef = useRef<HTMLDivElement>(null)

  const nContactos = store.params.nContactos
  const nEntrevistadores = store.params.nEntrevistadores

  const groups = useMemo(
    () => buildColumnGroups(nContactos, nEntrevistadores),
    [nContactos, nEntrevistadores],
  )
  const { spans: headerSpans, flatCols, subSpans } = useMemo(
    () => buildHeaderSpans(groups),
    [groups],
  )

  const rows = store.result?.vectorEstado ?? []
  const lastRow = rows.length > 0 ? rows[rows.length - 1] : null

  // Apply j (fromIter) + i (numIter) filter
  const filtered = useMemo(() => {
    let result = rows
    const j = parseInt(fromIter)
    const i = parseInt(numIter)
    if (!isNaN(j) && j >= 0) {
      result = result.filter((r: SnapshotRow) => Number(r["iteracion"]) >= j)
    }
    if (!isNaN(i) && i > 0) {
      result = result.slice(0, i)
    }
    return result
  }, [rows, fromIter, numIter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageRows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  function goToPage(val: string) {
    const n = parseInt(val)
    if (!isNaN(n) && n >= 1 && n <= totalPages) {
      setPage(n - 1)
    }
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 py-16 text-center">
        <p className="text-sm font-medium text-muted-foreground">
          Ejecuta la simulacion para ver el vector estado
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Configura los parametros y presiona &quot;Ejecutar simulacion&quot;
        </p>
      </div>
    )
  }

  // Build top-level header row (depth=0) and sub-header row (depth=1)
  const topSpans = headerSpans.filter((s) => s.depth === 0)
  const hasSubHeader = subSpans.some((s) => s.label !== "")

  return (
    <div className="flex flex-col gap-4">
      {/* Controls */}
      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-muted/20 px-4 py-3">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Desde iteracion j</Label>
          <Input
            value={fromIter}
            onChange={(e) => { setFromIter(e.target.value); setPage(0) }}
            placeholder="ej. 0"
            className="h-8 w-28 text-sm font-mono"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Mostrar i iteraciones</Label>
          <Input
            value={numIter}
            onChange={(e) => { setNumIter(e.target.value); setPage(0) }}
            placeholder="ej. 50"
            className="h-8 w-28 text-sm font-mono"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Ir a pagina</Label>
          <div className="flex items-center gap-1">
            <Input
              value={pageJump}
              onChange={(e) => setPageJump(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { goToPage(pageJump); setPageJump("") } }}
              placeholder={`1–${totalPages}`}
              className="h-8 w-20 text-sm font-mono"
            />
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() => { goToPage(pageJump); setPageJump("") }}
            >
              Ir
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-1 ml-auto">
          <Label className="text-xs text-muted-foreground invisible">.</Label>
          <Button
            variant={showLastRow ? "default" : "outline"}
            size="sm"
            className="h-8 text-xs"
            onClick={() => setShowLastRow((v) => !v)}
          >
            {showLastRow ? "Ocultar ultima fila" : "Ver ultima fila (instante X)"}
          </Button>
        </div>
        <div className="flex items-center gap-2 w-full">
          <Badge variant="secondary">{filtered.length} filas</Badge>
          <span className="text-xs text-muted-foreground">
            {fromIter || numIter ? `Filtro activo: desde iter ${fromIter || "0"}, mostrando ${numIter || "todas"}` : "Sin filtro de rango"}
          </span>
        </div>
      </div>

      {/* Last row display */}
      {showLastRow && lastRow && (
        <div className="rounded-lg border border-primary/40 bg-primary/5 overflow-hidden">
          <div className="px-4 py-2 bg-primary/10 border-b border-primary/20">
            <span className="text-xs font-semibold text-primary">
              Ultima fila de simulacion — Instante X (iteracion {lastRow["iteracion"]}, reloj {lastRow["reloj"]} min)
            </span>
          </div>
          <ScrollArea className="w-full">
            <div className="p-4 grid grid-cols-2 gap-x-8 gap-y-1 text-xs font-mono min-w-[600px]">
              {flatCols.map((col) => {
                const val = lastRow[col.key]
                if (val === "-" || val === undefined) return null
                return (
                  <div key={col.key} className="flex items-center gap-2">
                    <span className="text-muted-foreground min-w-[180px] truncate">{col.label}</span>
                    <span className="font-semibold text-foreground">{formatCell(val)}</span>
                  </div>
                )
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      )}

      {/* Main table */}
      <div className="rounded-lg border border-border overflow-hidden" ref={tableRef}>
        <ScrollArea className="w-full">
          <Table className="text-xs whitespace-nowrap border-collapse">
            <TableHeader>
              {/* Top-level group header */}
              <TableRow className="border-b border-border">
                {topSpans.map((s, idx) => (
                  <TableHead
                    key={`top-${idx}`}
                    colSpan={s.span}
                    className={cn(
                      "px-2 py-1.5 text-center text-[11px] font-bold border-r border-border last:border-r-0",
                      GROUP_HEADER_COLORS[s.colorIdx],
                    )}
                  >
                    {s.label}
                  </TableHead>
                ))}
              </TableRow>
              {/* Sub-group row (Servidores / Estadisticas sub-labels rendered flat) */}
              {hasSubHeader && (
                <TableRow className="border-b border-border">
                  {subSpans.map((s, idx) => (
                    <TableHead
                      key={`sub-${idx}`}
                      colSpan={s.span}
                      className={cn(
                        "px-2 py-1 text-center text-[10px] font-semibold border-r border-border last:border-r-0",
                        s.label ? GROUP_HEADER_COLORS[s.colorIdx] : "bg-muted/20",
                      )}
                    >
                      {s.label}
                    </TableHead>
                  ))}
                </TableRow>
              )}
              {/* Column label header */}
              <TableRow className="border-b-2 border-border bg-muted/60">
                {flatCols.map((col) => (
                  <TableHead
                    key={col.key}
                    className={cn(
                      "px-2 py-1.5 text-center text-[10px] font-semibold text-muted-foreground border-r border-border/60 last:border-r-0",
                      col.isRnd && "text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-900/20"
                    )}
                  >
                    {col.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.map((row: SnapshotRow, i: number) => (
                <TableRow key={i} className="hover:bg-muted/30 transition-colors">
                  {flatCols.map((col) => {
                    const val = row[col.key]
                    if (col.key === "evento") {
                      return (
                        <TableCell key={col.key} className="px-2 py-1.5 border-r border-border/40 last:border-r-0">
                          <span
                            className={cn(
                              "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap",
                              EVENT_COLORS[String(val)] ?? "bg-muted text-muted-foreground",
                            )}
                          >
                            {String(val)}
                          </span>
                        </TableCell>
                      )
                    }
                    return (
                      <TableCell
                        key={col.key}
                        className={cn(
                          "px-2 py-1.5 font-mono text-center border-r border-border/40 last:border-r-0",
                          col.isRnd
                            ? "text-amber-700 dark:text-amber-400 bg-amber-50/30 dark:bg-amber-900/10"
                            : "text-muted-foreground",
                          (col.key === "iteracion" || col.key === "reloj" || col.key === "dia") &&
                            "font-semibold text-foreground",
                        )}
                      >
                        {formatCell(val)}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Pagina {page + 1} de {totalPages} &mdash; {filtered.length} filas
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            onClick={() => setPage(0)}
            disabled={page === 0}
            aria-label="Primera pagina"
          >
            <ChevronLeftIcon className="size-3.5" />
          </Button>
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
          <span className="px-2 tabular-nums">
            {page + 1} / {totalPages}
          </span>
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
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            onClick={() => setPage(totalPages - 1)}
            disabled={page >= totalPages - 1}
            aria-label="Ultima pagina"
          >
            <ChevronRightIcon className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
