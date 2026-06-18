// ── Entities ──────────────────────────────────────────────────────────────

export interface Persona {
  id: number
  minLlegada: number
  edad: number
  rndLlegada: number
  rndEdad: number
  estado: "llegando" | "siendo_contactada" | "siendo_entrevistada" | "se_fue" | "vuelve_despues"
  minInicioContacto?: number
  minFinContacto?: number
  minInicioEntrevista?: number
  minFinEntrevista?: number
  contactoAsignado?: number
  entrevistadorAsignado?: number
  aceptoEntrevista?: boolean
  rndAcepta?: number
  tiempoContactoRk4?: number
  duracionContactoMin?: number
  rndEntrevista?: number
  duracionEntrevistaMin?: number
  rndVuelve?: number
  rndRetorno?: number
  minRetorno?: number
}

export interface Servidor {
  id: number
  tipo: "contacto" | "entrevistador"
  libre: boolean
  personaActual?: number
  minLibre: number
}

export interface TablaRK4Entry {
  t: number
  E: number
  K1: number
  K2: number
  K3: number
  K4: number
  "dE/dt": number
}

export interface TablaRK4 {
  personaId: number
  edad: number
  tabla: TablaRK4Entry[]
  tFin: number
}

// ── State Vector ──────────────────────────────────────────────────────────

export interface Estado {
  reloj: number
  iteracion: number
  personas: Record<number, Persona>
  contactos: Servidor[]
  entrevistadores: Servidor[]
  tablasRk4: TablaRK4[]
  proxLlegada: number
  retornosPendientes: [number, number][] // [min_retorno, persona_id]
  totalLlegaron: number
  totalContactados: number
  totalEntrevistados: number
  totalRechazadosContacto: number
  totalVuelven: number
  totalRechazadosEntrevista: number
  totalNoAcepta: number
  sumaTiempoContactoMin: number
  sumaTiempoEntrevistaMin: number
  sumaEdadEntrevistados: number
  contDias: number
}

// ── Snapshot row ───────────────────────────────────────────────────────────

export type SnapshotRow = Record<string, string | number | boolean | null>

// ── Simulation params ──────────────────────────────────────────────────────

export interface SimParams {
  nContactos: number
  nEntrevistadores: number
  minInicio: number
  minFin: number
  mediaInterarriboMin: number
  edadMin: number
  edadMax: number
  pVuelve: number
  pAcepta: number
  mediaEntrevistaMin: number
  rk4H: number
  segPorUnidadRk4: number
  maxIteraciones: number
  seed: number
}

export const DEFAULT_PARAMS: SimParams = {
  nContactos: 2,
  nEntrevistadores: 2,
  minInicio: 0,
  minFin: 480,
  mediaInterarriboMin: 5,
  edadMin: 18,
  edadMax: 70,
  pVuelve: 0.4,
  pAcepta: 0.6,
  mediaEntrevistaMin: 15,
  rk4H: 1.0,
  segPorUnidadRk4: 60,
  maxIteraciones: 100,
  seed: 42,
}

// ── Sim Result ────────────────────────────────────────────────────────────

export interface SimResult {
  vectorEstado: SnapshotRow[]
  estado: Estado
  tablasRk4: TablaRK4[]
  metrics: Metrics
}

// ── Metrics ────────────────────────────────────────────────────────────────

export interface Metrics {
  totalPasaron: number
  totalContactados: number
  totalEntrevistados: number
  pctAceptacion: number
  pctPerdidaContactoOcupado: number
  pctPerdidaEntrevistadorOcupado: number
  promedioTiempoContactoMin: number
  promedioTiempoEntrevistaMin: number
}
