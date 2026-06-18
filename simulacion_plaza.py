"""
Simulación: PLAZA - TP5 Grupo 24
UTN FRC - Simulación 4K2 - 2026

Sistema: investigación de mercado en Plaza San Martín de Córdoba
- 90 personas/hora (exp. negativa) entre 10:00 y 16:00
- 2 contactos que abordan personas
- 4 entrevistadores
- Tiempo de contacto por RK4: dE/dt = (t^2 - E) * h^2

UNIDAD DE TIEMPO: minutos en todo el sistema
  - Reloj en minutos (0 = inicio de jornada = 10:00 hs)
  - Hora de inicio: 0 min
  - Hora de fin:    360 min (6 horas * 60)
"""

import numpy as np
import pandas as pd
from dataclasses import dataclass, field
from typing import Optional
import math

# ─────────────────────────────────────────────
# PARÁMETROS DEL SISTEMA (modificables)
# Todo en minutos salvo los parámetros de RK4
# ─────────────────────────────────────────────
PARAMS = {
    "media_interarribo_min": 60 / 90,   # 1/lambda = 1/90 hora = 0.6667 min
    "media_entrevista_min":  3,          # minutos (exp. neg.)
    "n_contactos":           2,
    "n_entrevistadores":     4,
    "p_acepta":              0.85,       # prob. acepta entrevista
    "p_vuelve":              0.25,       # prob. vuelve si contactos ocupados
    "edad_min":              20,
    "edad_max":              85,
    "min_inicio":            0,          # 0 min = 10:00 hs
    "min_fin":               360,        # 360 min = 16:00 hs
    "max_iteraciones":       100000,
    "rk4_h":                 1.0,        # paso RK4 (t=1 ≡ 8 seg)
    "seg_por_unidad_rk4":    8,          # segundos reales por unidad t
    # Parámetros de visualización
    "iter_desde":            1,          # j: desde qué iteración mostrar
    "iter_cantidad":         50,         # i: cuántas iteraciones mostrar
}

# ─────────────────────────────────────────────
# RK4: dE/dt = (t^2 - E) * h^2
# Integrar hasta que dE/dt > 0 (velocidad positiva)
# E(0) = edad del entrevistado
# Retorna (t_final, tabla_rk4)
# ─────────────────────────────────────────────
def f_ode(t: float, E: float, h: float) -> float:
    return (t**2 - E) * h**2

def rk4_hasta_positivo(edad: float, h: float = 1.0, max_steps: int = 500):
    """
    Integra dE/dt = (t^2 - E)*h^2 desde t=0 con E(0)=edad
    hasta que dE/dt se vuelva positiva.
    Devuelve (t_fin, tabla) donde t_fin es el tiempo en unidades RK4.
    """
    t = 0.0
    E = edad
    tabla = []

    for _ in range(max_steps):
        deriv = f_ode(t, E, h)
        tabla.append({
            "t":     round(t, 4),
            "E":     round(E, 4),
            "dE/dt": round(deriv, 4),
        })
        if deriv > 0 and t > 0:
            break

        k1 = f_ode(t,         E,             h)
        k2 = f_ode(t + h/2,   E + h/2 * k1, h)
        k3 = f_ode(t + h/2,   E + h/2 * k2, h)
        k4 = f_ode(t + h,     E + h   * k3, h)

        E = E + (h / 6) * (k1 + 2*k2 + 2*k3 + k4)
        t = round(t + h, 4)

    return t, tabla

def rk4_a_minutos(t_rk4: float, seg_por_unidad: float) -> float:
    """Convierte t en unidades RK4 a minutos reales."""
    return round((t_rk4 * seg_por_unidad) / 60, 6)

# ─────────────────────────────────────────────
# GENERADORES ALEATORIOS
# ─────────────────────────────────────────────
def exp_negativa(media_min: float, rng: np.random.Generator) -> tuple[float, float]:
    """Devuelve (valor_en_minutos, rnd_usado)"""
    rnd = rng.random()
    valor = -media_min * math.log(rnd)
    return round(valor, 4), round(rnd, 6)

