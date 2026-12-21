# CrimeVision AI — AI Crime Intelligence Portal

Interactive Python Streamlit web application for analyzing historical NCRB crime records (2000–2022), predicting future crime counts using **scikit-learn `LinearRegression`**, forecasting national trends, and mapping Indian state/UT hotspots on a **real India GeoJSON choropleth map**.

## Repository Structure

```text
.
├── .streamlit/
│   └── config.toml
├── assets/
├── data/
│   ├── 2000-22.xlsx
│   ├── Total IPC Crimes by State_UT(2011-2022).xlsx
│   ├── national_crime_2000_2022.csv
│   └── state_ipc_2011_2022.csv
├── models/
├── screenshots/
├── README.md
├── app_streamlit.py
├── convert_geojson.py
├── forecast_results.csv
├── india_states.geojson
├── requirements.txt
├── state_name_map.json
└── train_model.py
```

## Features

- **Demo Login Gate**: `admin` / `admin123`
- **Dashboard**: Total Crimes, Population, Crime Rate KPIs, National Crime Trend line chart, and Crime Distribution pie chart
- **AI Prediction**: State/UT crime prediction using `scikit-learn` `LinearRegression` with gauge chart, trend fit plot, annual slope, and R² score
- **Crime Analytics**: Interactive bar chart across murder, rape, robbery, theft, riots, hurt, and cheating
- **Forecasting**: National `LinearRegression` projections up to 10 years ahead
- **Heatmap**: Real India GeoJSON (`properties.ST_NM`, 36 States & UTs) choropleth map
- **Admin Panel**: CSV/XLSX upload, duplicate cleaning, statistics, missing value report, histogram visualization, and dataset export

## Run Locally

```bash
pip install -r requirements.txt
python train_model.py
streamlit run app_streamlit.py
```

## Deploy to Streamlit Community Cloud

1. Push this repository to GitHub.
2. Open [share.streamlit.io](https://share.streamlit.io/) and select this repository.
3. Set the **Main file path** to `app_streamlit.py`.
4. Click **Deploy**.
