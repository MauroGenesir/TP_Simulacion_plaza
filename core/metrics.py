from .state_vector import Estado


def calcular_metricas(estado: Estado) -> dict:
    """Calculate 8 system metrics."""
    n_ll = estado.total_llegaron
    n_cont = estado.total_contactados
    n_ent = estado.total_entrevistados

    return {
        "1. Total personas que pasaron por la plaza": n_ll,
        "2. Total personas contactadas": n_cont,
        "3. Total personas entrevistadas": n_ent,
        "4. % aceptación entrevista (sobre contactados)":
            round(n_ent / n_cont * 100, 2) if n_cont > 0 else 0,
        "5. % pérdida por contactos ocupados (se van)":
            round(estado.total_rechazados_contacto / n_ll * 100, 2) if n_ll > 0 else 0,
        "6. % pérdida por entrevistadores ocupados":
            round(estado.total_rechazados_entrevista / n_cont * 100, 2) if n_cont > 0 else 0,
        "7. Tiempo promedio de contacto (min)":
            round(estado.suma_tiempo_contacto_min / n_cont, 3) if n_cont > 0 else 0,
        "8. Tiempo promedio de entrevista (min)":
            round(estado.suma_tiempo_entrevista_min / n_ent, 3) if n_ent > 0 else 0,
    }