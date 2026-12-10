---
title: Self-Attention, Transformer Internals, RoPE, KV Caching, and FlashAttention
subject: Deep Learning
category: Artificial Intelligence & Data
difficulty: hard
importance: high
estimatedMinutes: 16
tags:
  - deep-learning
  - transformers
  - self-attention
  - kv-cache
  - flash-attention
---

# Self-Attention, Transformer Internals, RoPE, KV Caching, and FlashAttention

## Learning Objectives
- Derive **Scaled Dot-Product Attention** and explain why dividing by $\sqrt{d_k}$ prevents vanishing softmax gradients.
- Understand Multi-Head Attention (MHA), Multi-Query (MQA), and Grouped-Query Attention (GQA).
- Compare Positional Encodings: Absolute Sinusoidal vs. **RoPE (Rotary Position Embedding)** vs. ALiBi.
- Explain **KV Caching** for autoregressive decoding and **FlashAttention** for IO-aware GPU execution.

---

## 1. Scaled Dot-Product Attention

Given Query ($Q$), Key ($K$), and Value ($V$) matrices projected from token embeddings $X \in \mathbb{R}^{N \times d_{\text{model}}}$:

$$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{Q K^T}{\sqrt{d_k}} + M\right) V$$

- **Why divide by $\sqrt{d_k}$?** If $q, k$ have zero mean and unit variance, their dot product $q \cdot k$ has variance $d_k$. For large $d_k$ (e.g., 128), large dot-product magnitudes push `softmax` into flat saturation regions where gradients approach **zero**. Dividing by $\sqrt{d_k}$ restores unit variance.
- **Causal Mask ($M$):** In decoder LLMs (GPT, LLaMA), $M_{ij} = -\infty$ for $j > i$ so token $i$ cannot peek at future tokens during parallel training.

---

## 2. Multi-Head, Multi-Query (MQA), and Grouped-Query Attention (GQA)

Running $h$ attention heads in parallel ($d_k = d_{\text{model}} / h$) lets the model attend simultaneously to syntactic, coreference, and semantic relationships across different subspaces.

| Attention Variant | Query Heads | Key/Value Heads | KV Cache Memory | Used In |
|---|---|---|---|---|
| **MHA (Multi-Head)** | $H$ | $H$ | $1\times$ (Largest) | GPT-3, LLaMA-1 |
| **MQA (Multi-Query)** | $H$ | $1$ (shared) | $1/H$ (Tiny) | PaLM, Falcon-40B |
| **GQA (Grouped-Query)** | $H$ | $G$ groups ($1 < G < H$) | $G/H$ (Balanced) | **LLaMA-3, Mistral, Qwen** |

---

## 3. Positional Encodings: Sinusoidal vs. RoPE

Self-attention is **permutation-equivariant**—without positional signals, `"dog bites man"` and `"man bites dog"` look identical!
- **Absolute Sinusoidal / Learned:** Adds position vector $P_i$ directly to token embedding $E_i$. Struggles to generalize beyond max training length.
- **RoPE (Rotary Position Embedding):** Rotates $Q_m$ and $K_n$ vectors in 2D complex pairs by angle $m\theta$ and $n\theta$. Because rotation preserves norms and $R_m^T R_n = R_{n-m}$, the dot product $Q_m^T K_n$ depends **strictly on relative offset $(n - m)$**—enabling smooth context-length extension (YaRN / NTK scaling).

---

## 4. Inference Optimization: KV Caching & FlashAttention

```
Autoregressive Decoding Without KV Cache:
  Generating token t recomputes K, V for ALL previous (t-1) tokens -> O(t²) total compute!

With KV Cache:
  Prefill Phase:  Compute K, V for prompt tokens once in parallel.
  Decode Phase:   For each new token, compute q_t, k_t, v_t ONLY for the 1 new token,
                  append (k_t, v_t) to GPU HBM cache, and attend over cached K, V!
                  Complexity per token drops from O(t²) -> O(t), memory-bandwidth bound.
```

