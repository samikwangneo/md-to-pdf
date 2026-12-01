Here is the final section on **Scaling Laws & Exam Review**, carefully formatted and condensed so that it perfectly matches the size, depth, and visual weight of the other sections in your master study guide.

---

## XIII. Exam 1 Review & Scaling Laws

### Exam Logistics & Topic Updates
*   **Format:** 40 multiple-choice questions, 75 minutes.
*   **Cheat Sheet:** Allowed. Must be strictly **handwritten**, front and back (both sides), on standard $8.5" \times 11"$ paper.
*   **Key Focus Areas for Exam:** KV Cache, Mixture of Experts (MoE), Attention Masks vs. Loss Masks.
*   *Crucial Update:* While last year focused on RoPE and ALiBi, this year's focus is on **NoPE (No Positional Encoding)** and how masked attention leaks positional info.

### Scaling Laws Theory & FLOPs Math
*   **Core Observation:** Bigger models trained on more data scale predictably. We can predict the performance of massive, expensive models by training many small models, plotting their loss on a log-log graph ($\log(\text{Loss})$ vs. $\log(\text{Compute})$), and **extrapolating** the line.
*   **Training Compute ($C$):** Measured in **FLOPs** (Floating Point Operations—multiplies and adds).
    *   A standard matrix projection $y = Wx$ requires roughly **$2 \times$ the number of weights** in FLOPs.
    *   **Forward Pass:** Requires **$2N$ FLOPs** per token (where $N$ is total parameters).
    *   **Backward Pass:** Requires **$4N$ FLOPs** per token (to compute both $\frac{dL}{dW}$ and $\frac{dL}{dx}$).
    *   **Total Compute Equation:** $6N$ FLOPs per token. To train over a full dataset of $D$ tokens, the total compute budget is **$C = 6ND$**.

### Chinchilla Optimal Allocation & The Scaling Equation
*   **The Chinchilla Golden Rule:** For a fixed compute budget $C$, plotting loss against model size ($N$) creates a U-shaped curve. The left side fails because the *model is too small*; the right side fails because there is *not enough data*. DeepMind trained 400+ models and found the optimal minimum point is a ratio of **20 training tokens per parameter**.
*   **The Scaling Law Equation:** Mathematically predicts the loss of any $N$ and $D$ configuration:
    $$L(N, D) = E + \frac{A}{N^\alpha} + \frac{B}{D^\beta}$$
    *   **$E$:** Entropy of text given a perfect model (the irreducible theoretical minimum loss).
    *   **$\frac{A}{N^\alpha}$:** Model penalty (added loss if the parameter count $N$ is too small).
    *   **$\frac{B}{D^\beta}$:** Data penalty (added loss if the dataset size $D$ is too small).
    *   *Empirical Constants:* $E=1.82$, $A=482$, $B=2085$, $\alpha=0.35$, $\beta=0.37$.
