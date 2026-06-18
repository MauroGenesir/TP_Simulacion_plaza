import type { Estado, SnapshotRow } from "./types"

function r4(v: number | undefined | null): number | "-" {
  if (v === undefined || v === null || !isFinite(v as number)) return "-"
  return Math.round((v as number) * 10000) / 10000
}

/**
 * Column structure exactly matching the reference images:
 *
 * Iteracion | Reloj | Dia | Evento
 * LlegadaCliente: RND_llegada | tiempo_entre_llegadas | proxima_llegada
 * ProximoRegreso: RND_vuelve | vuelve_a_pasar | RND_retorno | tiempo_proximo_regreso | proximo_regreso
 * Edad: RND_edad | edad
 * AceptacionInvitacion: RND_acepta | acepta_entrevista
 * FinInformarCliente(i): tiempo_entre_eventos_c(i) | proximo_fin_c(i)  [for each contacto]
 * FinEntrevista(i): RND_entrevista(i) | proximo_fin_ent(i)              [for each entrevistador]
 * Servidores:
 *   Consultor(i): estado | hora_inicio
 *   Investigador(i): estado | hora_inicio
 * Estadisticas:
 *   Contacto(i): tiempo_ocupacion
 *   Investigadores: contador_PI | contador_total | tiempo_ocup_total
 *                   | acum_permanencia | cant_rechazo_inv | no_atendidos_inv | no_atendidos_cons
 */
