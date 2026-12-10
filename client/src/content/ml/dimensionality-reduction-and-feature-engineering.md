---
title: Dimensionality Reduction (PCA, t-SNE, UMAP) and Feature Engineering
subject: Machine Learning
category: AI & Machine Learning
difficulty: medium
importance: high
estimatedMinutes: 15
tags:
  - ml
  - pca
  - dimensionality-reduction
  - feature-engineering
  - svd
---

# Dimensionality Reduction (PCA, t-SNE, UMAP) and Feature Engineering

## Learning Objectives
- Explain the Curse of Dimensionality and why high-dimensional feature spaces degrade distance-based models.
- Understand Principal Component Analysis (PCA) mathematically via Covariance Eigenvectors and SVD.
- Compare linear projection (PCA) against non-linear manifold visualization (t-SNE and UMAP).
- Apply safe feature encoding, scaling, and feature selection without introducing target leakage.

---

## 1. The Curse of Dimensionality

As feature dimension $d$ grows:
1. **Data Sparsity:** Volume grows exponentially ($r^d$), so sample density collapses exponentially. Distance-based methods ($k$-NN, $k$-Means, RBF kernels) break down because the ratio between nearest and farthest neighbor distances approaches $1$.
2. **Overfitting & Compute Cost:** More parameters increase model variance and matrix inversion/training time.

Dimensionality reduction addresses this via **Feature Selection** (keeping a subset of original features) or **Feature Extraction** (projecting into new lower-dimensional axes).

---

## 2. Principal Component Analysis (PCA)

**PCA** is an unsupervised linear transformation that finds orthogonal axes (**Principal Components**) capturing the **maximum variance** in the data (equivalently, minimizing orthogonal reconstruction MSE).

### Step-by-Step Mathematical Algorithm
1. **Standardize** features to zero mean and unit variance ($Z = \frac{X - \mu}{\sigma}$). *(Without scaling, high-magnitude columns dominate PC1.)*
2. Compute the $d \times d$ covariance matrix $\Sigma = \frac{1}{m - 1} Z^T Z$ (or directly apply Singular Value Decomposition $Z = U S V^T$).
3. Extract eigenvectors $v_1, \dots, v_d$ sorted by descending eigenvalues $\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_d$.
4. Keep the top $k$ eigenvectors $W_k \in \mathbb{R}^{d \times k}$ that preserve desired variance (e.g., $\frac{\sum_{i=1}^k \lambda_i}{\sum_{i=1}^d \lambda_i} \ge 0.95$), and project:
   $$Z_{\text{reduced}} = Z W_k$$

```python
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.linear_model import LogisticRegression

# Keep enough components to explain 95% of variance, fitted strictly inside training data
pipe = Pipeline([
    ("scaler", StandardScaler()),
    ("pca", PCA(n_components=0.95, random_state=42)),
    ("clf", LogisticRegression(max_iter=1000))
])
```

---

## 3. Linear vs. Non-Linear Projection: PCA vs. t-SNE vs. UMAP

| Method | Type | Preserves | Supports Transforming New Test Points? | Best Use Case |
|---|---|---|---|---|
| **PCA** | Linear, deterministic | Global variance & Euclidean structure | **Yes** (`pca.transform(X_test)`) | Noise reduction, decorrelation, feeding downstream ML models |
| **t-SNE** | Non-linear, probabilistic | Local neighborhoods (cluster separation) | **No** (non-parametric) | 2D/3D exploratory visualization of embeddings/clusters |
| **UMAP** | Non-linear, topological manifold | Local neighborhoods + better global structure | **Yes** (faster than t-SNE) | Large-scale cluster visualization & embedding compression |

**Critical Rule:** Never interpret cluster sizes or inter-cluster distances in a **t-SNE** plot literally—t-SNE adapts local perplexity bandwidths, distorting cluster density and global spacing.

---

## 4. Practical Feature Engineering & Encoding

1. **Categorical Encoding:**
   - **One-Hot Encoding:** Safe for low-cardinality nominal categories (`color`, `country`). Drop-first optional for unregularized linear models to avoid collinearity.
   - **Ordinal Encoding:** Only when categories have true numerical order (`low < medium < high`).
   - **Target (Mean) Encoding:** Maps high-cardinality categories (e.g., `zip_code`) to smoothed target means—**must** be computed out-of-fold (`sklearn.preprocessing.TargetEncoder`) to prevent severe target leakage.
2. **Feature Scaling:**
   - `StandardScaler` ($z$-score): Zero mean, unit variance; preserves outliers; ideal for Linear Models, SVMs, Neural Nets, PCA.
   - `MinMaxScaler`: Scales to $[0, 1]$; sensitive to extreme outliers.
   - `RobustScaler`: Uses median and IQR; resilient when outliers are heavy.
   - *Tree models (XGBoost, LightGBM, Random Forest)* are invariant to monotonic scaling!
3. **Feature Selection Techniques:**
   - **Filter Methods:** Variance threshold, Pearson/Spearman correlation, Mutual Information (fast, model-agnostic).
   - **Wrapper Methods:** Recursive Feature Elimination (RFE) — accurate but computationally expensive.
   - **Embedded Methods:** L1/Lasso regularization and Tree feature importances / Permutation Importance.

---

## 5. Real-World Use Cases
- **Vector Embedding Visualization:** Projecting 1536-dimensional OpenAI/BERT document embeddings down to 2D with UMAP/t-SNE to inspect semantic topic clusters.
- **Sensor & Genomics Compression:** Using PCA to remove collinearity across hundreds of correlated sensor channels before regression.
- **High-Cardinality Fraud Features:** Applying out-of-fold Target Encoding to `merchant_id` or `device_fingerprint` in tabular GBDT pipelines.

---

## 6. Interview Questions & Answers

1. **Does PCA always improve supervised model accuracy?**
   - *Answer:* No. PCA is **unsupervised**—it maximizes feature variance $X$, not correlation with target $Y$. If the predictive signal lives in a low-variance component, PCA can discard the most important signal. Also, transformed components lose human interpretability.

2. **Why should you prefer SVD over explicitly computing $X^T X$ for PCA when $d$ is large?**
   - *Answer:* Forming $X^T X$ squares the condition number (reducing numerical precision) and takes $O(m d^2)$ time/memory. Truncated SVD computes top-$k$ singular vectors directly without forming the $d \times d$ covariance matrix.

3. **How do you handle a categorical column with 50,000 unique values in a GBDT or Linear model?**
   - *Answer:* One-hot encoding explodes memory/sparsity. Use **smoothed out-of-fold Target Encoding**, **Frequency/Count Encoding**, **Feature Hashing**, or learned **Entity Embeddings**.

---

## 7. Common Mistakes and Pitfalls
- **Running PCA before `StandardScaler`:** Causes features measured in larger units (e.g., income in dollars vs. age in years) to dominate PC1 completely.
- **Feeding t-SNE coordinates into a production classifier:** t-SNE cannot reliably project unseen test queries and distorts global geometry.
- **Computing Target Encoding or `StandardScaler` across the full dataset before train/test split:** Causes subtle but fatal data leakage.

---

## Key Takeaways
- **PCA** finds orthogonal maximum-variance linear projections; always scale first and fit only on training data.
- **t-SNE / UMAP** excel at non-linear 2D/3D visualization, not general-purpose linear decorrelation.
- **Feature Engineering & Encoding** (especially leakage-free target encoding and domain interactions) frequently yields larger accuracy gains than swapping model architectures.
