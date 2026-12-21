from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression


def train_and_save_models() -> None:
    data_path = Path("data/state_ipc_2011_2022.csv")
    if data_path.exists():
        df_state = pd.read_csv(data_path)
    else:
        df_state = pd.read_excel("data/Total IPC Crimes by State_UT(2011-2022).xlsx")

    df_state.columns = df_state.columns.astype(str).str.strip()
    year_cols = [c for c in df_state.columns if c.isdigit()]
    years = np.array([int(c) for c in year_cols], dtype=float).reshape(-1, 1)

    state_models = {}
    forecast_rows = []

    for _, row in df_state.iterrows():
        state = str(row["States_UT"]).strip()
        y = np.array([float(row[c]) for c in year_cols], dtype=float)
        model = LinearRegression()
        model.fit(years, y)
        state_models[state] = model

        for yr in range(2023, 2031):
            pred = max(0.0, float(model.predict([[float(yr)]])[0]))
            forecast_rows.append({"State": state, "Year": yr, "Predicted": round(pred, 2)})

    Path("models").mkdir(exist_ok=True)
    joblib.dump(state_models, "models/state_linear_models.pkl")
    pd.DataFrame(forecast_rows).to_csv("forecast_results.csv", index=False)

    nat_path = Path("data/national_crime_2000_2022.csv")
    if nat_path.exists():
        df_nat = pd.read_csv(nat_path)
    else:
        df_nat = pd.read_excel("data/2000-22.xlsx")
        df_nat.columns = df_nat.columns.str.strip().str.lower().str.replace(" ", "_")

    X_nat = df_nat[["year"]].values.astype(float)
    y_nat = df_nat["total_cognizable_crimes_under_ipc"].values.astype(float)
    nat_model = LinearRegression().fit(X_nat, y_nat)
    joblib.dump(nat_model, "models/national_crime_model.pkl")

    print(f"Trained {len(state_models)} state LinearRegression models and saved forecast_results.csv")


if __name__ == "__main__":
    train_and_save_models()
