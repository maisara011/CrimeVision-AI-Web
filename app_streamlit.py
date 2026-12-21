import json
from pathlib import Path

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st
from sklearn.linear_model import LinearRegression

# ---------------------------------------------------------------------------
# PAGE CONFIG
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="CrimeVision AI",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ---------------------------------------------------------------------------
# LOGIN SYSTEM
# ---------------------------------------------------------------------------
if "logged_in" not in st.session_state:
    st.session_state.logged_in = False

if not st.session_state.logged_in:
    st.markdown(
        """
    <style>
    .stApp { background: #09090B; color: #FFFFFF; }
    .login-title { font-size: 48px; font-weight: 800; color: #FFFFFF; text-align: center; margin-bottom: 8px; }
    .login-subtitle { color: #A1A1AA; text-align: center; font-size: 17px; margin-bottom: 30px; }
    .stButton > button {
        width: 100%; background: #7C3AED; color: #FFFFFF; border: none;
        border-radius: 999px; padding: 12px; font-size: 16px; font-weight: 600;
    }
    .stButton > button:hover { background: #8B5CF6; }
    </style>
    """,
        unsafe_allow_html=True,
    )

    _, center, _ = st.columns([1, 1.2, 1])
    with center:
        st.markdown("<h1 class='login-title'>CrimeVision AI</h1>", unsafe_allow_html=True)
        st.markdown(
            "<p class='login-subtitle'>Welcome back. Sign in to continue.</p>",
            unsafe_allow_html=True,
        )

        username = st.text_input("Username", placeholder="Enter username")
        password = st.text_input("Password", type="password", placeholder="Enter password")

        if st.button("Launch Platform"):
            if username == "admin" and password == "admin123":
                st.session_state.logged_in = True
                st.rerun()
            else:
                st.error("Invalid Username or Password")

        st.markdown(
            """
        <div style="margin-top:26px;padding:18px;border-radius:16px;background:rgba(139,92,246,0.08);border:1px solid rgba(139,92,246,0.25);">
            <h4 style="margin:0 0 10px 0;color:#C084FC;">Demo Access</h4>
            <p style="margin:6px 0;color:#E5E7EB;"><strong>Username:</strong> admin</p>
            <p style="margin:6px 0;color:#E5E7EB;"><strong>Password:</strong> admin123</p>
            <hr style="border:0;border-top:1px solid rgba(255,255,255,0.08);margin:14px 0;">
            <p style="margin:0;font-size:14px;color:#A1A1AA;">
                Explore Dashboard, AI Prediction, Crime Analytics, Forecasting, Heatmap, and Admin Panel.
            </p>
        </div>
        """,
            unsafe_allow_html=True,
        )
    st.stop()

# ---------------------------------------------------------------------------
# MAIN THEME
# ---------------------------------------------------------------------------
st.markdown(
    """
<style>
.stApp { background: #0B1120; color: #F8FAFC; }
section[data-testid="stSidebar"] { background: #111827; border-right: 1px solid #1F2937; }
.kpi-card {
    background: linear-gradient(135deg, #1E293B, #111827);
    border: 1px solid #334155;
    border-radius: 16px;
    padding: 22px;
    text-align: center;
}
.kpi-title { color: #D8B4FE; font-size: 16px; margin-bottom: 8px; }
.kpi-value { color: #FFFFFF; font-size: 32px; font-weight: 800; font-variant-numeric: tabular-nums; }
.stButton > button {
    background: linear-gradient(135deg, #7C3AED, #A855F7);
    color: #FFFFFF; border: none; border-radius: 12px; padding: 0.65rem 1.4rem; font-weight: 700;
}
.stButton > button:hover { background: linear-gradient(135deg, #8B5CF6, #C084FC); }
</style>
""",
    unsafe_allow_html=True,
)


# ---------------------------------------------------------------------------
# LOAD LOCAL REPOSITORY DATA & REAL INDIA GEOJSON
# ---------------------------------------------------------------------------
@st.cache_data
def load_national_data() -> pd.DataFrame:
    csv_path = Path("data/national_crime_2000_2022.csv")
    if csv_path.exists():
        df = pd.read_csv(csv_path)
    else:
        df = pd.read_excel("data/2000-22.xlsx")
    df.columns = df.columns.astype(str).str.strip().str.lower().str.replace(" ", "_")
    return df


