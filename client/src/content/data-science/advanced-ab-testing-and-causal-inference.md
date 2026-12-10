---
title: Advanced A/B Testing, Variance Reduction (CUPED), and Causal Inference
subject: Data Science
category: Data & Analytics
difficulty: hard
importance: high
estimatedMinutes: 16
tags:
  - data-science
  - ab-testing
  - causal-inference
  - cuped
  - experimentation
---

# Advanced A/B Testing, Variance Reduction (CUPED), and Causal Inference

## Learning Objectives
- Design rigorous A/B tests with Sample Size Power Analysis and Minimum Detectable Effect (MDE).
- Diagnose and prevent experimentation pitfalls: Peeking, Multiple Testing, Novelty Effects, and Network Interference.
- Apply **CUPED** (Controlled-experiment Using Pre-Experiment Data) to shrink metric variance and accelerate test velocity.
- Estimate causal impact when randomization is impossible using Propensity Score Matching and Difference-in-Differences.

---

## 1. Power Analysis & Experiment Sizing

Before launching an A/B test, fix four parameters:
1. **Significance Level ($\alpha$):** Probability of Type I error (false positive), typically `0.05`.
2. **Statistical Power ($1 - \beta$):** Probability of detecting a real effect (avoiding Type II false negative), typically `0.80` ($\beta = 0.20$).
3. **Baseline Variance ($\sigma^2$ or $p(1-p)$):** Historical spread of the target metric.
4. **Minimum Detectable Effect ($\Delta$ / MDE):** Smallest lift worth shipping practically.

For a two-sample test with equal split, required sample size **per variant** is approximated by:

$$n \approx \frac{2 \cdot (z_{1 - \alpha/2} + z_{1 - \beta})^2 \cdot \sigma^2}{\Delta^2} \approx \frac{16 \sigma^2}{\Delta^2} \quad (\text{for } \alpha=0.05,\; \text{power}=0.80)$$

Notice the $\Delta^2$ denominator: detecting a 1% lift instead of a 2% lift requires **4× more traffic**.

---

## 2. Common Experimentation Traps & Fixes

1. **The Peeking Problem (Optional Stopping):** Checking $p$-values daily and stopping as soon as $p < 0.05$ inflates the true false-positive rate from 5% to 20–30%+.
   - *Fix:* Pre-commit to sample size $n$, or use **Sequential Testing** (Alpha-spending / mSPRT always-valid $p$-values).
2. **Multiple Comparisons Problem:** Testing 20 metrics simultaneously gives $1 - 0.95^{20} \approx 64\%$ chance of at least one false positive.
   - *Fix:* Designate one Primary Success Metric + Guardrail Metrics, or apply **Bonferroni** ($\alpha / m$, conservative) or **Benjamini-Hochberg FDR** control.
3. **Sample Ratio Mismatch (SRM):** If a 50/50 split records 50,800 control vs. 49,200 treatment users ($\chi^2$ test $p < 0.001$), logging or randomization is broken (e.g., bots, redirect latency). **Always discard/fix SRM tests before trusting results.**
4. **SUTVA Violations (Network Interference):** In social networks or two-sided marketplaces (Uber, Airbnb), treating User A affects User B sharing the same driver/feed pool.
   - *Fix:* Use **Cluster Randomization** (by city/graph cluster) or **Switchback Experiments** (alternating treatment across time windows).

---

## 3. Variance Reduction with CUPED

Waiting 4 weeks for enough power slows product teams down. **CUPED** uses pre-experiment user behavior $X_i$ (collected *before* randomization, hence strictly independent of treatment assignment) to subtract explainable baseline variance:

$$Y_i^{\text{CUPED}} = Y_i - \theta (X_i - \bar{X}), \qquad \theta = \frac{\text{Cov}(Y, X)}{\text{Var}(X)}$$

Because $\mathbb{E}[X_{\text{treat}}] = \mathbb{E}[X_{\text{ctrl}}]$ under randomization, $\mathbb{E}[Y^{\text{CUPED}}]$ remains an **unbiased** estimator of the treatment effect, while its variance shrinks to:
$$\text{Var}(Y^{\text{CUPED}}) = \text{Var}(Y) \cdot (1 - \rho^2)$$
If pre-experiment spend correlates at $\rho = 0.7$ with experiment spend, variance drops by $49\%$—cutting required experiment duration roughly in **half**!

