---
title: Adversarial Search, Minimax, Alpha-Beta Pruning, and Monte Carlo Tree Search
subject: Artificial Intelligence
category: AI & Machine Learning
difficulty: hard
importance: high
estimatedMinutes: 15
tags:
  - ai
  - adversarial-search
  - minimax
  - alpha-beta-pruning
  - mcts
---

# Adversarial Search, Minimax, Alpha-Beta Pruning, and Monte Carlo Tree Search

## Learning Objectives
- Model two-player zero-sum deterministic games using game trees and the Minimax algorithm.
- Optimize Minimax search depth using Alpha-Beta pruning and move ordering.
- Handle stochastic games using Expectimax and bounded-depth heuristic evaluation functions.
- Understand how Monte Carlo Tree Search (MCTS) and UCB1 balance exploration and exploitation in massive branching-factor games.

---

## 1. Adversarial Search and the Minimax Algorithm

In multi-agent competitive environments (Chess, Checkers, Go, Tic-Tac-Toe), an opponent actively works to minimize your reward. **Minimax** models a two-player **zero-sum** game where one player's gain is the opponent's exact loss ($U_{\text{MAX}}(s) = -U_{\text{MIN}}(s)$).

- **MAX Player:** Chooses the action leading to the child state with the **highest** backed-up utility.
- **MIN Player:** Assumes optimal adversarial play and chooses the child state with the **lowest** backed-up utility.

$$\text{Minimax}(s) = \begin{cases}
\text{Utility}(s) & \text{if Terminal}(s) \\
\max_{a \in A(s)} \text{Minimax}(\text{Result}(s, a)) & \text{if Player}(s) = \text{MAX} \\
\min_{a \in A(s)} \text{Minimax}(\text{Result}(s, a)) & \text{if Player}(s) = \text{MIN}
\end{cases}$$

Standard Minimax explores the entire game tree in $O(b^m)$ time (branching factor $b$, depth $m$), which is intractable for Chess ($b \approx 35$, $m \approx 80$).

---

## 2. Alpha-Beta Pruning

**Alpha-Beta Pruning** computes the **exact same Minimax decision** while skipping subtrees that cannot possibly influence the root choice.

```
Track two bounds along the current DFS path:
  α (alpha) = Best (highest) value MAX can guarantee so far on this path.
  β (beta)  = Best (lowest) value MIN can guarantee so far on this path.

Pruning Condition:
  • At a MIN node: if current value v <= α, prune remaining siblings (MAX won't allow reaching this MIN node).
  • At a MAX node: if current value v >= β, prune remaining siblings (MIN won't allow reaching this MAX node).
```

With **perfect move ordering** (exploring strongest moves first), Alpha-Beta reduces effective branching from $O(b^m)$ down to **$O(b^{m/2})$**—doubling the searchable depth for the same compute budget.

### Python Implementation: Alpha-Beta with Depth Cutoff

```python
def alphabeta(state, depth, alpha, beta, maximizing_player, game):
    if depth == 0 or game.is_terminal(state):
        return game.evaluate(state), None

    best_move = None
    if maximizing_player:
        max_eval = float('-inf')
        for move in game.ordered_moves(state):
            eval_score, _ = alphabeta(game.apply(state, move), depth - 1, alpha, beta, False, game)
            if eval_score > max_eval:
                max_eval, best_move = eval_score, move
            alpha = max(alpha, eval_score)
            if beta <= alpha:
                break  # Beta cutoff
        return max_eval, best_move
    else:
        min_eval = float('inf')
        for move in game.ordered_moves(state):
            eval_score, _ = alphabeta(game.apply(state, move), depth - 1, alpha, beta, True, game)
            if eval_score < min_eval:
                min_eval, best_move = eval_score, move
            beta = min(beta, eval_score)
            if beta <= alpha:
                break  # Alpha cutoff
        return min_eval, best_move
```

---

## 3. Handling Depth Limits, Horizon Effect, and Chance

1. **Evaluation Functions & Quiescence Search:** Since we cannot reach terminal leaves in Chess, we stop at a cutoff depth $d$ and estimate board value with `evaluate(state)`. Stopping mid-capture causes the **Horizon Effect** (pushing an inevitable bad event just past depth $d$). **Quiescence search** extends depth slightly on "noisy" tactical positions (captures, checks) until the board is quiet.
2. **Expectimax (Stochastic Games):** Games with dice or imperfect adversaries replace MIN nodes with **CHANCE nodes** computing expected value: $\sum_i P(s_i) \cdot V(s_i)$. Note that standard Alpha-Beta pruning breaks on Expectimax unless utility bounds are strictly known.