@st.cache_data
def load_state_data() -> pd.DataFrame:
    csv_path = Path("data/state_ipc_2011_2022.csv")
    if csv_path.exists():
        df = pd.read_csv(csv_path)
    else:
        df = pd.read_excel("data/Total IPC Crimes by State_UT(2011-2022).xlsx")
    df.columns = df.columns.astype(str).str.strip()
    return df


@st.cache_data
def load_geo_and_mapping():
    geo = json.loads(Path("india_states.geojson").read_text(encoding="utf-8"))
    map_file = Path("state_name_map.json")
    state_map = json.loads(map_file.read_text(encoding="utf-8")) if map_file.exists() else {}
    return geo, state_map


df_nat = load_national_data()
state_df = load_state_data()
india_geo, state_name_map = load_geo_and_mapping()
year_cols = [c for c in state_df.columns if str(c).isdigit()]

# ---------------------------------------------------------------------------
# SIDEBAR & HEADER
# ---------------------------------------------------------------------------
with st.sidebar:
    st.markdown("## 🛡️ AI Crime Portal")
    st.caption("Crime Intelligence System")
    st.divider()
    module = st.radio(
        "Navigation",
        [
            "Dashboard",
            "AI Prediction",
            "Crime Analytics",
            "Forecasting",
            "Heatmap",
            "Admin Panel",
        ],
        label_visibility="collapsed",
    )
    st.divider()
    if st.button("Logout", use_container_width=True):
        st.session_state.logged_in = False
        st.rerun()

st.title("AI Crime Intelligence Portal")

# ---------------------------------------------------------------------------
# 1. DASHBOARD
# ---------------------------------------------------------------------------
if module == "Dashboard":
    latest_year = int(df_nat["year"].max())
    latest = df_nat[df_nat["year"] == latest_year].iloc[0]

    total_crimes = int(latest["total_cognizable_crimes_under_ipc"])
    population = int(latest["population"])
    crime_rate = float(latest["total_crimes_per_million"])

    c1, c2, c3 = st.columns(3)
    with c1:
        st.markdown(
            f'<div class="kpi-card"><div class="kpi-title">Total Crimes ({latest_year})</div>'
            f'<div class="kpi-value">{total_crimes:,}</div></div>',
            unsafe_allow_html=True,
        )
    with c2:
        st.markdown(
            f'<div class="kpi-card"><div class="kpi-title">Population ({latest_year})</div>'
            f'<div class="kpi-value">{population:,}</div></div>',
            unsafe_allow_html=True,
        )
    with c3:
        st.markdown(
            f'<div class="kpi-card"><div class="kpi-title">Crime Rate</div>'
            f'<div class="kpi-value">{crime_rate:.2f}</div></div>',
            unsafe_allow_html=True,
        )

    st.divider()

    trend_fig = px.line(
        df_nat,
        x="year",
        y="total_cognizable_crimes_under_ipc",
        markers=True,
        title="National Crime Trend",
    )
    trend_fig.update_layout(height=480, paper_bgcolor="#0B1120", plot_bgcolor="#0B1120", font_color="white")
    st.plotly_chart(trend_fig, use_container_width=True)

    st.divider()

    pie_df = pd.DataFrame(
        {
            "Crime": ["Murder", "Rape", "Robbery", "Theft", "Riots"],
            "Count": [
                int(df_nat["murder"].sum()),
                int(df_nat["rape"].sum()),
                int(df_nat["robbery"].sum()),
                int(df_nat["theft"].sum()),
                int(df_nat["riots"].sum()),
            ],
        }
    )
    pie_fig = px.pie(pie_df, names="Crime", values="Count", title="Crime Distribution")
    pie_fig.update_layout(height=480, paper_bgcolor="#0B1120", font_color="white")
    st.plotly_chart(pie_fig, use_container_width=True)

