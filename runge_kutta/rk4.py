"""RK4 ODE solver."""
from typing import Tuple, List, Dict


def f_ode(t: float, E: float, h: float) -> float:
    """ODE: dE/dt = (t^2 - E) * h^2."""
    return (t**2 - E) * h**2


def rk4_hasta_positivo(edad: float, h: float = 1.0, max_steps: int = 500) -> Tuple[float, List[Dict]]:
    """
    Integrate ODE until dE/dt becomes positive.
    Returns (t_fin, tabla).
    """
    t = 0.0
    E = edad
    tabla = []

    for _ in range(max_steps):
        deriv = f_ode(t, E, h)
        tabla.append({
            "t": round(t, 4),
            "E": round(E, 4),
            "K1": round(k1, 4),
            "K2": round(k2, 4),
            "K3": round(k3, 4),
            "K4": round(k4, 4),
            "dE/dt": round(deriv, 4),
        })
        if deriv > 0 and t > 0:
            break

        k1 = f_ode(t, E, h)
        k2 = f_ode(t + h/2, E + h/2 * k1, h)
        k3 = f_ode(t + h/2, E + h/2 * k2, h)
        k4 = f_ode(t + h, E + h * k3, h)

        E = E + (h / 6) * (k1 + 2*k2 + 2*k3 + k4)
        t = round(t + h, 4)

    return t, tabla


def rk4_a_minutos(t_rk4: float, seg_por_unidad: float) -> float:
    """Convert RK4 time units to minutes."""
    return round((t_rk4 * seg_por_unidad) / 60, 6)

"""
# ─────────────────────────────────────────────
# RK4: dE/dt = (t^2 - E) * h^2
# Integrar hasta que dE/dt > 0 (velocidad positiva)
# E(0) = edad del entrevistado
# Retorna (t_final, tabla_rk4)
# ─────────────────────────────────────────────
def f_ode(t: float, E: float, h: float) -> float:
    return (t**2 - E) * h**2

def rk4_hasta_positivo(edad: float, h: float = 1.0, max_steps: int = 500):
    
    Integra dE/dt = (t^2 - E)*h^2 desde t=0 con E(0)=edad
    hasta que dE/dt se vuelva positiva.
    Devuelve (t_fin, tabla) donde t_fin es el tiempo en unidades RK4.
    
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
    Convierte t en unidades RK4 a minutos reales.
    return round((t_rk4 * seg_por_unidad) / 60, 6)
"""