def uniforme(a: float, b: float, rng: np.random.Generator) -> tuple[float, float]:
    """Devuelve (valor, rnd_usado)"""
    rnd = rng.random()
    valor = a + (b - a) * rnd
    return round(valor, 2), round(rnd, 6)

def bernoulli(p: float, rng: np.random.Generator) -> tuple[bool, float]:
    """Devuelve (exito, rnd_usado)"""
    rnd = rng.random()
    return rnd <= p, round(rnd, 6)

# ─────────────────────────────────────────────
# ENTIDADES
# ─────────────────────────────────────────────
@dataclass
class Persona:
    id: int
    min_llegada: float               # minutos desde inicio de jornada
    edad: float
    rnd_llegada: float
    rnd_edad: float
    estado: str = "llegando"         # llegando | siendo_contactada | siendo_entrevistada | se_fue | vuelve_despues
    min_inicio_contacto: Optional[float] = None
    min_fin_contacto: Optional[float] = None
    min_inicio_entrevista: Optional[float] = None
    min_fin_entrevista: Optional[float] = None
    contacto_asignado: Optional[int] = None
    entrevistador_asignado: Optional[int] = None
    acepto_entrevista: Optional[bool] = None
    rnd_acepta: Optional[float] = None
    tiempo_contacto_rk4: Optional[float] = None   # t_fin en unidades RK4
    duracion_contacto_min: Optional[float] = None # tiempo de contacto en minutos
    rnd_entrevista: Optional[float] = None
    duracion_entrevista_min: Optional[float] = None
    rnd_vuelve: Optional[float] = None
    rnd_retorno: Optional[float] = None
    min_retorno: Optional[float] = None           # minutos programados para volver


@dataclass
class Servidor:
    id: int
    tipo: str              # "contacto" | "entrevistador"
    libre: bool = True
    persona_actual: Optional[int] = None
    min_libre: float = 0.0  # minuto en que queda libre


@dataclass
class TablaRK4:
    persona_id: int
    edad: float
    tabla: list
    t_fin: float


# ─────────────────────────────────────────────
# ESTADO DEL SISTEMA
# ─────────────────────────────────────────────
@dataclass
class Estado:
    reloj: float = 0.0               # minutos desde inicio de jornada
    iteracion: int = 0
    personas: dict = field(default_factory=dict)
    contactos: list = field(default_factory=list)
    entrevistadores: list = field(default_factory=list)
    tablas_rk4: list = field(default_factory=list)
    prox_llegada: float = 0.0        # minutos
    retornos_pendientes: list = field(default_factory=list)  # [(min_retorno, persona_id)]
    # Métricas acumuladas
    total_llegaron: int = 0
    total_contactados: int = 0
    total_entrevistados: int = 0
    total_rechazados_contacto: int = 0
    total_vuelven: int = 0
    total_rechazados_entrevista: int = 0
    total_no_acepta: int = 0
    suma_tiempo_contacto_min: float = 0.0
    suma_tiempo_entrevista_min: float = 0.0
    suma_edad_entrevistados: float = 0.0
    cont_dias : int = 0


# ─────────────────────────────────────────────
# FUNCIONES AUXILIARES
# ─────────────────────────────────────────────
def contacto_libre(estado: Estado) -> Optional[Servidor]:
    for c in estado.contactos:
        if c.libre:
            return c
    return None

def entrevistador_libre(estado: Estado) -> Optional[Servidor]:
    for e in estado.entrevistadores:
        if e.libre:
            return e
    return None

def proxima_liberacion(estado: Estado) -> tuple[float, str, int]:
    candidatos = []
    for c in estado.contactos:
        if not c.libre:
            candidatos.append((c.min_libre, "contacto", c.id))
    for e in estado.entrevistadores:
        if not e.libre:
            candidatos.append((e.min_libre, "entrevistador", e.id))
    if not candidatos:
        return (float('inf'), "", 0)
    return min(candidatos, key=lambda x: x[0])


