---
title: Time-Series Forecasting, Stationarity, and Product KPI Design
subject: Data Science
category: Data & Analytics
difficulty: medium
importance: medium
estimatedMinutes: 14
tags:
  - data-science
  - time-series
  - arima
  - forecasting
  - kpi-metrics
---

# Time-Series Forecasting, Stationarity, and Product KPI Design

## Learning Objectives
- Decompose time-series data into Trend, Seasonality, Cyclicality, and Residual Noise.
- Test for and enforce stationarity using Differencing and the Augmented Dickey-Fuller (ADF) test.
- Select among Exponential Smoothing, ARIMA/SARIMA, Prophet, and ML tabular lag models.
- Design balanced **North Star**, **Driver**, and **Guardrail** KPIs for product analytics interviews.

---

## 1. Time-Series Decomposition & Stationarity

Any temporal signal $Y_t$ can be modeled as:
- **Additive:** $Y_t = T_t + S_t + R_t$ (seasonal swing stays roughly constant in magnitude).
- **Multiplicative:** $Y_t = T_t \times S_t \times R_t$ (seasonal swing grows proportionally with trend—e.g. holiday retail sales; taking $\log(Y_t)$ converts multiplicative into additive!).

### Why Stationarity Matters
A **weakly stationary** series has constant mean, constant variance, and autocovariance depending only on lag $k$—not on wall-clock time $t$. Classical models like ARIMA fail on non-stationary trending data because statistical relationships shift over time.
- **Detection:** Visual inspection + **ADF Test** ($H_0$: unit root / non-stationary; reject $H_0$ when $p < 0.05$).
- **Remediation:** Apply **Log/Box-Cox transform** to stabilize growing variance, then **First Differencing** ($Y'_t = Y_t - Y_{t-1}$) or **Seasonal Differencing** ($Y_t - Y_{t-m}$) to remove trend/seasonality.

---

## 2. Forecasting Model Families

```
Autoregressive (AR(p)):    Y_t depends on p past values Y_{t-1} ... Y_{t-p}      (PACF cuts off at lag p)
Integrated (I(d)):         Number of differencing steps d needed for stationarity
Moving Average (MA(q)):    Y_t depends on q past forecast errors ε_{t-1} ... ε_{t-q} (ACF cuts off at lag q)
```

| Model | Strengths | Weaknesses | Ideal Use Case |
|---|---|---|---|
| **Exponential Smoothing (ETS / Holt-Winters)** | Fast, interpretable level + trend + seasonality weights | Struggles with external regressors (promos, weather) | Short-term inventory / SKU demand |
| **ARIMA / SARIMA** | Principled autocorrelation structure; works well on clean univariate series | Manual $(p,d,q)(P,D,Q)_m$ tuning; slow on multi-seasonality | Macroeconomic & energy load series |
| **Prophet** | Handles multiple seasonalities, holidays, & missing dates out of the box | Can overfit trend changepoints if uncalibrated | Business KPIs (DAU, web traffic) |
| **Gradient Boosted Trees (LightGBM) + Lags** | Captures complex non-linear interactions & external features across thousands of SKUs | Cannot extrapolate linear upward trends beyond training range without differencing | Global retail demand forecasting |

### Proper Time-Series Validation & Metrics
Never use random K-Fold CV on time series! Use **Expanding-Window** or **Sliding-Window Rolling Origin Cross-Validation**.
- **MAPE** ($\frac{1}{n}\sum \frac{|y - \hat{y}|}{|y|}$) explodes when $y_t = 0$ and asymmetrically penalizes over-forecasting.
- **sMAPE**, **MASE** (scaled against a naive baseline $Y_{t-1}$), or **WMAPE** ($\frac{\sum |y - \hat{y}|}{\sum |y|}$) are preferred in production supply chains.

---

## 3. Product Analytics & KPI Design Framework

Data Science interviews heavily test metric design (*"How would you measure the success of feature X?"*). Structure every answer around three tiers:

1. **North Star Metric:** Captures core long-term value delivered to users *and* sustainable business health (e.g., *Weekly Active Teams Sending Messages* rather than raw *App Opens*).
2. **Supporting / Driver Metrics:** Actionable levers across the funnel (Acquisition -> Activation -> Engagement -> Retention -> Monetization).
3. **Counter / Guardrail Metrics:** Prevent gaming or hidden harm (e.g., *Clickbait Rate*, *Unsubscribe Rate*, *Page Latency p95*, *Customer Support Tickets*).

```python
# Leakage-free lag feature builder for ML time-series forecasting
import pandas as pd

def create_lag_features(df, target_col="sales", lags=(1, 7, 14), rolling_window=7):
    out = df.sort_values("date").copy()
    for lag in lags:
        out[f"lag_{lag}"] = out[target_col].shift(lag)
    # Shift(1) BEFORE rolling ensures today's target never leaks into its own rolling mean!
    out[f"roll_mean_{rolling_window}"] = out[target_col].shift(1).rolling(rolling_window).mean()
    return out.dropna()
```

---

## 4. Real-World Use Cases
- **Cloud Autoscaling & Load Forecasting:** Predicting hourly API traffic with dual daily/weekly seasonality to pre-warm Kubernetes nodes.
- **Retail Supply Chain:** Global LightGBM models using lag features, holiday flags, and price discounts across 100k+ store-SKU pairs.
- **Social Feed Metric Governance:** Balancing *Time Spent* against *Report/Hide Rate* and *Next-Week Retention* so engagement hacks don't degrade trust.

---

## 5. Interview Questions & Answers

1. **Why can't Random Forests or XGBoost extrapolate an upward trend in time-series forecasting?**
   - *Answer:* Decision trees partition feature space into axis-aligned boxes and predict the **mean of training samples** inside each leaf. They can never output a value above the historical maximum `y` seen in training! Fix by forecasting **differenced changes** ($\Delta y_t$) or detrending first with a linear model.

2. **How do ACF and PACF plots help choose ARIMA parameters?**
   - *Answer:* If **PACF** drops sharply to zero after lag $p$ while **ACF** decays gradually, that points to an **AR($p$)** process. Conversely, if **ACF** cuts off sharply after lag $q$ while **PACF** tails off, that indicates an **MA($q$)** process.

3. **A streaming app launches Auto-Play and Watch Time increases 12%, but DAU stays flat. Is it a success?**
   - *Answer:* Investigate guardrails! Watch Time may rise simply because users fell asleep or struggled to pause, while active engagement or satisfaction dropped. Check **Intentional Starts**, **Immediate Skips**, **Battery/Crash Complaints**, and **Day-28 Retention**.

---

## 6. Common Mistakes and Pitfalls
- **Computing rolling averages without `.shift(1)`:** Leaks the current row's target value into the input features.
- **Using MAPE on intermittent/zero-volume SKUs:** Causes division-by-zero or infinite percentage error spikes.
- **Optimizing vanity metrics (e.g., Total Registered Users):** Cumulative counters only go up and hide churn; measure cohort retention and active engagement instead.

---

## Key Takeaways
- Enforce **stationarity** via log transforms + differencing, and validate strictly via **rolling-origin splits**.
- **Tree models** need differencing/detrending to extrapolate trends.
- Always pair a **North Star Metric** with **Guardrail Metrics** to catch unintended side effects.
