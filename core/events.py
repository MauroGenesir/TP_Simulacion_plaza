from .state_vector import Estado

def contacto_libre(estado: Estado) -> Optional[Servidor]:
    for c in estado.contactos:
        if c.libre:
            return c
    return None

def entrevistador_libre(estado: Estado) -> Optional[Servidor]:
    for e in estado.entrevistadores:
        if e.libre:
            return e
    return None

def proxima_liberacion(estado: Estado) -> tuple[float, str, int]:
    candidatos = []
    for c in estado.contactos:
        if not c.libre:
            candidatos.append((c.min_libre, "contacto", c.id))
    for e in estado.entrevistadores:
        if not e.libre:
            candidatos.append((e.min_libre, "entrevistador", e.id))
    if not candidatos:
        return (float('inf'), "", 0)
    return min(candidatos, key=lambda x: x[0])