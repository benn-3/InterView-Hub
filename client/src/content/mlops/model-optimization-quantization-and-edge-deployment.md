---
title: Model Optimization, Quantization (INT8/INT4), Distillation, and Edge Serving
subject: MLOps and AI Engineering
category: Artificial Intelligence & Data
difficulty: hard
importance: medium
estimatedMinutes: 15
tags:
  - mlops
  - quantization
  - distillation
  - onnx
  - tensorrt
---

# Model Optimization, Quantization (INT8/INT4), Distillation, and Edge Serving

## Learning Objectives
- Shrink model memory footprint and speed up inference using **Quantization** (PTQ vs. QAT, INT8, INT4, AWQ/GPTQ).
- Transfer capability from large teacher models into fast student models via **Knowledge Distillation**.
- Contrast **Pruning**, **ONNX Runtime**, and **TensorRT** compiler graph optimizations.
- Identify when inference is **Compute-Bound** vs. **Memory-Bandwidth-Bound** and pick the right optimization.

---

## 1. Why Optimize Models After Training?

Training prioritizes flexibility and convergence (`BF16`/`FP32` on multi-GPU clusters). Serving prioritizes **throughput (tokens/sec or QPS), p99 latency, and hardware cost ($/1M requests)**.

Crucially, autoregressive LLM token generation is **Memory-Bandwidth-Bound**—at batch size 1, the GPU spends most of its time streaming gigabytes of weights from HBM into compute cores rather than doing math. Cutting weights from **16-bit (FP16)** to **4-bit (INT4)** cuts weight memory traffic by **4×**, yielding ~2.5–3.5× faster single-stream generation while fitting a 70B model onto a single 48 GB GPU!

---

## 2. Quantization: PTQ vs. QAT (and LLM INT4 Methods)

Quantization maps continuous floating-point weights/activations to low-bit integers using scale $S$ and zero-point $Z$:
$$x_{\text{int}} = \text{round}\left(\frac{x_{\text{float}}}{S}\right) + Z$$

| Method | When Applied | Calibration / Training Needed | Quality Retention | Best Use Case |
|---|---|---|---|---|
| **Dynamic PTQ** | Post-training; activations quantized on the fly | None | Good for INT8 linear layers | CPU serving (`torch.ao.quantization`, ONNX) |
| **Static PTQ** | Post-training; activations calibrated on ~100–500 representative samples | Small calibration dataset | High at INT8 | Vision CNNs & TensorRT INT8 |
| **AWQ / GPTQ (Weight-Only INT4)** | Post-training for LLMs (4-bit weights, 16-bit activations) | ~128 calibration prompts | **Minimal perplexity loss** (AWQ protects ~1% salient weight channels!) | High-speed LLM serving (`vLLM`, `llama.cpp`) |
| **QAT (Quantization-Aware Training)** | Simulates rounding noise (`fake_quant`) inside forward pass during fine-tuning | Full/partial retraining | **Highest** (even at INT4) | Strict edge accuracy (mobile vision/speech) |

---

## 3. Knowledge Distillation & Pruning

- **Knowledge Distillation:** Train a compact **Student** model to mimic both true labels (**Hard Targets**) and the richer probability distribution (**Soft Targets** smoothed with temperature $T$) of a huge **Teacher** ensemble:
  $$\mathcal{L}_{\text{KD}} = (1 - \alpha)\mathcal{L}_{\text{CE}}(y, \sigma(z_s)) + \alpha T^2 \, D_{\text{KL}}\left(\sigma(z_t / T) \,\|\, \sigma(z_s / T)\right)$$
  *Why soft targets help:* Knowing that a Chihuahua looks 1000× more like a Muffin than an Airplane carries rich "dark knowledge" about class similarity!
- **Pruning:**
  - *Unstructured Pruning:* Zeros individual weights (`80% sparse`), shrinking file size but rarely speeding up GPUs unless hardware supports structured sparsity (e.g., NVIDIA Ampere **2:4 Sparsity**).
  - *Structured Pruning:* Removes entire attention heads, channels, or Transformer layers—yielding immediate dense speedups.