---

## 4. Monte Carlo Tree Search (MCTS)

In Go ($b \approx 250$), hand-crafting an accurate static `evaluate(state)` is nearly impossible. **MCTS** builds an asymmetric search tree guided by randomized playouts (rollouts) across 4 phases per iteration:

1. **Selection:** Traverse from root using **UCB1 (Upper Confidence Bound for Trees)** until reaching an expandable node:
   $$\text{UCB1}(i) = \frac{w_i}{n_i} + c \sqrt{\frac{\ln N}{n_i}}$$
   - $\frac{w_i}{n_i}$: Exploitation term (win rate of child $i$).
   - $c \sqrt{\frac{\ln N}{n_i}}$: Exploration bonus for less-visited nodes ($N$ = parent visits).
2. **Expansion:** Add one or more unvisited child states to the tree.
3. **Simulation (Rollout):** Play random (or fast policy) moves from the new node to a terminal game state.
4. **Backpropagation:** Propagate win/loss outcome back up the selected path, updating $w_i$ and $n_i$.

*(Modern systems like AlphaZero replace random rollouts with a learned neural policy + value network.)*

---

## 5. Comparison Table

| Algorithm | Game Type | Uses Heuristic Eval? | Complexity / Scaling | Key Limitation |
|---|---|---|---|---|
| **Minimax** | Deterministic, 2-player | Only at cutoff | $O(b^m)$ | Explodes exponentially with depth |
| **Alpha-Beta** | Deterministic, 2-player | Yes (plus move ordering) | $O(b^{m/2})$ best case | Requires strong domain heuristic & move order |
| **Expectimax** | Stochastic (dice, uncertainty) | Yes | $O(b^m \cdot c^m)$ | Cannot easily prune without utility bounds |
| **MCTS (UCT)** | High branching factor (Go, Strategy) | Optional (uses rollouts) | Anytime algorithm | Slow on tactical "narrow traps" without policy net |

---

## 6. Real-World Use Cases
- **Board & Strategy Video Game AI:** Tactical decision trees in turn-based strategy games and real-time simulation planning.
- **Automated Penetration Testing & Cyber Defense:** Modeling attacker-defender moves as adversarial zero-sum or Stackelberg security games.
- **Chemical Synthesis & Theorem Proving:** AlphaZero-style MCTS searches reaction pathways or proof steps over massive action spaces.

---

## 7. Interview Questions & Answers

1. **Does Alpha-Beta pruning ever return a different move than full Minimax?**
   - *Answer:* Never—assuming the same depth limit, evaluation function, and tie-breaking rules. It only prunes branches mathematically proven to be worse than an already guaranteed option.

2. **Why does move ordering matter so much for Alpha-Beta pruning?**
   - *Answer:* If the worst moves are inspected first, no cutoffs occur and runtime stays $O(b^m)$. Ordering captures, killer moves, or transposition-table hits first establishes tight $\alpha/\beta$ bounds immediately, achieving $O(b^{m/2})$.

3. **Why is MCTS considered an "anytime" algorithm?**
   - *Answer:* Each selection–expansion–rollout–backpropagation loop updates root visit counts incrementally. You can stop MCTS after any time budget (e.g., 50ms or 5s) and immediately pick the most visited child.

---

## 8. Common Mistakes and Pitfalls
- **Pruning when `beta < alpha` instead of `beta <= alpha`:** Using strict `<` misses safe equal-value cutoffs and wastes nodes.
- **Forgetting Transposition Tables:** In board games, different move orders reach identical board positions; caching evaluated states via Zobrist hashing avoids redundant subtree searches.
- **Applying Alpha-Beta blindly to Expectimax:** Because one high-probability or extreme outcome at a chance node can swing the weighted average, standard cutoffs are invalid unless utilities are strictly bounded.

---

## Key Takeaways
- **Minimax + Alpha-Beta** solves deterministic zero-sum games optimally up to a search depth doubled by good move ordering.
- **Expectimax** handles stochastic chance nodes via weighted expectations.
- **MCTS with UCB1** scales to massive branching factors without requiring hand-crafted static evaluation functions.
