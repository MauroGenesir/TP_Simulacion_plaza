import type { Estado, Persona, Servidor, SimParams, SnapshotRow, TablaRK4, Metrics, SimResult } from "./types"
import { createRng, expNegativa, uniforme, bernoulli } from "./rng"
import { rk4HastaPositivo, rk4AMinutos } from "./rk4"
import { crearSnapshot } from "./snapshot"

// ── helpers ────────────────────────────────────────────────────────────────

function contactoLibre(estado: Estado): Servidor | undefined {
  return estado.contactos.find((c) => c.libre)
}

function entrevistadorLibre(estado: Estado): Servidor | undefined {
  return estado.entrevistadores.find((e) => e.libre)
}

function proximaLiberacion(estado: Estado): [number, string, number] {
  const candidatos: [number, string, number][] = []
  for (const c of estado.contactos) {
    if (!c.libre) candidatos.push([c.minLibre, "contacto", c.id])
  }
  for (const e of estado.entrevistadores) {
    if (!e.libre) candidatos.push([e.minLibre, "entrevistador", e.id])
  }
  if (candidatos.length === 0) return [Infinity, "", 0]
  return candidatos.reduce((a, b) => (a[0] < b[0] ? a : b))
}

function r4(v: number) {
  return Math.round(v * 10000) / 10000
}

// ── initializer ────────────────────────────────────────────────────────────

function inicializarEstado(params: SimParams, rng: () => number): Estado {
  const [interMin] = expNegativa(params.mediaInterarriboMin, rng)
  return {
    reloj: params.minInicio,
    iteracion: 0,
    personas: {},
    contactos: Array.from({ length: params.nContactos }, (_, i) => ({
      id: i + 1,
      tipo: "contacto" as const,
      libre: true,
      minLibre: 0,
    })),
    entrevistadores: Array.from({ length: params.nEntrevistadores }, (_, i) => ({
      id: i + 1,
      tipo: "entrevistador" as const,
      libre: true,
      minLibre: 0,
    })),
    tablasRk4: [],
    proxLlegada: params.minInicio + interMin,
    retornosPendientes: [],
    totalLlegaron: 0,
    totalContactados: 0,
    totalEntrevistados: 0,
    totalRechazadosContacto: 0,
    totalVuelven: 0,
    totalRechazadosEntrevista: 0,
    totalNoAcepta: 0,
    sumaTiempoContactoMin: 0,
    sumaTiempoEntrevistaMin: 0,
    sumaEdadEntrevistados: 0,
    contDias: 0,
  }
}

// ── main simulation ────────────────────────────────────────────────────────

