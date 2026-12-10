---
title: Optimization, Normalization (BatchNorm, LayerNorm, RMSNorm), and Regularization
subject: Deep Learning
category: Artificial Intelligence & Data
difficulty: medium
importance: high
estimatedMinutes: 15
tags:
  - deep-learning
  - optimizers
  - adamw
  - batchnorm
  - layernorm
---

# Optimization, Normalization (BatchNorm, LayerNorm, RMSNorm), and Regularization

## Learning Objectives
- Trace the evolution of gradient optimizers from SGD + Momentum to RMSProp, Adam, and **AdamW** (decoupled weight decay).
- Solve vanishing/exploding gradients using Xavier/He initialization, residual connections, and gradient clipping.
- Contrast **BatchNorm**, **LayerNorm**, and **RMSNorm** across CNNs and Transformers.
- Apply effective neural network regularization (Dropout, Weight Decay, Label Smoothing, Early Stopping).

---

## 1. Modern Optimizers: SGD, Momentum, Adam & AdamW

1. **SGD with Momentum:** Accumulates an exponentially decaying moving average of past gradients ($v_t = \beta v_{t-1} + g_t$) to dampen oscillations in narrow loss ravines and accelerate across flat plateaus.
2. **Adam (Adaptive Moment Estimation):** Tracks both the **first moment** (mean $m_t$) and **second raw moment** (uncentered variance $v_t$) per parameter with bias correction:
   $$\hat{m}_t = \frac{m_t}{1 - \beta_1^t}, \quad \hat{v}_t = \frac{v_t}{1 - \beta_2^t}, \quad \theta_{t+1} = \theta_t - \frac{\eta}{\sqrt{\hat{v}_t} + \epsilon} \hat{m}_t$$
3. **Why AdamW Replaced Standard L2 + Adam:** In vanilla Adam, adding L2 penalty $\lambda \theta$ into the gradient scales weight decay inversely by $\sqrt{\hat{v}_t}$—causing weights with large gradients to get *less* regularization! **AdamW** decouples weight decay directly from the adaptive gradient step: $\theta_{t+1} = (1 - \eta \lambda)\theta_t - \eta \frac{\hat{m}_t}{\sqrt{\hat{v}_t}+\epsilon}$.

---

## 2. Weight Initialization & Gradient Stability

If initial weights are too large, activations explode exponentially across layers; if too small, gradients vanish to zero:
- **Xavier (Glorot) Initialization:** $\text{Var}(W) = \frac{2}{n_{\text{in}} + n_{\text{out}}}$ — preserves variance for symmetric activations (**Tanh / Sigmoid**).
- **He (Kaiming) Initialization:** $\text{Var}(W) = \frac{2}{n_{\text{in}}}$ — compensates for **ReLU** zeroing out half of activations.
- **Gradient Clipping (`clip_grad_norm_`):** Caps total gradient norm $\|g\|_2 \le \tau$ (commonly `1.0`) to stabilize RNNs and Transformer pre-training spikes.

---

## 3. Normalization Layers: BatchNorm vs. LayerNorm vs. RMSNorm

```
Input Tensor Shape: [Batch (B), Sequence/Channels (C), Features (D)]

BatchNorm:   Normalizes across (B, H, W) per channel C   ──► Needs large batch size; uses running stats at eval!
LayerNorm:   Normalizes across features (D) per token     ──► Batch-size independent; standard in GPT-2 / BERT!
RMSNorm:     Scales by Root-Mean-Square (drops mean shift)──► Faster & simpler; standard in LLaMA / Mistral!
```

| Layer | Normalization Axis | Learnable Params | Train vs. Eval Behavior Differ? | Primary Domain |
|---|---|---|---|---|
| **BatchNorm** | Across Batch for each channel | $\gamma, \beta$ | **Yes** (uses running mean/var in `model.eval()`) | CNNs / Vision (ResNet) |
| **LayerNorm** | Across Feature dim per sample | $\gamma, \beta$ | **No** (identical train & eval) | Transformers / NLP |
| **RMSNorm** | Across Feature dim (no mean subtraction) | $\gamma$ only | **No** | Modern LLMs (LLaMA, Gemma) |

```python
import torch
import torch.nn as nn

# Standard modern LLM training setup: AdamW + Cosine LR + Gradient Clipping
model = nn.Linear(512, 512)
optimizer = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=0.01)
scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=1000)

# Inside training step:
# loss.backward()
# torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
# optimizer.step()
# scheduler.step()
```

---

## 4. Neural Network Regularization Techniques
- **Dropout ($p \in [0.1, 0.5]$):** Randomly zeroes activations during training (and scales remaining activations by $\frac{1}{1-p}$ via **Inverted Dropout**) so neurons cannot co-adapt. Disabled during `model.eval()`.
- **Label Smoothing ($\epsilon \approx 0.1$):** Replaces hard `[0, 1]` one-hot targets with `[\epsilon/K, 1-\epsilon]` to prevent logit overconfidence and improve calibration.
- **Cosine Annealing with Linear Warmup:** Ramps LR from 0 to peak over the first 2–5% of steps (preventing early unstable Adam variance estimates), then decays smoothly.

---

## 5. Real-World Use Cases
- **LLM Pre-Training (LLaMA-style):** Uses **Pre-RMSNorm**, **AdamW**, **Cosine LR with Warmup**, and **Gradient Norm Clipping (1.0)** to train cleanly over trillions of tokens without loss spikes.
- **Vision Transfer Learning:** Freezes early BatchNorm running statistics (`bn.eval()`) when fine-tuning ResNet with small batch sizes (`batch_size=4`).

---

## 6. Interview Questions & Answers

1. **Why do Transformers use LayerNorm (or RMSNorm) instead of BatchNorm?**
   - *Answer:* NLP/sequence batches have variable sequence lengths with padding tokens, and large LLMs often use small per-GPU micro-batches. BatchNorm statistics fluctuate wildly on small batches and break across variable lengths, whereas LayerNorm normalizes each token independently of batch size and sequence length.

2. **What happens if you forget `model.eval()` during inference on a model with BatchNorm and Dropout?**
   - *Answer:* Dropout keeps randomly dropping neurons (causing non-deterministic, degraded predictions), and BatchNorm computes noisy batch statistics from the inference input—for `batch_size=1`, variance becomes 0 and outputs collapse!

3. **Why is learning rate warmup critical for Adam/AdamW at the start of Transformer training?**
   - *Answer:* Early in training, the exponential moving average of squared gradients $\hat{v}_t$ has high variance from few samples, especially in deep layers. Warmup keeps step sizes tiny until moment estimates stabilize.

---

## 7. Common Mistakes and Pitfalls
- **Applying weight decay to LayerNorm biases and gains:** In AdamW, exclude 1D bias and normalization parameters (`no_decay`) from weight decay so normalization scales aren't shrunk toward zero.
- **Using standard L2 penalty inside `Adam` instead of `AdamW`:** Leads to inconsistent effective regularization across parameters.
- **Forgetting `optimizer.zero_grad(set_to_none=True)`:** Accumulates gradients across batches unintentionally and wastes memory.

---

## Key Takeaways
- **AdamW** decouples weight decay from adaptive moment scaling.
- **He Init + Residual Connections + Pre-LayerNorm/RMSNorm** allow training very deep networks stably.
- Always toggle **`model.train()` / `model.eval()`** properly so Dropout and BatchNorm behave correctly.