# ---------------------------------------------------------------------------
# 2. AI PREDICTION (scikit-learn LinearRegression)
# ---------------------------------------------------------------------------
elif module == "AI Prediction":
    st.subheader("State Crime Prediction (Linear Regression)")

    states = sorted(state_df["States_UT"].dropna().unique().tolist())
    state = st.selectbox("Select State", states)
    target_year = st.slider("Select Future Year", 2023, 2035, 2026)

    if st.button("Predict Crimes"):
        row = state_df[state_df["States_UT"] == state].iloc[0]
        X = np.array([int(y) for y in year_cols], dtype=float).reshape(-1, 1)
        y = np.array([float(row[c]) for c in year_cols], dtype=float)

        model = LinearRegression().fit(X, y)
        predicted = max(0, int(round(model.predict([[float(target_year)]])[0])))
        r2 = float(model.score(X, y))
        slope = float(model.coef_[0])

        if predicted < 100_000:
            risk, color = "Low", "#22C55E"
        elif predicted < 500_000:
            risk, color = "Medium", "#F59E0B"
        else:
            risk, color = "High", "#EF4444"

        m1, m2, m3, m4 = st.columns(4)
        m1.metric(f"Predicted ({target_year})", f"{predicted:,}")
        m2.metric("Risk Level", risk)
        m3.metric("Annual Slope", f"{slope:+,.0f} / yr")
        m4.metric("R² Score", f"{r2:.3f}")

        left, right = st.columns(2)
        with left:
            gauge = go.Figure(
                go.Indicator(
                    mode="gauge+number",
                    value=predicted,
                    title={"text": f"{state} Crime Forecast"},
                    gauge={"axis": {"range": [0, max(1000, predicted * 1.5)]}, "bar": {"color": color}},
                )
            )
            gauge.update_layout(height=420, paper_bgcolor="#0B1120", font_color="white")
            st.plotly_chart(gauge, use_container_width=True)

        with right:
            all_years = list(range(int(year_cols[0]), target_year + 1))
            fit_line = [max(0.0, float(model.predict([[float(yr)]])[0])) for yr in all_years]
            fig_fit = go.Figure()
            fig_fit.add_trace(
                go.Scatter(x=[int(c) for c in year_cols], y=y, mode="markers+lines", name="Historical")
            )
            fig_fit.add_trace(
                go.Scatter(x=all_years, y=fit_line, mode="lines", name="LinearRegression Fit", line=dict(dash="dash"))
            )
            fig_fit.add_trace(
                go.Scatter(x=[target_year], y=[predicted], mode="markers", name=f"Prediction ({target_year})", marker=dict(size=13, color=color))
            )
            fig_fit.update_layout(
                title=f"{state} Trend & Linear Projection",
                height=420,
                paper_bgcolor="#0B1120",
                plot_bgcolor="#0B1120",
                font_color="white",
            )
            st.plotly_chart(fig_fit, use_container_width=True)

        st.warning(f"{state} is predicted to have {risk.lower()} crime risk in {target_year}.")

# ---------------------------------------------------------------------------
# 3. CRIME ANALYTICS
# ---------------------------------------------------------------------------
elif module == "Crime Analytics":
    st.subheader("Crime Analytics")

    crimes = ["murder", "rape", "robbery", "theft", "riots", "hurt", "cheating"]
    selected = st.selectbox("Select Crime Type", crimes)

    fig = px.bar(
        df_nat,
        x="year",
        y=selected,
        color=selected,
        color_continuous_scale="Plasma",
        title=f"{selected.title()} Trend",
    )
    fig.update_layout(height=540, paper_bgcolor="#0B1120", plot_bgcolor="#0B1120", font_color="white")
    st.plotly_chart(fig, use_container_width=True)

# ---------------------------------------------------------------------------
# 4. FORECASTING (scikit-learn LinearRegression)
# ---------------------------------------------------------------------------
elif module == "Forecasting":
    st.subheader("Crime Forecasting (Linear Regression)")

    crime = st.selectbox("Select Crime Type", ["murder", "rape", "robbery", "theft"])
    years_future = st.slider("Forecast Years", 1, 10, 5)

    X_nat = df_nat[["year"]].values.astype(float)
    y_nat = df_nat[crime].values.astype(float)
    model = LinearRegression().fit(X_nat, y_nat)

    last_year = int(df_nat["year"].max())
    future_years = list(range(last_year + 1, last_year + years_future + 1))
    future_vals = [max(0.0, float(model.predict([[float(yr)]])[0])) for yr in future_years]

    fc_fig = go.Figure()
    fc_fig.add_trace(go.Scatter(x=df_nat["year"], y=y_nat, mode="lines+markers", name="Historical"))
    fc_fig.add_trace(
        go.Scatter(
            x=[last_year] + future_years,
            y=[float(y_nat[-1])] + future_vals,
            mode="lines+markers",
            name="Forecast (LinearRegression)",
            line=dict(color="#EF553B", dash="dash"),
        )
    )
    fc_fig.update_layout(
        title=f"{crime.title()} Forecast (R² = {model.score(X_nat, y_nat):.3f})",
        height=540,
        paper_bgcolor="#0B1120",
        plot_bgcolor="#0B1120",
        font_color="white",
    )
    st.plotly_chart(fc_fig, use_container_width=True)