```python
import numpy as np

def apply_cuped(y, x_pre):
    """Adjusts post-experiment metric y using correlated pre-experiment covariate x_pre."""
    cov_xy = np.cov(y, x_pre, ddof=1)[0, 1]
    var_x = np.var(x_pre, ddof=1)
    theta = cov_xy / var_x if var_x > 0 else 0.0
    return y - theta * (x_pre - np.mean(x_pre))
```

---

## 4. Quasi-Experimental Causal Inference (When You Can't Randomize)

Sometimes you cannot randomly withhold a feature (e.g., regional regulatory rollout, outage impact, loyalty program opt-in):

| Method | Core Idea | Key Assumption |
|---|---|---|
| **Difference-in-Differences (DiD)** | Compare `(Treat_post - Treat_pre) - (Ctrl_post - Ctrl_pre)` | **Parallel Trends:** Without treatment, both groups would have evolved similarly |
| **Propensity Score Matching (PSM)** | Estimate $P(\text{Treated} \mid X)$ via logistic regression; match similar treated & control units | **Unconfoundedness (Ignorability):** No unobserved confounders affect both treatment & outcome |
| **Regression Discontinuity (RDD)** | Compare units just above vs. just below a hard threshold (e.g., credit score $\ge 700$) | No precise manipulation right around the cutoff |
| **Instrumental Variables (IV)** | Use an external nudge $Z$ affecting treatment $T$ but not $Y$ directly | Exclusion restriction holds strictly |

---

## 5. Real-World Use Cases
- **Streaming & E-Commerce Checkout Optimization:** Using CUPED on prior-30-day watch time or spend to ship A/B wins in days rather than months.
- **Marketplace Pricing Rollouts:** Running city-level switchback experiments to avoid cannibalization bias between treated and untreated riders.
- **Evaluating Voluntary Opt-In Features:** Using DiD or Propensity Score Matching to separate true feature lift from selection bias (power users self-selecting in).

---

## 6. Interview Questions & Answers

1. **You ran a 50/50 test and the treatment group has 52% of users ($p < 0.0001$ on counts). Should you inspect conversion lift?**
   - *Answer:* **No!** That is a severe **Sample Ratio Mismatch (SRM)**. Something systematically dropped or misrouted users (e.g., treatment page crashes before telemetry fires, redirect delays, or client cache bugs), invalidating randomization.

2. **Why is pre-experiment data safe to use in CUPED, whereas post-experiment covariates can introduce bias?**
   - *Answer:* Pre-experiment covariates $X$ were recorded *before* the randomization coin flip, so $X$ cannot be affected by the treatment. Adjusting on a *post-treatment* variable opens collider/post-treatment bias.

3. **What happens if a feature shows +8% lift on Day 1–3, then drops to +0.5% by Day 14?**
   - *Answer:* **Novelty Effect** (users click a shiny new button out of curiosity, then revert to baseline) or **Primacy Effect** (existing power users temporarily struggle with a changed layout before adapting). Always inspect day-by-day cohort curves.

---

## 7. Common Mistakes and Pitfalls
- **Randomizing by page-view instead of `user_id`:** Causes the same user to flip between Control and Treatment across clicks, breaking independence and user experience.
- **Claiming "no difference" when $p = 0.25$ on an underpowered test:** Absence of evidence is not evidence of absence; check the Confidence Interval width relative to MDE.
- **Running Difference-in-Differences without checking pre-period parallel trends:** Violating parallel trends attributes pre-existing divergence to the treatment.

---

## Key Takeaways
- Sample size scales inversely with **$\Delta^2$**; small MDEs require massive traffic.
- Always run **SRM checks** first and prevent **Peeking** and **Multiple Testing** inflation.
- **CUPED** uses pre-experiment covariates to cut variance by $(1 - \rho^2)$ without biasing the treatment effect.
- **DiD, PSM, and RDD** recover causal estimates when true randomization is infeasible.
