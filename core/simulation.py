import numpy as np
from .entities import Persona, Servidor, TablaRK4
from .state_vector import Estado, crear_snapshot
from .events import contacto_libre, entrevistador_libre, proxima_liberacion
from .metrics import calcular_metricas
from runge_kutta.rk4 import *
#from runge_kutta import hasta_positivo, rk4_a_minutos
from distributions.exponential import exp_negativa
from distributions.uniform import uniforme
from distributions.random_gen import bernoulli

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
                vector_estado.append(crear_snapshot(estado, "retorno_fuera_horario", persona_id=p.id))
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

            vector_estado.append(crear_snapshot(estado, evento, persona_id=p.id))
            continue

        # ── EVENTO: LLEGADA ────────────────────────────────────────────────
        if t_llegada <= t_lib:
            estado.reloj = t_llegada

            if estado.reloj >= min_fin:
                estado.prox_llegada = float('inf')
                vector_estado.append(crear_snapshot(estado, "cierre_horario"))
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

            vector_estado.append(crear_snapshot(estado, evento, persona_id=p.id))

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

            vector_estado.append(crear_snapshot(estado, evento, persona_id=pid))

        # Corte: pasó el horario y todos los contactos libres, esperar entrevistadores
        if estado.reloj >= min_fin and all(c.libre for c in estado.contactos):
            if all(e.libre for e in estado.entrevistadores):
                estado.reloj = 0.0
                estado.cont_dias += 1
                inter_min, rnd_ll  = exp_negativa(params["media_interarribo_min"], rng)
                estado.prox_llegada = round(estado.reloj + inter_min, 4)

    vector_estado.append(crear_snapshot(estado, "FIN_SIMULACION", final=True))
    return vector_estado, estado, estado.tablas_rk4