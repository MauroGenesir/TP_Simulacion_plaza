"""Uniform distribution."""
import numpy as np


def uniforme(a: float, b: float, rng: np.random.Generator) -> tuple[float, float]:
    """Generate uniform value: returns (value, rnd_used)."""
    rnd = rng.random()
    valor = a + (b - a) * rnd
    return round(valor, 2), round(rnd, 6)