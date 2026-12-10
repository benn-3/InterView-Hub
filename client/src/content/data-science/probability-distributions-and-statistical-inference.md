---
title: Probability Distributions, Central Limit Theorem, and Statistical Inference
subject: Data Science
category: Data & Analytics
difficulty: medium
importance: high
estimatedMinutes: 14
tags:
  - data-science
  - probability
  - distributions
  - central-limit-theorem
  - mle
---

# Probability Distributions, Central Limit Theorem, and Statistical Inference

## Learning Objectives
- Distinguish discrete vs. continuous probability distributions and select the right distribution for product/system events.
- Explain the Law of Large Numbers (LLN) and Central Limit Theorem (CLT) and why CLT underpins A/B testing.
- Contrast Maximum Likelihood Estimation (MLE) with Maximum A Posteriori (MAP) estimation.
- Construct and accurately interpret Confidence Intervals without common frequentist misconceptions.

---

## 1. Core Probability Distributions in Data Science

Every metric in analytics or ML follows an underlying generative process:

| Distribution | Type | Parameters | Mean / Variance | Real-World Modeling Example |
|---|---|---|---|---|
| **Bernoulli** | Discrete | $p$ | $\mu = p,\; \sigma^2 = p(1-p)$ | Single user ad click or conversion (`0` or `1`) |
| **Binomial** | Discrete | $n, p$ | $\mu = np,\; \sigma^2 = np(1-p)$ | Number of conversions across $n$ independent visitors |
| **Poisson** | Discrete | $\lambda$ (rate) | $\mu = \lambda,\; \sigma^2 = \lambda$ | Support tickets, API requests, or server crashes per minute |
| **Exponential** | Continuous | $\lambda$ | $\mu = 1/\lambda,\; \sigma^2 = 1/\lambda^2$ | Time elapsed between consecutive Poisson arrivals (memoryless) |
| **Normal (Gaussian)** | Continuous | $\mu, \sigma^2$ | $\mu = \mu,\; \sigma^2 = \sigma^2$ | Measurement errors, aggregated sample means |
| **Log-Normal** | Continuous | $\mu_{\ln}, \sigma_{\ln}^2$ | Right-skewed | Session durations, order values, API p99 latencies, income |

---

## 2. Law of Large Numbers (LLN) vs. Central Limit Theorem (CLT)

- **Law of Large Numbers:** As sample size $n \to \infty$, the sample mean $\bar{X}_n$ converges in probability to the true population expectation $\mu$.
- **Central Limit Theorem (CLT):** Regardless of the population's original distribution (even heavily skewed click or revenue data, provided finite variance $\sigma^2 < \infty$), the **sampling distribution of the sample mean** $\bar{X}_n$ approaches a Normal distribution as $n$ grows (typically $n \ge 30$, larger for extreme skew):

$$\bar{X}_n \xrightarrow{d} \mathcal{N}\left(\mu,\; \frac{\sigma^2}{n}\right) \qquad \text{Standard Error (SE)} = \frac{\sigma}{\sqrt{n}}$$

**Why this matters in interviews:** Even though user revenue per session is non-normal (zero-inflated + right-skewed), CLT lets us apply $z$-tests / $t$-tests to compare *average* revenue between A/B test groups once sample size is large enough!

---

## 3. Point Estimation: MLE vs. MAP

1. **Maximum Likelihood Estimation (MLE):** Finds parameter $\theta$ maximizing the probability of observed data:
   $$\hat{\theta}_{\text{MLE}} = \arg\max_{\theta} \prod_{i=1}^{n} P(x_i \mid \theta) = \arg\max_{\theta} \sum_{i=1}^{n} \log P(x_i \mid \theta)$$
   *Example:* Minimizing MSE in Linear Regression is mathematically equivalent to MLE under Gaussian noise; minimizing Cross-Entropy is MLE under a Bernoulli/Categorical model.
