---
title: Distributed Training, Mixed Precision (BF16/FP16), DDP, and FSDP/ZeRO
subject: Deep Learning
category: Artificial Intelligence & Data
difficulty: hard
importance: medium
estimatedMinutes: 15
tags:
  - deep-learning
  - distributed-training
  - mixed-precision
  - ddp
  - fsdp
---

# Distributed Training, Mixed Precision (BF16/FP16), DDP, and FSDP/ZeRO

## Learning Objectives
- Compare **FP32**, **FP16** (plus dynamic Loss Scaling), and **BF16** for mixed-precision GPU training.
- Calculate GPU VRAM memory budgets (Weights, Gradients, Optimizer States, and Activations).
- Contrast **Data Parallelism (DDP)**, **ZeRO / FSDP**, **Tensor Parallelism**, and **Pipeline Parallelism**.
- Apply **Gradient Accumulation** and **Activation Checkpointing** to fit large models on limited GPUs.

---

## 1. Mixed Precision Training: FP32 vs. FP16 vs. BF16

Modern NVIDIA Tensor Cores run matrix multiplications 2–8× faster in 16-bit formats while cutting activation/weight memory in half:

| Format | Sign / Exponent / Mantissa Bits | Dynamic Range | Precision | Needs Loss Scaling? |
|---|---|---|---|---|
| **FP32** | `1 / 8 / 23` | Wide ($\sim 10^{\pm 38}$) | High | No |
| **FP16** | `1 / 5 / 10` | **Narrow** (underflows below $\sim 6\times 10^{-5}$) | Moderate | **Yes** (`GradScaler`) |
| **BF16** (Brain Float) | `1 / 8 / 7` | **Same wide range as FP32!** | Lower mantissa | **No** |

**Rule of Thumb:** On Ampere/Hopper GPUs (A100, H100, RTX 30xx/40xx+), prefer **`torch.bfloat16`** for stable LLM/Transformer training without FP16 overflow/underflow tuning, while keeping **FP32 master weights** inside AdamW for tiny parameter updates.

---

## 2. Where Does GPU Memory Actually Go?

A common mistake is thinking a "7B parameter model in FP16 takes 14 GB to train." In mixed-precision **AdamW**, each parameter $\Psi$ consumes **16 bytes** *before* activations:
- **FP16/BF16 Weights:** $2\Psi$ bytes
- **FP16/BF16 Gradients:** $2\Psi$ bytes
- **FP32 Optimizer States** (Master weights $4\Psi$ + Adam momentum $m$ $4\Psi$ + variance $v$ $4\Psi$): $12\Psi$ bytes!
- **Total Static Model State = $16\Psi$ bytes** -> For a 7B model, $7 \times 16 = \mathbf{112\text{ GB}}$ *plus* activation memory!

---

## 3. Distributed Parallelism Strategies

```
1. DDP (DistributedDataParallel):
   Each GPU holds a FULL replica of weights + gradients + optimizer states.
   Processes different mini-batches -> AllReduce syncs gradients across GPUs.

2. ZeRO / FSDP (Fully Sharded Data Parallel):
   • Stage 1: Shards Optimizer States across N GPUs (4x+ state reduction)
   • Stage 2: Shards Optimizer States + Gradients
   • Stage 3 (FSDP): Shards Weights + Gradients + Optimizer States!
     Each GPU AllGathers layer weights right before forward/backward, then frees them.

3. Tensor Parallelism (TP):
   Splits individual linear weight matrices column/row-wise across GPUs (needs fast NVLink).

4. Pipeline Parallelism (PP):
   Places Layers 1-8 on GPU 0, Layers 9-16 on GPU 1 (micro-batching minimizes idle "bubble").
```

### PyTorch Mixed-Precision & Gradient Accumulation Pattern

```python
import torch

# Simulate global batch_size = micro_batch * accum_steps without extra VRAM
accum_steps = 4
optimizer.zero_grad(set_to_none=True)

for step, (inputs, targets) in enumerate(dataloader):
    with torch.amp.autocast(device_type="cuda", dtype=torch.bfloat16):
        logits = model(inputs)
        loss = criterion(logits, targets) / accum_steps

    loss.backward()

    if (step + 1) % accum_steps == 0:
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        optimizer.zero_grad(set_to_none=True)
```

---

## 4. Activation Checkpointing (Trading Compute for Memory)
Storing every layer's intermediate activations for backpropagation can exceed model weight memory at long context lengths. **Activation (Gradient) Checkpointing** drops intermediate activations during the forward pass and **recomputes** them on the fly during the backward pass—cutting activation VRAM by **~60–80%** at the cost of roughly **20–30%** extra compute time.

---

## 5. Real-World Use Cases
- **Multi-Node LLM Pre-Training (3D Parallelism):** Combining Tensor Parallelism inside an 8×H100 NVLink node, Pipeline Parallelism across nodes, and FSDP/ZeRO-1 across data-parallel replicas.
- **Single-GPU Fine-Tuning:** Pairing `BF16` autocast + Gradient Accumulation + Activation Checkpointing + LoRA/QLoRA to fine-tune 7B–13B models on a single 24 GB GPU.

---

## 6. Interview Questions & Answers

1. **Why is `DistributedDataParallel` (DDP) much faster than the legacy `DataParallel` (DP) in PyTorch?**
   - *Answer:* `DataParallel` is single-process multi-threaded (bottlenecked by Python's GIL) and gathers outputs onto GPU 0 causing severe memory/compute imbalance. `DDP` spawns one process per GPU and uses **Ring-AllReduce** (NCCL) to overlap gradient communication with backward-pass computation.

2. **Why divide the loss by `accum_steps` when using Gradient Accumulation?**
   - *Answer:* Standard loss functions average over the micro-batch. Accumulating $K$ unscaled `.backward()` calls sums $K$ averages—multiplying effective gradients (and learning rate!) by $K$. Dividing by `accum_steps` ensures identical gradients to a single large batch.

3. **When should you use Tensor Parallelism (TP) instead of FSDP?**
   - *Answer:* When a single layer's parameters/activations don't fit on one GPU or when low-latency single-batch inference requires splitting work across GPUs. Because TP executes two `AllReduce` collectives *per Transformer layer*, it requires ultra-high-bandwidth intra-node **NVLink**; over slower Ethernet/PCIe, FSDP or Pipeline Parallelism scales much better.

---

## 7. Common Mistakes and Pitfalls
- **Using FP16 without `GradScaler`:** Tiny gradients underflow to `0.0`, stalling learning silently.
- **Wrapping `BatchNorm` in DDP without `SyncBatchNorm`:** Each GPU computes stats only on its local micro-batch instead of global batch stats.
- **Evaluating `loss.item()` without dividing or unscaling during Gradient Accumulation:** Misreports training loss metrics by `1 / accum_steps`.

---

## Key Takeaways
- **BF16** offers FP32's dynamic range without FP16's underflow headaches.
- **AdamW** takes ~16 bytes/parameter in mixed precision; **ZeRO / FSDP** shards this redundancy across GPUs.
- **Gradient Accumulation** and **Activation Checkpointing** unlock large effective batch sizes and context lengths on constrained VRAM.
