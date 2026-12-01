Here is your **Ultimate CMSC 723 Exam 1 Cheat Sheet**. It is designed to be written *extremely small* and packed tightly. 

To fit this on one double-sided 8.5" x 11" paper, divide each side of your paper into **two or three columns** (portrait or landscape). Use abbreviations where obvious. 

---

### SIDE 1: FUNDAMENTALS, MATH, & NEURAL LMs

**1. HISTORY & FUNDAMENTALS**
*   **Shannon (1951):** English is predictable (~70% acc for humans vs 4% random). Better prediction = fewer surprises (compression).
*   **Chomsky/Symbolic Era:** "Prob of a sentence is useless." Relied on rules; **failed to generalize**.
*   **Statistical Era (IBM):** Feature engineering, Noisy Channel $e^* = \text{argmax}_e P(f|e)P(e)$. Still hard to generalize.
*   **Neural Era (Bengio 2003):** Introduced dense embeddings. Semantics encoded in low-dimensional space.

**2. N-GRAMS & PROBABILITY MATH**
*   **Chain Rule:** $P(w_1...w_n) = \prod_{i=1}^n P(w_i | w_{<i})$. 
    *   **Log version:** $\log P(w_1...w_n) = \sum_{i=1}^n \log P(w_i | w_{<i})$. Sum prevents underflow.
*   **N-Grams:** Drop prefix context (Markov assumption). Trigram only looks at prev 2 words.
    *   **Storage:** Vocab $V$, sequence $n \rightarrow V^n$ counts (e.g., Trigram $V=5 \rightarrow 5^3 = 125$).
*   **Sparsity:** Unseen n-grams get 0 prob. Fixed via **Smoothing** (steals prob from observed, gives to unseen). Add-1: $P = \frac{C(w_{i-1}, w_i) + 1}{C(w_{i-1}) + V}$.

**3. LOSS & PERPLEXITY (PPL)**
*   **Cross-Entropy Loss (NLL):** $L = -\frac{1}{n} \sum \log q(w_{target} | w_{prefix})$. Avg bits/token.
    *   **Non-One-Hot Target:** If target has 0.9 on $w_t$ and 0.1 on $s$, $L_t = -0.9\log q(w_t) - 0.1\log q(s)$.
*   **Perplexity (PPL):** $PPL = \exp(NLL)$. It is the exponential of the **average per-token cross-entropy loss** over training data. Represents "effective vocab choices".
*   **Overfitting:** Train PPL decreases while Test PPL increases.
*   **&lt;EOS&gt; Token:** Removing `<EOS>` from data leaves PPL largely unaffected; model just doesn't learn termination.

**4. NEURAL LM ARCHITECTURES**
*   **Embeddings:** Replaces one-hot. Encodes semantic similarity. Size $V \times d_e$. 
*   **Fixed-Window NLM (Bengio):** Concats embeddings $h=[c_1;c_2...]$, passes to FF layer with nonlinearity (ReLU/Tanh).
    *   *Traits:* Param count scales linearly with window size $n$. NO weight sharing across positions. Can't represent long prefixes well.
    *   *Stacking:* Stacking linear layers *without* nonlinearities = mathematically a single linear layer (test PPL unchanged).
*   **RNNs:** $h_t = f(W_h h_{t-1} + W_e c_t)$. 
    *   *Traits:* Shares weights across positions. **Bottleneck:** whole prefix encoded in one vector $h_n$.
    *   *Test Time:* Generates 1 token at a time. (Slower than parallel, but uses *less memory* than Transformers).

**5. GRADIENT DESCENT & BACKPROP**
*   **Update Rule:** $\theta_{new} = \theta_{old} - \eta \frac{\partial L}{\partial \theta}$. ($\eta$ = learning rate).
*   **Chain Rule:** Starts at output layer ($\frac{\partial L}{\partial o}$) *before* computing partials further down. Partials are cached.
*   **Residual Connections:** $y = x + F(x) \rightarrow \frac{\partial L}{\partial x} = \frac{\partial L}{\partial y} + \frac{\partial L}{\partial y}\frac{\partial F}{\partial x}$. Prevents vanishing gradients because gradient flows via $\frac{\partial L}{\partial y}$ even if $\frac{\partial F}{\partial x}$ is near 0.
*   **Loss Scaling:** If loss is scaled by scalar $c$ ($L = c*L$), the **entire gradient** (all params) is scaled by $c$.
*   **PyTorch Loop:** `loss.backward()` $\rightarrow$ `optimizer.step()`.
*   **Linear Layers in PyTorch:** Must be in `__init__`. If defined in `forward`, optimizer does not update them (weights reset every pass). `nn.LogSoftmax` requires `dim=1` for batch output $[B, V]$.

