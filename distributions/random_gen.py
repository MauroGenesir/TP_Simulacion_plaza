"""Random number generation."""
import numpy as np


def bernoulli(p: float, rng: np.random.Generator) -> tuple[bool, float]:
    """Bernoulli trial: returns (success, rnd_used)."""
    rnd = rng.random()
    return rnd <= p, round(rnd, 6)