### FlashAttention (Training & Prefill Speedup)
Standard attention materializes the huge $N \times N$ matrix $S = QK^T$ in slow GPU High-Bandwidth Memory (HBM), making attention **memory-bandwidth bound** ($O(N^2)$ HBM reads/writes).
**FlashAttention** tiles $Q, K, V$ into fast on-chip **GPU SRAM**, computes softmax incrementally via **online softmax normalization**, and writes only the final output back to HBM—keeping HBM memory **$O(N)$** and cutting runtime 2–4× with **exact** mathematical equivalence!

```python
import torch
import torch.nn as nn
import math

class MinimalCausalSelfAttention(nn.Module):
    def __init__(self, d_model=256, n_heads=4):
        super().__init__()
        assert d_model % n_heads == 0
        self.n_heads = n_heads
        self.d_head = d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model, bias=False)
        self.out = nn.Linear(d_model, d_model, bias=False)

    def forward(self, x):
        B, T, C = x.shape
        q, k, v = self.qkv(x).chunk(3, dim=-1)
        q = q.view(B, T, self.n_heads, self.d_head).transpose(1, 2)
        k = k.view(B, T, self.n_heads, self.d_head).transpose(1, 2)
        v = v.view(B, T, self.n_heads, self.d_head).transpose(1, 2)

        scores = (q @ k.transpose(-2, -1)) / math.sqrt(self.d_head)
        mask = torch.triu(torch.ones(T, T, device=x.device, dtype=torch.bool), diagonal=1)
        scores = scores.masked_fill(mask, float("-inf"))
        attn = torch.softmax(scores, dim=-1)
        y = (attn @ v).transpose(1, 2).contiguous().view(B, T, C)
        return self.out(y)
```

---

## 5. Real-World Use Cases
- **Long-Context LLM Serving (128k+ tokens):** Combining **GQA** (smaller KV cache), **RoPE** (relative position scaling), **FlashAttention-2** (fast prefill), and **PagedAttention** (virtualized KV cache blocks in vLLM).
- **Vision Transformers (ViT) & Multimodal Models:** Patchifying images into token sequences processed by bidirectional self-attention.

---

## 6. Interview Questions & Answers

1. **Why is Transformer training parallelizable across sequence length $N$, whereas decoding is sequential?**
   - *Answer:* During training, all ground-truth target tokens are known upfront, so causal masking lets the GPU compute attention for every position simultaneously in one forward pass. During inference/decoding, token $t+1$ depends on sampling token $t$, forcing sequential one-token-at-a-time generation.

2. **How much memory does a KV cache consume, and how do you calculate it?**
   - *Answer:* $\text{Bytes} = 2 \text{ (K and V)} \times n_{\text{layers}} \times n_{\text{kv\_heads}} \times d_{\text{head}} \times \text{seq\_len} \times \text{batch\_size} \times \text{bytes\_per\_elem}$. Switching from MHA to GQA (e.g., 32 -> 8 KV heads) cuts KV cache memory by **4×**.

3. **Why is FlashAttention faster even though it performs slightly more FLOPs during backward pass (activation recomputation)?**
   - *Answer:* Modern GPUs (A100/H100) have vastly higher arithmetic FLOPs than HBM memory bandwidth. Avoiding $O(N^2)$ reads/writes to slow HBM by fusing operations inside fast SRAM yields huge wall-clock speedups despite recomputing $P$ in the backward pass.

---

## 7. Common Mistakes and Pitfalls
- **Using `view` directly after `transpose` without `.contiguous()`:** Causes runtime shape errors or scrambled dimensions.
- **Applying `mask` *after* `softmax` instead of before:** Violates probability normalization (rows won't sum to 1) and leaks future information.
- **Ignoring Prefill vs. Decode bottlenecks:** Prefill is compute-bound (large matrix multiplies); Decode is memory-bandwidth-bound (streaming the KV cache per token).

---

## Key Takeaways
- **Scaled Dot-Product Attention** scales by $1/\sqrt{d_k}$ to stabilize softmax gradients.
- **GQA + RoPE + KV Cache + FlashAttention** are the four core building blocks of modern production LLMs.