---

### SIDE 2: TRANSFORMERS, SCALING, & ADVANCED CONCEPTS

**6. TRANSFORMERS & SELF-ATTENTION**
*   **Attention Equation:** $H = \text{Softmax}(\text{mask}(QK^T)) V$. 
    *   Weights for pos $t$ are a Softmax over **dot products between $q_t$ and all key vectors**.
*   **Parameter Sharing:** Each *head* has its own unique $W_q, W_k, W_v$ matrices that are shared across *all positions*.
*   **Shapes:** Output layer: $h_t \in \mathbb{R}^d$. Softmax matrix $W \in \mathbb{R}^{V \times d}$. Logits = $W h_t \in \mathbb{R}^V$.
*   **Majority of Params:** As models scale, the **Feed-Forward layers ($W_z$)** after attention contribute the *most* parameters.
*   **KV Cache:** Primary goal is to **avoid redundant computations at test time**. (Transformers generate 1 by 1 at test time, taking *more memory* than RNNs due to this cache).

**7. MASKS & CONFIGURATIONS**
*   **Decoder (Causal):** Mask sets all entries **above the diagonal to $-\infty$**. 
*   **Encoder-Only (BERT):** Uses **unmasked** self-attention. Training loss is NLL of *only the correct masked words*. Masking only 1 token per seq is awful: 1 prediction per seq = training time massively increases.
*   **Encoder-Decoder:** Cross-attention is **unmasked** (looks at whole encoder). Value vectors come from **encoder's final layer**.
*   **Prefix LM Mask:** Prompt tokens attend to ALL prompt tokens. Response tokens attend to ALL prompt + EARLIER response tokens.
*   **Local Attention (Sliding Window):** Context size = $L \times W$. (e.g., 4 layers, window 8 $\rightarrow$ final layer $h_t$ sees $4 \times 8 = 32$ tokens).

**8. POSITIONAL ENCODINGS**
*   **Additive Absolute:** Added to word embeddings. Limitations: incompatible with length extrapolation.
*   **RoPE & ALiBi:** ALiBi modifies pre-softmax scores $QK^T$. RoPE uses fixed constants controlling rotation frequencies.
*   **NoPE (No Positional Encoding):** Works in causal (masked) self-attention because the mask *leaks position* (fraction of uniform values gives position).
    *   **CRITICAL:** If you omit position embeddings in an **unmasked** (Encoder) model, it crashes/fails (test accuracy significantly reduced) because unmasked attention has no position leakage!

**9. TOKENIZATION & GENERATION**
*   **Byte-level (UTF-8):** Smaller vocabulary, but longer sequences.
*   **Subword (BPE):** Merge most frequent pair and add to vocabulary. Needs exposure to `<UNK>` during training to handle unseen words.
*   **Decoding:** 
    *   *Greedy:* argmax at each step. Running multiple times yields *same* output. 
    *   *Sampling:* Can generate tokens with low probabilities under predicted distribution. Yields *different* outputs. Usually higher perplexity than greedy (greedy favors safe/common text).

**10. SCALING LAWS (Chinchilla)**
*   **Compute Equation:** $C = 6ND$ ($C$=FLOPs, $N$=params, $D$=tokens).
*   **Fixed Budget Insight:** When increasing model size, the **total number of parameters matters more** than where they are placed (layers vs hidden size).
*   **U-Shaped Curve:** $L(N,D) = E + A/N^\alpha + B/D^\beta$. Penalty for too small model ($A/N^\alpha$) and not enough data ($B/D^\beta$).
*   **Chinchilla Golden Ratio:** ~20 tokens per parameter. 
    *   *Multiplier Math:* A 10x increase in compute ($10 \approx 3.1 \times 3.1$) means increasing model size by **3.1x** and data size by **3.1x**.
*   **Emergent Properties:** Chain-of-thought, in-context learning. (*Code repo generation is NOT emergent pretraining property*).

**11. PRE/POST-TRAINING & MoE**
*   **Pretraining:** Autoregressive Next-word. Causal mask.
*   **Post-training (SFT):** Instruction following. Uses Chat Template. Uses a **Loss Mask** so it only calculates gradients/loss on the Assistant's response tokens (not the prompt).
*   **Mixture of Experts (MoE):** Replaces FF layer $W_z$ with $N$ experts. Router $g_t = \text{Softmax}(W_r x_t)$ picks top-$k$.
    *   *Training:* Top-$k$ is non-differentiable. Gradient passes through router Softmax scores to change ranking.
    *   *Speed:* Much faster for batch size 1 or 1000s. Ties dense models at medium batch sizes (~100).
