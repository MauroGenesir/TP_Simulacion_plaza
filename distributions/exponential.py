"""Exponential distribution."""
import math
import numpy as np


def exp_negativa(media_min: float, rng: np.random.Generator) -> tuple[float, float]:
    """Generate exponential value: returns (value_in_min, rnd_used)."""
    rnd = rng.random()
    valor = -media_min * math.log(rnd)
    return round(valor, 4), round(rnd, 6)