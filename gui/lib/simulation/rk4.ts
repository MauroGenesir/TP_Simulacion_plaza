import type { TablaRK4Entry } from "./types"

/** ODE: dE/dt = (t^2 - E) * h^2 */
function fOde(t: number, E: number, h: number): number {
  return (t * t - E) * h * h
}

/**
 * Integrate ODE until dE/dt becomes positive.
 * Returns [t_fin, tabla].
 */
export function rk4HastaPositivo(
  edad: number,
  h: number = 1.0,
  maxSteps: number = 500
): [number, TablaRK4Entry[]] {
  let t = 0.0
  let E = edad
  const tabla: TablaRK4Entry[] = []

  for (let i = 0; i < maxSteps; i++) {
    const k1 = fOde(t, E, h)
    const k2 = fOde(t + h / 2, E + (h / 2) * k1, h)
    const k3 = fOde(t + h / 2, E + (h / 2) * k2, h)
    const k4 = fOde(t + h, E + h * k3, h)
    const deriv = k1

    tabla.push({
      t: round4(t),
      E: round4(E),
      K1: round4(k1),
      K2: round4(k2),
      K3: round4(k3),
      K4: round4(k4),
      "dE/dt": round4(deriv),
    })

    if (deriv > 0 && t > 0) break

    E = E + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
    t = round4(t + h)
  }

  return [t, tabla]
}

/** Convert RK4 time units to minutes */
export function rk4AMinutos(tRk4: number, segPorUnidad: number): number {
  return round6((tRk4 * segPorUnidad) / 60)
}

function round4(v: number) {
  return Math.round(v * 10000) / 10000
}
function round6(v: number) {
  return Math.round(v * 1000000) / 1000000
}