export function crearSnapshot(
  estado: Estado,
  evento: string,
  personaId?: number,
): SnapshotRow {
  const row: SnapshotRow = {}

  // ── Bloque base ──────────────────────────────────────────────────────────
  row["iteracion"] = estado.iteracion
  row["reloj"] = r4(estado.reloj)
  row["dia"] = estado.contDias + 1
  row["evento"] = evento

  // ── LlegadaCliente ───────────────────────────────────────────────────────
  const p = personaId !== undefined ? estado.personas[personaId] : undefined

  row["llegada_rnd"] = p?.rndLlegada !== undefined ? r4(p.rndLlegada) : "-"
  row["llegada_tiempo_entre"] =
    p?.minLlegada !== undefined && p?.rndLlegada !== undefined
      ? r4(p.minLlegada - (estado.reloj - (p.minLlegada)))
      : "-"
  row["llegada_proxima"] = r4(estado.proxLlegada)

  // ── ProximoRegreso ───────────────────────────────────────────────────────
  row["regreso_rnd_vuelve"] = p?.rndVuelve !== undefined ? r4(p.rndVuelve) : "-"
  row["regreso_vuelve"] =
    p?.rndVuelve !== undefined
      ? p.estado === "vuelve_despues" || p.minRetorno !== undefined
        ? "si"
        : "no"
      : "-"
  row["regreso_rnd"] = p?.rndRetorno !== undefined ? r4(p.rndRetorno) : "-"
  row["regreso_tiempo"] =
    p?.minRetorno !== undefined && p?.minLlegada !== undefined
      ? r4(p.minRetorno - p.minLlegada)
      : "-"
  row["regreso_proximo"] = p?.minRetorno !== undefined ? r4(p.minRetorno) : "-"

  // ── Edad ─────────────────────────────────────────────────────────────────
  row["edad_rnd"] = p?.rndEdad !== undefined ? r4(p.rndEdad) : "-"
  row["edad"] = p?.edad !== undefined ? r4(p.edad) : "-"

  // ── AceptacionInvitacion ─────────────────────────────────────────────────
  row["acepta_rnd"] = p?.rndAcepta !== undefined ? r4(p.rndAcepta) : "-"
  row["acepta_entrevista"] =
    p?.aceptoEntrevista !== undefined ? (p.aceptoEntrevista ? "si" : "no") : "-"

  // ── FinInformarCliente(i) — one section per contacto ────────────────────
  for (const c of estado.contactos) {
    // "tiempo entre eventos" = how long the contact session is taking
    const tiempoEntreEv =
      !c.libre && p !== undefined && p.contactoAsignado === c.id && p.duracionContactoMin !== undefined
        ? r4(p.duracionContactoMin)
        : "-"
    row[`fin_informar_c${c.id}_tiempo_eventos`] = tiempoEntreEv
    row[`fin_informar_c${c.id}_proximo_fin`] = c.libre ? "-" : r4(c.minLibre)
  }

  // ── FinEntrevista(i) — one section per entrevistador ────────────────────
  for (const e of estado.entrevistadores) {
    const personaEnt =
      !e.libre && e.personaActual !== undefined
        ? estado.personas[e.personaActual]
        : undefined
    row[`fin_entrevista_e${e.id}_rnd`] =
      personaEnt?.rndEntrevista !== undefined ? r4(personaEnt.rndEntrevista) : "-"
    row[`fin_entrevista_e${e.id}_proximo_fin`] = e.libre ? "-" : r4(e.minLibre)
  }

  // ── Servidores: Consultores ──────────────────────────────────────────────
  for (const c of estado.contactos) {
    row[`consultor${c.id}_estado`] = c.libre ? "libre" : "ocupado"
    // hora_inicio = when the current person started with this server
    const personaCons =
      !c.libre && c.personaActual !== undefined
        ? estado.personas[c.personaActual]
        : undefined
    row[`consultor${c.id}_hora_inicio`] =
      personaCons?.minInicioContacto !== undefined
        ? r4(personaCons.minInicioContacto)
        : "-"
  }

  // ── Servidores: Investigadores ───────────────────────────────────────────
  for (const e of estado.entrevistadores) {
    row[`investigador${e.id}_estado`] = e.libre ? "libre" : "ocupado"
    const personaInv =
      !e.libre && e.personaActual !== undefined
        ? estado.personas[e.personaActual]
        : undefined
    row[`investigador${e.id}_hora_inicio`] =
      personaInv?.minInicioEntrevista !== undefined
        ? r4(personaInv.minInicioEntrevista)
        : "-"
  }

  // ── Estadisticas: por contacto ───────────────────────────────────────────
  for (const c of estado.contactos) {
    // Approximate occupied time: sum of all durations for persons served by this contacto
    const ocupTime = Object.values(estado.personas)
      .filter((per) => per.contactoAsignado === c.id && per.duracionContactoMin !== undefined)
      .reduce((sum, per) => sum + (per.duracionContactoMin ?? 0), 0)
    row[`stats_consultor${c.id}_tiempo_ocup`] = r4(ocupTime)
  }

  // ── Estadisticas: investigadores (global) ────────────────────────────────
  row["stats_inv_contador_PI"] = estado.totalEntrevistados
  row["stats_inv_contador_total"] = estado.totalContactados
  row["stats_inv_tiempo_ocup_total"] = r4(estado.sumaTiempoEntrevistaMin)
  row["stats_inv_acum_permanencia"] = r4(
    estado.sumaTiempoContactoMin + estado.sumaTiempoEntrevistaMin,
  )
  row["stats_inv_rechazo_inv"] = estado.totalRechazadosEntrevista
  row["stats_no_atendidos_inv"] = estado.totalRechazadosEntrevista
  row["stats_no_atendidos_cons"] = estado.totalRechazadosContacto

  return row
}

// ── Column group definitions (for grouped headers in the table UI) ─────────

export interface ColGroup {
  label: string
  subgroups?: ColGroup[]
  cols?: ColDef[]
}

export interface ColDef {
  key: string
  label: string
  isRnd?: boolean
}

