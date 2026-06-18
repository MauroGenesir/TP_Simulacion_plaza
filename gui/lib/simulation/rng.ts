/**
 * Seeded pseudo-random number generator (Mulberry32).
 * Returns values in [0, 1).
 */
export function createRng(seed: number) {
  let s = seed >>> 0
  return function next(): number {
    s |= 0
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Exponential distribution: -mean * ln(U) */
export function expNegativa(media: number, rng: () => number): [number, number] {
  const u = rng()
  const val = -media * Math.log(u === 0 ? 1e-15 : u)
  return [val, u]
}

/** Uniform distribution in [min, max] */
export function uniforme(min: number, max: number, rng: () => number): [number, number] {
  const u = rng()
  return [Math.round(min + (max - min) * u), u]
}

/** Bernoulli: returns true with probability p */
export function bernoulli(p: number, rng: () => number): [boolean, number] {
  const u = rng()
  return [u < p, u]
}