2. **Maximum A Posteriori (MAP):** Incorporates a **prior distribution** $P(\theta)$ via Bayes' rule:
   $$\hat{\theta}_{\text{MAP}} = \arg\max_{\theta} \left[ \sum_{i=1}^{n} \log P(x_i \mid \theta) + \log P(\theta) \right]$$
   *Connection to ML:* A zero-mean **Gaussian prior** yields **L2 (Ridge) regularization**; a **Laplace prior** yields **L1 (Lasso) regularization**.

---

## 4. Confidence Intervals (CIs) & Bootstrapping

A 95% confidence interval for a mean is:
$$\bar{x} \pm z_{\alpha/2} \cdot \frac{s}{\sqrt{n}}$$

**True Frequentist Meaning:** If we repeated the experiment 100 times and built a 95% CI each time, roughly **95 of those intervals would contain the true fixed population parameter $\mu$**. *(It does NOT mean there is a 95% probability that $\mu$ jumps into one already-computed interval.)*

### Non-Parametric Bootstrapping (When CLT Fails or for Medians/p95)
When comparing **median** or **p99 latency** (where no simple closed-form SE exists), resample $n$ observations **with replacement** $B = 10,000$ times:

```python
import numpy as np

def bootstrap_ci(data, stat_fn=np.median, n_boot=5000, alpha=0.05, seed=42):
    rng = np.random.default_rng(seed)
    n = len(data)
    stats = np.empty(n_boot)
    for i in range(n_boot):
        sample = rng.choice(data, size=n, replace=True)
        stats[i] = stat_fn(sample)
    lower = np.percentile(stats, 100 * (alpha / 2))
    upper = np.percentile(stats, 100 * (1 - alpha / 2))
    return float(lower), float(upper)
```

---

## 5. Real-World Use Cases
- **Capacity Planning & SLA Modeling:** Modeling incoming microservice request rates with Poisson distributions and inter-arrival wait times with Exponential distributions.
- **Revenue & Latency Reporting:** Reporting 95% bootstrapped confidence intervals for skewed p95 page load times rather than fragile normal approximations.
- **Bayesian Smoothing for Low-Sample Ratings:** Using Beta-Binomial MAP priors so a product with 2 five-star reviews doesn't outrank a product with 4.9 stars across 2,000 reviews.

---

## 6. Interview Questions & Answers

1. **If you want to cut the width of a 95% confidence interval in half, how much more data do you need?**
   - *Answer:* **4× as much data.** Because Standard Error scales as $\frac{\sigma}{\sqrt{n}}$, halving the margin of error requires $\sqrt{n}$ to double, so $n$ must quadruple.

2. **When does the Central Limit Theorem break down?**
   - *Answer:* When observations are not independent/identically distributed (e.g., clustered user sessions or strong autocorrelation) or when the underlying distribution has **infinite variance** (e.g., Cauchy or heavy-tailed Pareto power-law distributions with $\alpha \le 2$), or when extreme outliers cause $n$ to be too small for convergence.

3. **How do MLE and MAP converge as sample size $n \to \infty$?**
   - *Answer:* The log-likelihood term grows linearly with $n$, while the log-prior $\log P(\theta)$ stays constant. Thus, as $n \to \infty$, the data overwhelms the prior and $\hat{\theta}_{\text{MAP}} \to \hat{\theta}_{\text{MLE}}$.

---

## 7. Common Mistakes and Pitfalls
- **Using Standard Deviation ($\sigma$) instead of Standard Error ($\sigma/\sqrt{n}$) for Confidence Intervals:** Confuses spread of individual users with uncertainty of the sample mean.
- **Misinterpreting a 95% CI:** Saying "95% of users fall inside this interval" (that's a percentile range, not a CI for the mean).
- **Applying Gaussian formulas directly to ratio metrics:** Metrics like $\frac{\text{Total Clicks}}{\text{Total Sessions}}$ have correlated numerator/denominator per user; use the **Delta Method** or **cluster bootstrap** by `user_id`.

---

## Key Takeaways
- **Poisson** models arrival counts; **Exponential** models wait times; **Log-Normal** models skewed revenue/latency.
- **CLT** guarantees sample means become Normal at scale, enabling $z$/$t$-tests on skewed metrics.
- **MLE + Gaussian/Laplace Priors = MAP**, connecting Bayesian inference directly to L2/L1 regularization.
