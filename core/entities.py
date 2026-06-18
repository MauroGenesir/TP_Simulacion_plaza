from dataclasses import dataclass, field
from typing import Optional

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