# ─────────────────────────────────────────────
# SIMULACIÓN PRINCIPAL
# ─────────────────────────────────────────────
def inicializar_estado(params: dict, rng: np.random.Generator) -> Estado:
    est = Estado()
    est.contactos      = [Servidor(id=i+1, tipo="contacto")       for i in range(params["n_contactos"])]
    est.entrevistadores= [Servidor(id=i+1, tipo="entrevistador")   for i in range(params["n_entrevistadores"])]
    est.reloj          = params["min_inicio"]

    inter_min, _ = exp_negativa(params["media_interarribo_min"], rng)
    est.prox_llegada = params["min_inicio"] + inter_min
    return est


def simular(params: dict, seed: int = 42) -> tuple[list, Estado, list]:
    rng    = np.random.default_rng(seed)
    estado = inicializar_estado(params, rng)

    vector_estado    = []
    persona_counter  = 0
    min_inicio       = params["min_inicio"]
    min_fin          = params["min_fin"]
    max_iter         = params["max_iteraciones"]

    while estado.iteracion < max_iter:
        if estado.iteracion == 99690:
            print("Reloj en la penultima iteracion: " + str(estado.reloj))
        estado.iteracion += 1

        t_llegada            = estado.prox_llegada
        t_lib, tipo_lib, id_lib = proxima_liberacion(estado)
        t_retorno            = estado.retornos_pendientes[0][0] if estado.retornos_pendientes else float('inf')

        if t_llegada == float('inf') and t_lib == float('inf') and t_retorno == float('inf'):
            estado.reloj = 0.0
            inter_min, rnd_ll  = exp_negativa(params["media_interarribo_min"], rng)
            estado.prox_llegada = round(estado.reloj + inter_min, 4)

        t_min = min(t_llegada, t_lib, t_retorno)

        # ── EVENTO: RETORNO ────────────────────────────────────────────────
        if t_min == t_retorno and t_retorno <= t_llegada and t_retorno <= t_lib:
            
            if len(estado.retornos_pendientes) > 0:
                estado.reloj = t_retorno
                _, pid_ret   = estado.retornos_pendientes.pop(0)
                p            = estado.personas[pid_ret]

            if estado.reloj >= min_fin:
                p.estado = "se_fue"
                vector_estado.append(snapshot(estado, "retorno_fuera_horario", persona_id=p.id))
                continue

            contacto = contacto_libre(estado)
            if contacto:
                t_rk4, tabla_rk      = rk4_hasta_positivo(p.edad, params["rk4_h"])
                dur_contacto_min     = rk4_a_minutos(t_rk4, params["seg_por_unidad_rk4"])

                estado.tablas_rk4.append(TablaRK4(persona_id=p.id, edad=p.edad, tabla=tabla_rk, t_fin=t_rk4))

                p.contacto_asignado    = contacto.id
                p.min_inicio_contacto  = round(estado.reloj, 4)
                p.min_fin_contacto     = round(estado.reloj + dur_contacto_min, 4)
                p.tiempo_contacto_rk4  = t_rk4
                p.duracion_contacto_min= dur_contacto_min
                p.estado               = "siendo_contactada"

                contacto.libre          = False
                contacto.persona_actual = p.id
                contacto.min_libre      = p.min_fin_contacto

                estado.total_contactados        += 1
                estado.suma_tiempo_contacto_min += dur_contacto_min
                evento = "retorno_con_contacto"
            else:
                p.estado = "se_fue"
                estado.total_rechazados_contacto += 1
                evento = "retorno_sin_contacto_libre"

            vector_estado.append(snapshot(estado, evento, persona_id=p.id))
            continue

        # ── EVENTO: LLEGADA ────────────────────────────────────────────────
        if t_llegada <= t_lib:
            estado.reloj = t_llegada

            if estado.reloj >= min_fin:
                estado.prox_llegada = float('inf')
                vector_estado.append(snapshot(estado, "cierre_horario"))
                continue

            persona_counter += 1
            edad_val, rnd_edad = uniforme(params["edad_min"], params["edad_max"], rng)
            inter_min, rnd_ll  = exp_negativa(params["media_interarribo_min"], rng)

            p = Persona(
                id=persona_counter,
                min_llegada=round(estado.reloj, 4),
                edad=edad_val,
                rnd_llegada=rnd_ll,
                rnd_edad=rnd_edad,
            )
            estado.personas[p.id] = p
            estado.total_llegaron += 1

            estado.prox_llegada = round(estado.reloj + inter_min, 4)

            contacto = contacto_libre(estado)
            if contacto:
                t_rk4, tabla_rk      = rk4_hasta_positivo(edad_val, params["rk4_h"])
                dur_contacto_min     = rk4_a_minutos(t_rk4, params["seg_por_unidad_rk4"])

                estado.tablas_rk4.append(TablaRK4(persona_id=p.id, edad=edad_val, tabla=tabla_rk, t_fin=t_rk4))

                p.contacto_asignado    = contacto.id
                p.min_inicio_contacto  = round(estado.reloj, 4)
                p.min_fin_contacto     = round(estado.reloj + dur_contacto_min, 4)
                p.tiempo_contacto_rk4  = t_rk4
                p.duracion_contacto_min= dur_contacto_min
                p.estado               = "siendo_contactada"

                contacto.libre          = False
                contacto.persona_actual = p.id
                contacto.min_libre      = p.min_fin_contacto

                estado.total_contactados        += 1
                estado.suma_tiempo_contacto_min += dur_contacto_min
                evento = "llegada_con_contacto"
            else:
                vuelve, rnd_v = bernoulli(params["p_vuelve"], rng)
                p.rnd_vuelve  = rnd_v
                if vuelve:
                    retorno_min, rnd_ret = exp_negativa(params["media_interarribo_min"], rng)
                    p.rnd_retorno  = rnd_ret
                    p.min_retorno  = round(estado.reloj + retorno_min, 4)
                    p.estado       = "vuelve_despues"
                    estado.retornos_pendientes.append((p.min_retorno, p.id))
                    estado.retornos_pendientes.sort(key=lambda x: x[0])
                    estado.total_vuelven += 1
                    evento = "llegada_pasa_de_largo_vuelve"
                else:
                    p.estado = "se_fue"
                    estado.total_rechazados_contacto += 1
                    evento = "llegada_pasa_de_largo"

            vector_estado.append(snapshot(estado, evento, persona_id=p.id))

        # ── EVENTO: FIN DE SERVICIO ────────────────────────────────────────
        else:
            estado.reloj = t_lib

            if tipo_lib == "contacto":
                servidor = next(c for c in estado.contactos if c.id == id_lib)
                pid      = servidor.persona_actual
                p        = estado.personas[pid]

                servidor.libre          = True
                servidor.persona_actual = None
                servidor.min_libre      = 0.0

                acepta, rnd_a       = bernoulli(params["p_acepta"], rng)
                p.acepto_entrevista = acepta
                p.rnd_acepta        = rnd_a

                if acepta:
                    entrev = entrevistador_libre(estado)
                    if entrev:
                        dur_min, rnd_ent = exp_negativa(params["media_entrevista_min"], rng)

                        p.entrevistador_asignado  = entrev.id
                        p.min_inicio_entrevista   = round(estado.reloj, 4)
                        p.min_fin_entrevista      = round(estado.reloj + dur_min, 4)
                        p.duracion_entrevista_min = dur_min
                        p.rnd_entrevista          = rnd_ent
                        p.estado                  = "siendo_entrevistada"

                        entrev.libre          = False
                        entrev.persona_actual = p.id
                        entrev.min_libre      = p.min_fin_entrevista

                        estado.total_entrevistados          += 1
                        estado.suma_tiempo_entrevista_min   += dur_min
                        estado.suma_edad_entrevistados      += p.edad
                        evento = "fin_contacto_acepta_entrevista"
                    else:
                        p.estado = "se_fue"
                        estado.total_rechazados_entrevista += 1
                        evento = "fin_contacto_acepta_sin_lugar"
                else:
                    p.estado = "se_fue"
                    estado.total_no_acepta += 1
                    evento = "fin_contacto_no_acepta"

            else:  # entrevistador
                servidor = next(e for e in estado.entrevistadores if e.id == id_lib)
                pid      = servidor.persona_actual
                p        = estado.personas[pid]

                servidor.libre          = True
                servidor.persona_actual = None
                servidor.min_libre      = 0.0

                p.estado = "se_fue"
                evento   = "fin_entrevista"

            vector_estado.append(snapshot(estado, evento, persona_id=pid))

        # Corte: pasó el horario y todos los contactos libres, esperar entrevistadores
        if estado.reloj >= min_fin and all(c.libre for c in estado.contactos):
            if all(e.libre for e in estado.entrevistadores):
                estado.reloj = 0.0
                estado.cont_dias += 1
                inter_min, rnd_ll  = exp_negativa(params["media_interarribo_min"], rng)
                estado.prox_llegada = round(estado.reloj + inter_min, 4)

    vector_estado.append(snapshot(estado, "FIN_SIMULACION", final=True))
    return vector_estado, estado, estado.tablas_rk4


