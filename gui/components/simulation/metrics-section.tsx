"use client"

import { useSimStore } from "@/lib/simulation/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { UsersIcon, UserCheckIcon, UserXIcon, ClockIcon, TrendingUpIcon, ActivityIcon } from "lucide-react"
import { cn } from "@/lib/utils"

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
}: {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  accent?: string
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">{title}</p>
            <p className={cn("text-2xl font-bold tracking-tight", accent)}>{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className={cn("rounded-md p-2", accent ? "bg-current/10" : "bg-muted")}>
            <Icon className={cn("size-4", accent ?? "text-muted-foreground")} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ProgressMetric({
  label,
  value,
  color,
  detail,
}: {
  label: string
  value: number
  color: string
  detail?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn("font-semibold tabular-nums", color)}>{value}%</span>
      </div>
      <Progress value={value} className="h-2" />
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </div>
  )
}

const PIE_COLORS = ["#22c55e", "#3b82f6", "#ef4444", "#f59e0b", "#8b5cf6"]

export function MetricsSection() {
  const { store } = useSimStore()

  if (!store.result) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 py-16 text-center">
        <p className="text-sm font-medium text-muted-foreground">
          No hay metricas disponibles
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Ejecuta la simulacion para ver estadisticas y metricas
        </p>
      </div>
    )
  }

  const { metrics, estado } = store.result
  const m = metrics
  const e = estado

  const funnelData = [
    { name: "Llegaron", value: m.totalPasaron },
    { name: "Contactados", value: m.totalContactados },
    { name: "Entrevistados", value: m.totalEntrevistados },
  ]

  const flowData = [
    { name: "Contactados", value: m.totalContactados },
    { name: "No contactados", value: e.totalRechazadosContacto },
    { name: "Vuelven", value: e.totalVuelven },
    { name: "No acepta", value: e.totalNoAcepta },
    { name: "Sin entrev.", value: e.totalRechazadosEntrevista },
    { name: "Entrevistados", value: m.totalEntrevistados },
  ]

  const pieData = [
    { name: "Entrevistados", value: m.totalEntrevistados },
    { name: "No acepta", value: e.totalNoAcepta },
    { name: "Sin lugar entrev.", value: e.totalRechazadosEntrevista },
    { name: "Sin contacto", value: e.totalRechazadosContacto },
    { name: "Volvieron", value: e.totalVuelven },
  ].filter((d) => d.value > 0)

  const avgEdad =
    m.totalEntrevistados > 0
      ? Math.round((e.sumaEdadEntrevistados / m.totalEntrevistados) * 10) / 10
      : 0

  return (
    <div className="flex flex-col gap-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard
          title="Total personas"
          value={m.totalPasaron}
          subtitle="pasaron por la plaza"
          icon={UsersIcon}
        />
        <StatCard
          title="Contactados"
          value={m.totalContactados}
          subtitle={`de ${m.totalPasaron} llegadas`}
          icon={UserCheckIcon}
          accent="text-blue-600 dark:text-blue-400"
        />
        <StatCard
          title="Entrevistados"
          value={m.totalEntrevistados}
          subtitle={`${m.pctAceptacion}% de contactados`}
          icon={TrendingUpIcon}
          accent="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          title="Edad promedio"
          value={avgEdad}
          subtitle="de entrevistados"
          icon={ActivityIcon}
          accent="text-violet-600 dark:text-violet-400"
        />
        <StatCard
          title="T. prom. contacto"
          value={`${m.promedioTiempoContactoMin} min`}
          subtitle="duracion media"
          icon={ClockIcon}
        />
        <StatCard
          title="T. prom. entrevista"
          value={`${m.promedioTiempoEntrevistaMin} min`}
          subtitle="duracion media"
          icon={ClockIcon}
        />
        <StatCard
          title="Rechazados contacto"
          value={e.totalRechazadosContacto}
          subtitle={`${m.pctPerdidaContactoOcupado}% del total`}
          icon={UserXIcon}
          accent="text-red-600 dark:text-red-400"
        />
        <StatCard
          title="Rechazados entrev."
          value={e.totalRechazadosEntrevista}
          subtitle={`${m.pctPerdidaEntrevistadorOcupado}% de contactados`}
          icon={UserXIcon}
          accent="text-orange-600 dark:text-orange-400"
        />
      </div>

      {/* Progress bars */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Tasas y porcentajes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ProgressMetric
            label="1. Tasa de aceptacion de entrevista (sobre contactados)"
            value={m.pctAceptacion}
            color="text-emerald-600 dark:text-emerald-400"
            detail={`${m.totalEntrevistados} entrevistados / ${m.totalContactados} contactados`}
          />
          <ProgressMetric
            label="2. Perdida por contactos ocupados (sobre llegadas)"
            value={m.pctPerdidaContactoOcupado}
            color="text-red-600 dark:text-red-400"
            detail={`${e.totalRechazadosContacto} perdidos / ${m.totalPasaron} llegadas`}
          />
          <ProgressMetric
            label="3. Perdida por entrevistadores ocupados (sobre contactados)"
            value={m.pctPerdidaEntrevistadorOcupado}
            color="text-orange-600 dark:text-orange-400"
            detail={`${e.totalRechazadosEntrevista} perdidos / ${m.totalContactados} contactados`}
          />
        </CardContent>
      </Card>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Funnel / bar */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Embudo de personas</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: { label: "Cantidad", color: "var(--color-chart-1)" },
              }}
              className="h-52 w-full"
            >
              <BarChart data={funnelData} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={90} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" fill="var(--color-chart-1)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Pie distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Distribucion de resultados</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: { label: "Personas" },
              }}
              className="h-52 w-full"
            >
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) =>
                    `${name}: ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                  fontSize={10}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Flow breakdown bar */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Desglose del flujo de personas</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: { label: "Cantidad", color: "var(--color-chart-2)" },
              }}
              className="h-48 w-full"
            >
              <BarChart data={flowData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Raw metrics table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Resumen de metricas (8 metricas del sistema)</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-xs">
            <tbody>
              {[
                ["1. Total personas que pasaron por la plaza", m.totalPasaron],
                ["2. Total personas contactadas", m.totalContactados],
                ["3. Total personas entrevistadas", m.totalEntrevistados],
                ["4. % aceptacion entrevista (sobre contactados)", `${m.pctAceptacion}%`],
                ["5. % perdida por contactos ocupados (se van)", `${m.pctPerdidaContactoOcupado}%`],
                ["6. % perdida por entrevistadores ocupados", `${m.pctPerdidaEntrevistadorOcupado}%`],
                ["7. Tiempo promedio de contacto (min)", m.promedioTiempoContactoMin],
                ["8. Tiempo promedio de entrevista (min)", m.promedioTiempoEntrevistaMin],
              ].map(([label, value], i) => (
                <tr key={i} className={cn("border-b border-border last:border-0", i % 2 === 0 ? "bg-muted/20" : "")}>
                  <td className="py-2 px-3 text-muted-foreground">{label}</td>
                  <td className="py-2 px-3 font-mono font-semibold text-right">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
