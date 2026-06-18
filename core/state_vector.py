from typing import Optional
from .entities import Persona, Servidor, TablaRK4

class Estado:
    def __init__(self):
        self.reloj: float = 0.0
        self.iteracion: int = 0
        self.personas: dict = {}
        self.contactos: list = []
        self.entrevistadores: list = []
        self.tablas_rk4: list = []
        self.prox_llegada: float = 0.0
        self.retornos_pendientes: list = []
        self.total_llegaron: int = 0
        self.total_contactados: int = 0
        self.total_entrevistados: int = 0
        self.total_rechazados_contacto: int = 0
        self.total_vuelven: int = 0
        self.total_rechazados_entrevista: int = 0
        self.total_no_acepta: int = 0
        self.suma_tiempo_contacto_min: float = 0.0
        self.suma_tiempo_entrevista_min: float = 0.0
        self.suma_edad_entrevistados: float = 0.0
        self.cont_dias: int = 0


def crear_snapshot(estado: Estado, evento: str, persona_id: int = None, final: bool = False) -> dict:
    """Create a snapshot row of the system state."""
    row = {
        "iteracion": estado.iteracion,
        "reloj_min": round(estado.reloj, 4),
        "evento": evento,
    }

    for c in estado.contactos:
        row[f"c{c.id}_estado"] = "ocupado" if not c.libre else "libre"
        row[f"c{c.id}_persona"] = c.persona_actual if not c.libre else "-"
        row[f"c{c.id}_min_libre"] = round(c.min_libre, 4) if not c.libre else "-"

    for e in estado.entrevistadores:
        row[f"e{e.id}_estado"] = "ocupado" if not e.libre else "libre"
        row[f"e{e.id}_persona"] = e.persona_actual if not e.libre else "-"
        row[f"e{e.id}_min_libre"] = round(e.min_libre, 4) if not e.libre else "-"

    if persona_id and persona_id in estado.personas:
        p = estado.personas[persona_id]
        row["pid"] = p.id
        row["edad"] = p.edad
        row["rnd_edad"] = p.rnd_edad
        row["estado_persona"] = p.estado
        row["min_llegada"] = p.min_llegada
        row["rnd_llegada"] = p.rnd_llegada
        row["acepto"] = p.acepto_entrevista
        row["rnd_acepta"] = p.rnd_acepta
        row["rnd_vuelve"] = p.rnd_vuelve
        row["rnd_retorno"] = p.rnd_retorno
        row["min_retorno"] = p.min_retorno
        row["t_rk4"] = p.tiempo_contacto_rk4
        row["dur_contacto_min"] = p.duracion_contacto_min
        row["dur_entrevista_min"] = p.duracion_entrevista_min
        row["rnd_entrevista"] = p.rnd_entrevista
    else:
        for col in ["pid", "edad", "rnd_edad", "estado_persona", "min_llegada", "rnd_llegada",
                    "acepto", "rnd_acepta", "rnd_vuelve", "rnd_retorno", "min_retorno",
                    "t_rk4", "dur_contacto_min", "dur_entrevista_min", "rnd_entrevista"]:
            row[col] = "-"

    row["acum_llegaron"] = estado.total_llegaron
    row["acum_contactados"] = estado.total_contactados
    row["acum_entrevistados"] = estado.total_entrevistados

    return row

"""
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
"""