# ---------------------------------------------------------------------------
# 5. HEATMAP (Real India GeoJSON Choropleth)
# ---------------------------------------------------------------------------
elif module == "Heatmap":
    st.subheader("India Crime Hotspot Map")

    selected_year = st.selectbox("Select Year", list(reversed(year_cols)))

    map_df = state_df[["States_UT", selected_year]].copy()
    map_df.columns = ["State", "Crime"]
    map_df["GeoState"] = map_df["State"].replace(state_name_map)

    fig = px.choropleth(
        map_df,
        geojson=india_geo,
        featureidkey="properties.ST_NM",
        locations="GeoState",
        color="Crime",
        color_continuous_scale=["#fff5f0", "#fcbba1", "#fb6a4a", "#cb181d", "#67000d"],
        hover_name="State",
        hover_data={"Crime": ":,.0f", "GeoState": False},
    )
    fig.update_geos(fitbounds="locations", visible=False, bgcolor="#0B1120")
    fig.update_layout(
        paper_bgcolor="#0B1120",
        plot_bgcolor="#0B1120",
        font_color="white",
        height=700,
        margin=dict(l=0, r=0, t=20, b=0),
        coloraxis_colorbar=dict(title="Total Crime Cases"),
    )
    st.plotly_chart(fig, use_container_width=True)

    st.caption(
        "Note: This visualization uses NCRB state-wise crime statistics with real Indian state "
        "boundary GeoJSON data (properties.ST_NM)."
    )

# ---------------------------------------------------------------------------
# 6. ADMIN PANEL
# ---------------------------------------------------------------------------
elif module == "Admin Panel":
    st.subheader("AI Data Ingestion System")
    st.markdown("Upload new NCRB crime datasets (`.csv` or `.xlsx`) for preview, cleanup, and export.")
    st.divider()

    uploaded_file = st.file_uploader("Upload Crime Dataset", type=["csv", "xlsx"])
    if uploaded_file is not None:
        c1, c2, c3 = st.columns(3)
        c1.info(f"Filename: {uploaded_file.name}")
        c2.info(f"Type: {uploaded_file.type}")
        c3.info(f"Size: {round(uploaded_file.size / 1024, 2)} KB")

        new_df = (
            pd.read_csv(uploaded_file)
            if uploaded_file.name.endswith(".csv")
            else pd.read_excel(uploaded_file)
        )
        new_df.columns = new_df.columns.astype(str).str.strip().str.lower().str.replace(" ", "_")

        before_rows = len(new_df)
        new_df.drop_duplicates(inplace=True)
        removed = before_rows - len(new_df)

        tab1, tab2, tab3, tab4 = st.tabs(
            ["Dataset Preview", "Statistics", "Missing Values", "Visualization"]
        )
        with tab1:
            st.dataframe(new_df.head(20), use_container_width=True)
            st.success(f"Removed {removed} duplicate rows")
        with tab2:
            st.dataframe(new_df.describe(), use_container_width=True)
            st.write(f"Rows: {new_df.shape[0]} | Columns: {new_df.shape[1]}")
        with tab3:
            missing = new_df.isnull().sum().reset_index()
            missing.columns = ["Column", "Missing Count"]
            st.dataframe(missing, use_container_width=True)
        with tab4:
            numeric_cols = new_df.select_dtypes(include=np.number).columns.tolist()
            if numeric_cols:
                col = st.selectbox("Select Numeric Column", numeric_cols)
                hfig = px.histogram(new_df, x=col, title=f"{col} Distribution")
                hfig.update_layout(paper_bgcolor="#0B1120", plot_bgcolor="#0B1120", font_color="white")
                st.plotly_chart(hfig, use_container_width=True)

        st.download_button(
            "Download Uploaded Dataset",
            new_df.to_csv(index=False).encode("utf-8"),
            "uploaded_dataset.csv",
            "text/csv",
        )

# ---------------------------------------------------------------------------
# FOOTER DOWNLOAD
# ---------------------------------------------------------------------------
st.divider()
st.download_button(
    "Download Dataset",
    df_nat.to_csv(index=False).encode("utf-8"),
    "crime_data.csv",
    "text/csv",
)