# ─────────────────────────────────────────────
# SNAPSHOT (fila del vector de estado)
# ─────────────────────────────────────────────
def snapshot(estado: Estado, evento: str, persona_id: int = None, final: bool = False) -> dict:
    row = {
        "iteracion": estado.iteracion,
        "reloj_min": round(estado.reloj, 4),
        "evento":    evento,
    }

    for c in estado.contactos:
        row[f"c{c.id}_estado"]    = "ocupado" if not c.libre else "libre"
        row[f"c{c.id}_persona"]   = c.persona_actual if not c.libre else "-"
        row[f"c{c.id}_min_libre"] = round(c.min_libre, 4) if not c.libre else "-"

    for e in estado.entrevistadores:
        row[f"e{e.id}_estado"]    = "ocupado" if not e.libre else "libre"
        row[f"e{e.id}_persona"]   = e.persona_actual if not e.libre else "-"
        row[f"e{e.id}_min_libre"] = round(e.min_libre, 4) if not e.libre else "-"

    if persona_id and persona_id in estado.personas:
        p = estado.personas[persona_id]
        row["pid"]                  = p.id
        row["edad"]                 = p.edad
        row["rnd_edad"]             = p.rnd_edad
        row["estado_persona"]       = p.estado
        row["min_llegada"]          = p.min_llegada
        row["rnd_llegada"]          = p.rnd_llegada
        row["acepto"]               = p.acepto_entrevista
        row["rnd_acepta"]           = p.rnd_acepta
        row["rnd_vuelve"]           = p.rnd_vuelve
        row["rnd_retorno"]          = p.rnd_retorno
        row["min_retorno"]          = p.min_retorno
        row["t_rk4"]                = p.tiempo_contacto_rk4
        row["dur_contacto_min"]     = p.duracion_contacto_min
        row["dur_entrevista_min"]   = p.duracion_entrevista_min
        row["rnd_entrevista"]       = p.rnd_entrevista
    else:
        for col in ["pid","edad","rnd_edad","estado_persona","min_llegada","rnd_llegada",
                    "acepto","rnd_acepta","rnd_vuelve","rnd_retorno","min_retorno",
                    "t_rk4","dur_contacto_min","dur_entrevista_min","rnd_entrevista"]:
            row[col] = "-"

    row["acum_llegaron"]      = estado.total_llegaron
    row["acum_contactados"]   = estado.total_contactados
    row["acum_entrevistados"] = estado.total_entrevistados

    return row


