"""Entry point for the application."""
import sys
import json
import pandas as pd
from core.simulation import simular
from core.metrics import calcular_metricas
from runge_kutta.rk4 import rk4_a_minutos


def main():
    # Load configuration
    with open('config.json', 'r') as f:
        params = json.load(f)

    print("=" * 70)
    print("  SIMULACIÓN PLAZA - TP5 Grupo 24 - UTN FRC Simulación 4K2 2026")
    print("=" * 70)

    print("\n[PARÁMETROS]")
    for k, v in params.items():
        print(f"  {k}: {v}")

    print("\n[EJECUTANDO SIMULACIÓN...]")
    vector_estado, estado_final, tablas_rk4 = simular(params, seed=42)
    print(f"  Iteraciones ejecutadas: {estado_final.iteracion}")
    print(f"  Reloj final:            {round(estado_final.reloj, 4)} min")

    # State vector
    j = params["iter_desde"] - 1
    i = params["iter_cantidad"]
    ventana = vector_estado[j:j + i]

    print(f"\n[VECTOR DE ESTADO] Iteraciones {j+1} a {j+i}")
    df = pd.DataFrame(ventana)
    cols = [
        "iteracion", "reloj_min", "evento",
        "c1_estado", "c2_estado",
        "e1_estado", "e2_estado", "e3_estado", "e4_estado",
        "pid", "edad", "rnd_edad", "estado_persona",
        "min_llegada", "rnd_llegada",
        "acepto", "rnd_acepta",
        "t_rk4", "dur_contacto_min",
        "dur_entrevista_min", "rnd_entrevista",
        "rnd_vuelve", "rnd_retorno", "min_retorno",
        "acum_llegaron", "acum_contactados", "acum_entrevistados",
    ]
    cols = [c for c in cols if c in df.columns]
    pd.set_option("display.max_columns", None)
    pd.set_option("display.width", 300)
    pd.set_option("display.max_colwidth", 25)
    print(df[cols].to_string(index=False))

    # Final row
    print(f"\n[FILA FINAL]")
    fila = vector_estado[-1]
    for k in ["iteracion", "reloj_min", "evento",
              "c1_estado", "c2_estado",
              "e1_estado", "e2_estado", "e3_estado", "e4_estado",
              "acum_llegaron", "acum_contactados", "acum_entrevistados"]:
        if k in fila:
            print(f"  {k}: {fila[k]}")

    # RK4 tables
    print(f"\n[TABLAS RK4] ({len(tablas_rk4)} calculadas, mostrando primeras 3)")
    for trk in tablas_rk4[:3]:
        dur_min = rk4_a_minutos(trk.t_fin, params["seg_por_unidad_rk4"])
        print(f"\n  Persona={trk.persona_id} | E(0)={trk.edad} | t_fin={trk.t_fin} unidades = {dur_min} min")
        print(pd.DataFrame(trk.tabla).to_string(index=False))

    # Metrics
    print(f"\n[MÉTRICAS]")
    for nombre, valor in calcular_metricas(estado_final).items():
        print(f"  {nombre}: {valor}")

    print("\n" + "=" * 70)
    print("  Simulación finalizada.")
    print("=" * 70)

    # Optionally launch GUI
    if len(sys.argv) > 1 and sys.argv[1] == "--gui":
        from gui.main_window import main as gui_main
        gui_main()


if __name__ == "__main__":
    main()