export function simular(params: SimParams): SimResult {
  const rng = createRng(params.seed)
  const estado = inicializarEstado(params, rng)
  const vectorEstado: SnapshotRow[] = []
  let personaCounter = 0

  while (estado.iteracion < params.maxIteraciones) {
    estado.iteracion++

    const tLlegada = estado.proxLlegada
    const [tLib, tipoLib, idLib] = proximaLiberacion(estado)
    const tRetorno =
      estado.retornosPendientes.length > 0 ? estado.retornosPendientes[0][0] : Infinity

    if (tLlegada === Infinity && tLib === Infinity && tRetorno === Infinity) {
      estado.reloj = 0
      const [interMin] = expNegativa(params.mediaInterarriboMin, rng)
      estado.proxLlegada = r4(estado.reloj + interMin)
      continue
    }

    const tMin = Math.min(tLlegada, tLib, tRetorno)

    // ── EVENTO: RETORNO ──────────────────────────────────────────────────
    if (tMin === tRetorno && tRetorno <= tLlegada && tRetorno <= tLib) {
      if (estado.retornosPendientes.length === 0) continue
      estado.reloj = tRetorno
      const [, pidRet] = estado.retornosPendientes.shift()!
      const p = estado.personas[pidRet]

      if (estado.reloj >= params.minFin) {
        p.estado = "se_fue"
        vectorEstado.push(crearSnapshot(estado, "retorno_fuera_horario", p.id))
        continue
      }

      const contacto = contactoLibre(estado)
      let evento: string
      if (contacto) {
        const [tRk4, tablaRk] = rk4HastaPositivo(p.edad, params.rk4H)
        const durContactoMin = rk4AMinutos(tRk4, params.segPorUnidadRk4)

        estado.tablasRk4.push({ personaId: p.id, edad: p.edad, tabla: tablaRk, tFin: tRk4 })

        p.contactoAsignado = contacto.id
        p.minInicioContacto = r4(estado.reloj)
        p.minFinContacto = r4(estado.reloj + durContactoMin)
        p.tiempoContactoRk4 = tRk4
        p.duracionContactoMin = durContactoMin
        p.estado = "siendo_contactada"

        contacto.libre = false
        contacto.personaActual = p.id
        contacto.minLibre = p.minFinContacto

        estado.totalContactados++
        estado.sumaTiempoContactoMin += durContactoMin
        evento = "retorno_con_contacto"
      } else {
        p.estado = "se_fue"
        estado.totalRechazadosContacto++
        evento = "retorno_sin_contacto_libre"
      }

      vectorEstado.push(crearSnapshot(estado, evento, p.id))
      continue
    }

    // ── EVENTO: LLEGADA ──────────────────────────────────────────────────
    if (tLlegada <= tLib) {
      estado.reloj = tLlegada

      if (estado.reloj >= params.minFin) {
        estado.proxLlegada = Infinity
        vectorEstado.push(crearSnapshot(estado, "cierre_horario"))
        continue
      }

      personaCounter++
      const [edadVal, rndEdad] = uniforme(params.edadMin, params.edadMax, rng)
      const [interMin, rndLl] = expNegativa(params.mediaInterarriboMin, rng)

      const p: Persona = {
        id: personaCounter,
        minLlegada: r4(estado.reloj),
        edad: edadVal,
        rndLlegada: rndLl,
        rndEdad,
        estado: "llegando",
      }
      estado.personas[p.id] = p
      estado.totalLlegaron++
      estado.proxLlegada = r4(estado.reloj + interMin)

      const contacto = contactoLibre(estado)
      let evento: string
      if (contacto) {
        const [tRk4, tablaRk] = rk4HastaPositivo(edadVal, params.rk4H)
        const durContactoMin = rk4AMinutos(tRk4, params.segPorUnidadRk4)

        estado.tablasRk4.push({ personaId: p.id, edad: edadVal, tabla: tablaRk, tFin: tRk4 })

        p.contactoAsignado = contacto.id
        p.minInicioContacto = r4(estado.reloj)
        p.minFinContacto = r4(estado.reloj + durContactoMin)
        p.tiempoContactoRk4 = tRk4
        p.duracionContactoMin = durContactoMin
        p.estado = "siendo_contactada"

        contacto.libre = false
        contacto.personaActual = p.id
        contacto.minLibre = p.minFinContacto

        estado.totalContactados++
        estado.sumaTiempoContactoMin += durContactoMin
        evento = "llegada_con_contacto"
      } else {
        const [vuelve, rndV] = bernoulli(params.pVuelve, rng)
        p.rndVuelve = rndV
        if (vuelve) {
          const [retornoMin, rndRet] = expNegativa(params.mediaInterarriboMin, rng)
          p.rndRetorno = rndRet
          p.minRetorno = r4(estado.reloj + retornoMin)
          p.estado = "vuelve_despues"
          estado.retornosPendientes.push([p.minRetorno, p.id])
          estado.retornosPendientes.sort((a, b) => a[0] - b[0])
          estado.totalVuelven++
          evento = "llegada_pasa_de_largo_vuelve"
        } else {
          p.estado = "se_fue"
          estado.totalRechazadosContacto++
          evento = "llegada_pasa_de_largo"
        }
      }

      vectorEstado.push(crearSnapshot(estado, evento, p.id))
    } else {
      // ── EVENTO: FIN DE SERVICIO ────────────────────────────────────────
      estado.reloj = tLib
      let pid: number

      if (tipoLib === "contacto") {
        const servidor = estado.contactos.find((c) => c.id === idLib)!
        pid = servidor.personaActual!
        const p = estado.personas[pid]

        servidor.libre = true
        servidor.personaActual = undefined
        servidor.minLibre = 0

        const [acepta, rndA] = bernoulli(params.pAcepta, rng)
        p.aceptoEntrevista = acepta
        p.rndAcepta = rndA

        let evento: string
        if (acepta) {
          const entrev = entrevistadorLibre(estado)
          if (entrev) {
            const [durMin, rndEnt] = expNegativa(params.mediaEntrevistaMin, rng)
            p.entrevistadorAsignado = entrev.id
            p.minInicioEntrevista = r4(estado.reloj)
            p.minFinEntrevista = r4(estado.reloj + durMin)
            p.duracionEntrevistaMin = durMin
            p.rndEntrevista = rndEnt
            p.estado = "siendo_entrevistada"

            entrev.libre = false
            entrev.personaActual = p.id
            entrev.minLibre = p.minFinEntrevista

            estado.totalEntrevistados++
            estado.sumaTiempoEntrevistaMin += durMin
            estado.sumaEdadEntrevistados += p.edad
            evento = "fin_contacto_acepta_entrevista"
          } else {
            p.estado = "se_fue"
            estado.totalRechazadosEntrevista++
            evento = "fin_contacto_acepta_sin_lugar"
          }
        } else {
          p.estado = "se_fue"
          estado.totalNoAcepta++
          evento = "fin_contacto_no_acepta"
        }

        vectorEstado.push(crearSnapshot(estado, evento, pid))
      } else {
        const servidor = estado.entrevistadores.find((e) => e.id === idLib)!
        pid = servidor.personaActual!
        const p = estado.personas[pid]

        servidor.libre = true
        servidor.personaActual = undefined
        servidor.minLibre = 0
        p.estado = "se_fue"

        vectorEstado.push(crearSnapshot(estado, "fin_entrevista", pid))
      }
    }

    if (
      estado.reloj >= params.minFin &&
      estado.contactos.every((c) => c.libre) &&
      estado.entrevistadores.every((e) => e.libre)
    ) {
      estado.reloj = 0
      estado.contDias++
      const [interMin] = expNegativa(params.mediaInterarriboMin, rng)
      estado.proxLlegada = r4(estado.reloj + interMin)
    }
  }

  vectorEstado.push(crearSnapshot(estado, "FIN_SIMULACION"))

  const metrics: Metrics = calcularMetricas(estado)

  return { vectorEstado, estado, tablasRk4: estado.tablasRk4, metrics }
}

export function calcularMetricas(estado: Estado): Metrics {
  const nLl = estado.totalLlegaron
  const nCont = estado.totalContactados
  const nEnt = estado.totalEntrevistados

  return {
    totalPasaron: nLl,
    totalContactados: nCont,
    totalEntrevistados: nEnt,
    pctAceptacion: nCont > 0 ? Math.round((nEnt / nCont) * 10000) / 100 : 0,
    pctPerdidaContactoOcupado:
      nLl > 0
        ? Math.round((estado.totalRechazadosContacto / nLl) * 10000) / 100
        : 0,
    pctPerdidaEntrevistadorOcupado:
      nCont > 0
        ? Math.round((estado.totalRechazadosEntrevista / nCont) * 10000) / 100
        : 0,
    promedioTiempoContactoMin:
      nCont > 0
        ? Math.round((estado.sumaTiempoContactoMin / nCont) * 1000) / 1000
        : 0,
    promedioTiempoEntrevistaMin:
      nEnt > 0
        ? Math.round((estado.sumaTiempoEntrevistaMin / nEnt) * 1000) / 1000
        : 0,
  }
}
