---
title: LLM Alignment (RLHF, DPO) and Parameter-Efficient Fine-Tuning (LoRA & QLoRA)
subject: LLMs and Generative AI
category: Artificial Intelligence & Data
difficulty: hard
importance: high
estimatedMinutes: 16
tags:
  - llms
  - rlhf
  - dpo
  - lora
  - qlora
---

# LLM Alignment (RLHF, DPO) and Parameter-Efficient Fine-Tuning (LoRA & QLoRA)

## Learning Objectives
- Trace the three-stage LLM post-training pipeline: Pre-training -> Supervised Fine-Tuning (SFT) -> Preference Alignment.
- Compare **RLHF (Reward Model + PPO)** with **DPO (Direct Preference Optimization)**.
- Explain **LoRA** and **QLoRA** mathematically (low-rank adapters, NF4 quantization, double quantization).
- Decide when to use **Prompting vs. RAG vs. Fine-Tuning (SFT/LoRA)** in system design interviews.

---

## 1. From Base Model to Helpful Assistant

A base LLM trained solely on next-token prediction over web text predicts plausible continuations, not helpful answers (if you ask *"What is the capital of France?"*, a base model might reply *"What is the capital of Germany?"* because it looks like a quiz sheet!).

```
Stage 1: Pre-Training (Self-Supervised)   ──► Broad world knowledge & language fluency
Stage 2: SFT (Supervised Fine-Tuning)     ──► Teaches chat format, instruction following, Q&A style
Stage 3: Preference Alignment (RLHF/DPO)  ──► Ranks "chosen" vs "rejected" responses (helpfulness, safety)
```

---

## 2. RLHF (PPO) vs. Direct Preference Optimization (DPO)

### Classic RLHF Pipeline (InstructGPT)
1. **Train a Reward Model ($r_\phi(x, y)$):** Humans rank response pairs $(y_w \succ y_l)$ for prompt $x$. The reward model learns via the **Bradley-Terry** pairwise loss:
   $$\mathcal{L}_{\text{RM}} = -\mathbb{E}\left[\log \sigma\left(r_\phi(x, y_w) - r_\phi(x, y_l)\right)\right]$$
2. **Optimize Policy via PPO:** Fine-tune the LLM $\pi_\theta$ to maximize reward while adding a **KL-divergence penalty** against the frozen SFT reference model $\pi_{\text{ref}}$ so the model doesn't "reward hack" into gibberish:
   $$\max_{\pi_\theta} \mathbb{E}\left[r_\phi(x, y) - \beta \, D_{\text{KL}}\left(\pi_\theta(y \mid x) \,\|\, \pi_{\text{ref}}(y \mid x)\right)\right]$$
   *Drawback:* Requires holding **4 models in GPU memory** simultaneously (Policy, Reference, Reward, Critic/Value) and unstable PPO hyperparameter tuning.

### Direct Preference Optimization (DPO)
**DPO** proves mathematically that the optimal RLHF policy has a closed-form relationship to the reward function—letting us **skip training a separate Reward Model and skip RL/PPO completely!** DPO optimizes a simple supervised classification-style loss directly on preference pairs $(x, y_w, y_l)$:

$$\mathcal{L}_{\text{DPO}}(\pi_\theta; \pi_{\text{ref}}) = -\mathbb{E}\left[ \log \sigma\left( \beta \log \frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta \log \frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)} \right) \right]$$

---

## 3. Parameter-Efficient Fine-Tuning: LoRA & QLoRA

Full fine-tuning of a 70B LLM updates all weights and requires terabytes of optimizer VRAM. **LoRA (Low-Rank Adaptation)** freezes the pretrained matrix $W_0 \in \mathbb{R}^{d \times k}$ and injects a tiny trainable low-rank update $\Delta W = B A$:

$$h = W_0 x + \frac{\alpha}{r} B A x, \qquad B \in \mathbb{R}^{d \times r},\; A \in \mathbb{R}^{r \times k},\; r \ll \min(d, k)$$

