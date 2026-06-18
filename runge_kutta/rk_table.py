import pandas as pd
from typing import List, Dict


def formatear_tabla_rk4(tabla: List[Dict]) -> pd.DataFrame:
    """Format RK4 table as DataFrame."""
    return pd.DataFrame(tabla)