# ─────────────────────────────────────────────
# MÉTRICAS (8 estadísticas)
# ─────────────────────────────────────────────
def calcular_metricas(estado: Estado) -> dict:
    n_ll   = estado.total_llegaron
    n_cont = estado.total_contactados
    n_ent  = estado.total_entrevistados

    return {
        "1. Total personas que pasaron por la plaza":       n_ll,
        "2. Total personas contactadas":                    n_cont,
        "3. Total personas entrevistadas":                  n_ent,
        "4. % aceptación entrevista (sobre contactados)":
            round(n_ent / n_cont * 100, 2) if n_cont > 0 else 0,
        "5. % pérdida por contactos ocupados (se van)":
            round(estado.total_rechazados_contacto / n_ll * 100, 2) if n_ll > 0 else 0,
        "6. % pérdida por entrevistadores ocupados":
            round(estado.total_rechazados_entrevista / n_cont * 100, 2) if n_cont > 0 else 0,
        "7. Tiempo promedio de contacto (min)":
            round(estado.suma_tiempo_contacto_min / n_cont, 3) if n_cont > 0 else 0,
        "8. Tiempo promedio de entrevista (min)":
            round(estado.suma_tiempo_entrevista_min / n_ent, 3) if n_ent > 0 else 0,
        "9. Cantidad de días":
            estado.cont_dias,
    }