- $A$ is initialized with Gaussian noise; $B$ is initialized to **zeros**, so at step 0, $\Delta W = 0$ and the model starts identically to the pretrained weights.
- **Zero Inference Latency Overhead:** After training, merge weights once: $W_{\text{merged}} = W_0 + \frac{\alpha}{r}BA$! Or keep adapters hot-swappable per tenant (`vLLM` multi-LoRA).
- **QLoRA:** Quantizes frozen base weights $W_0$ to **4-bit NormalFloat (NF4)** (information-theoretically optimal for normally distributed weights), applies **Double Quantization** on scaling constants, and dequantizes on the fly to BF16 during forward/backward passes through the BF16 LoRA adapters.

```python
# Typical LoRA configuration targeting all Transformer linear projections
from peft import LoraConfig

lora_config = LoraConfig(
    r=16,                        # Adapter rank (8, 16, 32 common)
    lora_alpha=32,               # Scaling factor (alpha / r = 2.0)
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM",
)
```

---

## 4. Decision Framework: Prompting vs. RAG vs. Fine-Tuning

| Need | Best Approach | Why |
|---|---|---|
| Dynamic / private / real-time facts (company docs, tickets) | **RAG** | Fine-tuning does not reliably inject fresh facts & risks stale hallucinations |
| Strict output style, domain jargon, SQL/code dialect, or latency/cost distillation | **Fine-Tuning (LoRA/SFT)** | Encodes behavior directly into weights, shrinking huge system prompts |
| Tone, refusal calibration, concise vs. verbose answers | **DPO / RLHF** | Directly teaches relative preference boundaries |

---

## 5. Real-World Use Cases
- **Multi-Tenant Enterprise Copilots:** Serving one frozen 8B/70B base model in GPU memory while dynamically loading lightweight LoRA adapters per customer workflow.
- **Distilling GPT-4 Workflows to Small Models:** Generating synthetic `(prompt, verified_output)` pairs and fine-tuning a small 8B model via QLoRA/SFT for 10× cheaper, low-latency production inference.

---

## 6. Interview Questions & Answers

1. **Why is LoRA Matrix $B$ initialized to zero while Matrix $A$ uses random Gaussian initialization?**
   - *Answer:* If both $A$ and $B$ were zero, gradients would vanish symmetrically (`dL/dA = 0` and `dL/dB = 0`). Initializing $A$ randomly and $B = 0$ ensures $\Delta W = BA = 0$ at step 0 (preserving pretrained behavior) while letting non-zero gradients flow immediately into $B$ and subsequently into $A$.

2. **What is "Reward Hacking" in RLHF and how does the KL penalty prevent it?**
   - *Answer:* Left unconstrained, PPO discovers adversarial phrases (excessive flattery, weird formatting, length inflation) that fool the Reward Model into giving high scores while degrading true quality. The KL term penalizes drifting too far from the coherent $\pi_{\text{ref}}$ SFT distribution.

3. **Why shouldn't you use Fine-Tuning as your primary way to teach an LLM new daily facts?**
   - *Answer:* Fine-tuning updates weights probabilistically (still prone to hallucinations and **Catastrophic Forgetting** of general capabilities) and lacks provenance citations. **RAG** gives instant updates, access control (RBAC per user), and grounded source citations.

---

## 7. Common Mistakes and Pitfalls
- **Only applying LoRA to `q_proj` and `v_proj`:** Research (QLoRA paper) shows targeting **all** linear layers (including MLP `gate/up/down_proj`) is crucial to match full fine-tuning quality.
- **Ignoring Catastrophic Forgetting:** Over-training SFT on narrow formatting without mixing ~5–10% general instruction replay data degrades coding/reasoning skills.
- **Masking prompt tokens improperly in SFT loss:** Failing to set label IDs for the prompt prefix to `-100` trains the model to memorize user prompts instead of assistant completions.

---

## Key Takeaways
- **DPO** eliminates PPO's Reward Model and RL loop instability while optimizing the same KL-constrained preference objective.
- **LoRA / QLoRA** slashes trainable parameters and VRAM by 10–100×, with zero merged inference overhead.
- Use **RAG for knowledge**, **SFT/LoRA for style/skill**, and **DPO for alignment**.