---

## 4. Graph Compilation: ONNX Runtime & TensorRT

```python
# Exporting PyTorch model to ONNX & running with ONNX Runtime
import torch
import onnxruntime as ort

# 1. Export static/dynamic-axis graph once in CI
torch.onnx.export(
    model.eval(),
    dummy_input,
    "classifier.onnx",
    input_names=["input"],
    output_names=["logits"],
    dynamic_axes={"input": {0: "batch_size"}, "logits": {0: "batch_size"}},
    opset_version=17,
)

# 2. Serve with optimized C++ execution providers (CPU/CUDA/TensorRT)
session = ort.InferenceSession("classifier.onnx", providers=["CPUExecutionProvider"])
outputs = session.run(None, {"input": numpy_batch})
```
**Graph Optimizations Performed Automatically by ONNX Runtime / TensorRT:**
- **Operator Fusion:** Merges `Conv2d + BatchNorm + ReLU` into a single GPU kernel, eliminating intermediate HBM memory round-trips.
- **Constant Folding & Dead-Code Elimination:** Precomputes static subgraphs at compile time.
- **FP16/INT8 Kernel Auto-Tuning:** Benchmarks hardware-specific CUDA kernels for your exact GPU architecture (`A10G`, `L4`, `T4`).

---

## 5. Real-World Use Cases
- **On-Device Mobile & Edge Vision:** Quantizing YOLOv8 / MobileNet via Static PTQ/QAT to TensorRT / CoreML / TFLite INT8 to run real-time detection under 15ms on edge hardware.
- **Cost-Effective Self-Hosted LLMs:** Serving AWQ 4-bit quantized 70B or 8B models via `vLLM` / `TensorRT-LLM` to cut GPU cluster spend by 50–70% with negligible quality drop.

---

## 6. Interview Questions & Answers

1. **Why do weight-only INT4 methods (like AWQ) work so well for LLMs without quantizing activations to INT4?**
   - *Answer:* LLM activations contain extreme "outlier features" (values 100× larger than typical channels) that cause massive quantization error if compressed to 4 bits. Meanwhile, single-request LLM decoding is bottlenecked by *weight* memory bandwidth—so keeping weights at INT4 and activations at FP16 captures almost the full speed/VRAM win while preserving accuracy.

2. **Why can't TensorRT engines compiled on an NVIDIA T4 be copied directly to an H100 server?**
   - *Answer:* TensorRT compiles hardware-specific CUDA kernels tuned for the exact GPU compute capability and SM architecture (`sm_75` vs `sm_90`). Always compile TensorRT `.plan` engines on the target GPU family (or export portable ONNX and compile at container startup/build).

3. **How does Knowledge Distillation differ from Pruning and Quantization?**
   - *Answer:* Quantization lowers numerical bit precision; Pruning deletes weights/layers from an existing topology; **Distillation** trains a completely smaller, faster student architecture from scratch (or smaller checkpoint) using a large teacher's soft logits or synthetic CoT outputs.

---

## 7. Common Mistakes and Pitfalls
- **Calibrating Static PTQ on random Gaussian noise instead of real representative data:** Produces distorted activation scale factors and severe accuracy drops.
- **Deploying unstructured 90% sparse matrices expecting 10× speedup on standard GPUs:** Standard dense GEMM kernels still multiply zeros unless converted to specialized sparse formats (e.g., 2:4 semi-structured sparsity).
- **Forgetting `dynamic_axes` during ONNX export:** Hardcodes `batch_size=1` into the exported graph, crashing production batches.

---

## Key Takeaways
- Identify your bottleneck first: **Memory-Bandwidth-Bound** (LLM decode -> **INT4 weight quantization**) vs. **Compute-Bound** (Vision/Prefill -> **FP16/INT8 + TensorRT kernel fusion**).
- **AWQ/GPTQ**, **Knowledge Distillation**, and **ONNX/TensorRT operator fusion** can deliver 2–4× latency and cost wins in production.