export function buildColumnGroups(nContactos: number, nEntrevistadores: number): ColGroup[] {
  const groups: ColGroup[] = [
    {
      label: "Base",
      cols: [
        { key: "iteracion", label: "Iteracion" },
        { key: "reloj", label: "Reloj (min)" },
        { key: "dia", label: "Dia" },
        { key: "evento", label: "Evento" },
      ],
    },
    {
      label: "Llegada Cliente",
      cols: [
        { key: "llegada_rnd", label: "RND", isRnd: true },
        { key: "llegada_tiempo_entre", label: "T. entre llegadas" },
        { key: "llegada_proxima", label: "Proxima llegada" },
      ],
    },
    {
      label: "Proximo Regreso",
      cols: [
        { key: "regreso_rnd_vuelve", label: "RND", isRnd: true },
        { key: "regreso_vuelve", label: "Vuelve a pasar?" },
        { key: "regreso_rnd", label: "RND", isRnd: true },
        { key: "regreso_tiempo", label: "T. proximo regreso" },
        { key: "regreso_proximo", label: "Proximo regreso" },
      ],
    },
    {
      label: "Edad",
      cols: [
        { key: "edad_rnd", label: "RND", isRnd: true },
        { key: "edad", label: "Edad" },
      ],
    },
    {
      label: "Aceptacion Invitacion",
      cols: [
        { key: "acepta_rnd", label: "RND", isRnd: true },
        { key: "acepta_entrevista", label: "Acepta?" },
      ],
    },
    ...Array.from({ length: nContactos }, (_, i) => ({
      label: `Fin Informar Cliente ${i + 1}`,
      cols: [
        { key: `fin_informar_c${i + 1}_tiempo_eventos`, label: "T. entre eventos" },
        { key: `fin_informar_c${i + 1}_proximo_fin`, label: "Proximo fin" },
      ],
    })),
    ...Array.from({ length: nEntrevistadores }, (_, i) => ({
      label: `Fin Entrevista ${i + 1}`,
      cols: [
        { key: `fin_entrevista_e${i + 1}_rnd`, label: "RND", isRnd: true },
        { key: `fin_entrevista_e${i + 1}_proximo_fin`, label: "Proximo fin" },
      ],
    })),
    {
      label: "Servidores",
      subgroups: [
        ...Array.from({ length: nContactos }, (_, i) => ({
          label: `Consultor ${i + 1}`,
          cols: [
            { key: `consultor${i + 1}_estado`, label: "Estado" },
            { key: `consultor${i + 1}_hora_inicio`, label: "Hora inicio" },
          ],
        })),
        ...Array.from({ length: nEntrevistadores }, (_, i) => ({
          label: `Investigador ${i + 1}`,
          cols: [
            { key: `investigador${i + 1}_estado`, label: "Estado" },
            { key: `investigador${i + 1}_hora_inicio`, label: "Hora inicio" },
          ],
        })),
      ],
    },
    {
      label: "Estadisticas",
      subgroups: [
        ...Array.from({ length: nContactos }, (_, i) => ({
          label: `Contacto ${i + 1}`,
          cols: [
            { key: `stats_consultor${i + 1}_tiempo_ocup`, label: "T. Ocupacion" },
          ],
        })),
        {
          label: "Investigadores",
          cols: [
            { key: "stats_inv_contador_PI", label: "Contador PI" },
            { key: "stats_inv_contador_total", label: "Contador total" },
            { key: "stats_inv_tiempo_ocup_total", label: "T. ocup. total" },
            { key: "stats_inv_acum_permanencia", label: "Acum. permanencia" },
            { key: "stats_inv_rechazo_inv", label: "Rechazo inv." },
            { key: "stats_no_atendidos_inv", label: "No atend. inv." },
            { key: "stats_no_atendidos_cons", label: "No atend. cons." },
          ],
        },
      ],
    },
  ]

  return groups
}

export function flattenGroups(groups: ColGroup[]): ColDef[] {
  const result: ColDef[] = []
  function walk(g: ColGroup) {
    if (g.cols) result.push(...g.cols)
    if (g.subgroups) g.subgroups.forEach(walk)
  }
  groups.forEach(walk)
  return result
}