# ─────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────
def main():
    print("=" * 70)
    print("  SIMULACIÓN PLAZA - TP5 Grupo 24 - UTN FRC Simulación 4K2 2026")
    print("=" * 70)

    print("\n[PARÁMETROS]")
    for k, v in PARAMS.items():
        print(f"  {k}: {v}")

    print("\n[EJECUTANDO SIMULACIÓN...]")
    vector_estado, estado_final, tablas_rk4 = simular(PARAMS, seed=42)
    print(f"  Iteraciones ejecutadas: {estado_final.iteracion}")
    print(f"  Reloj final:            {round(estado_final.reloj, 4)} min")

    # ── Vector de estado ──────────────────────────────────────────────────
    j       = PARAMS["iter_desde"] - 1
    i       = PARAMS["iter_cantidad"]
    ventana = vector_estado[j : j + i]

    print(f"\n[VECTOR DE ESTADO] Iteraciones {j+1} a {j+i}")
    df = pd.DataFrame(ventana)
    cols = [
        "iteracion", "reloj_min", "evento",
        "c1_estado", "c2_estado",
        "e1_estado", "e2_estado", "e3_estado", "e4_estado",
        "pid", "edad", "rnd_edad", "estado_persona",
        "min_llegada", "rnd_llegada",
        "acepto", "rnd_acepta",
        "t_rk4", "dur_contacto_min",
        "dur_entrevista_min", "rnd_entrevista",
        "rnd_vuelve", "rnd_retorno", "min_retorno",
        "acum_llegaron", "acum_contactados", "acum_entrevistados",
    ]
    cols = [c for c in cols if c in df.columns]
    pd.set_option("display.max_columns", None)
    pd.set_option("display.width", 300)
    pd.set_option("display.max_colwidth", 25)
    print(df[cols].to_string(index=False))

    # ── Fila final ────────────────────────────────────────────────────────
    print(f"\n[FILA FINAL]")
    fila = vector_estado[-1]
    for k in ["iteracion","reloj_min","evento",
              "c1_estado","c2_estado",
              "e1_estado","e2_estado","e3_estado","e4_estado",
              "acum_llegaron","acum_contactados","acum_entrevistados"]:
        if k in fila:
            print(f"  {k}: {fila[k]}")

    # ── Tablas RK4 ────────────────────────────────────────────────────────
    print(f"\n[TABLAS RK4] ({len(tablas_rk4)} calculadas, mostrando primeras 3)")
    for trk in tablas_rk4[:3]:
        dur_min = rk4_a_minutos(trk.t_fin, PARAMS["seg_por_unidad_rk4"])
        print(f"\n  Persona={trk.persona_id} | E(0)={trk.edad} | t_fin={trk.t_fin} unidades = {dur_min} min")
        print(pd.DataFrame(trk.tabla).to_string(index=False))

    # ── Métricas ──────────────────────────────────────────────────────────
    print(f"\n[MÉTRICAS]")
    for nombre, valor in calcular_metricas(estado_final).items():
        print(f"  {nombre}: {valor}")

    print("\n" + "=" * 70)
    print("  Simulación finalizada.")
    print("=" * 70)


if __name__ == "__main__":
    main()
