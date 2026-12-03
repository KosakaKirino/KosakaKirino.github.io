---
title: "What an RL Agent Learns When It Learns to Unknot"
date: 2026-12-03
---

# What an RL Agent Learns When It Learns to Unknot

Consider the four-letter word $[1,2,1,-2]$. There is no adjacent inverse pair to erase. Rewrite just the first three letters using $[1,2,1]=[2,1,2]$. Now the last two letters are $[2,-2]$. They disappear, and the remaining two twists can be undone by two destabilizations. A move that earned no immediate reduction in length made the entire simplification possible.

This example, from equations (19)–(20) of *Learning to Unknot*, captures what interests me about the reinforcement learning experiment. The authors put the algebra of easy cancellations into the environment. The policy learns when to change the presentation so that those cancellations become available. In my own knot project I work with [topological diagrams](../from-knot-topology-to-2d/index.html); here the object being edited is a **signed braid word**. That choice determines what the agent sees, what an action costs, and what a successful run establishes.

## What does the agent see?

A letter $+i$ or $-i$ specifies a crossing of neighboring strands $i$ and $i+1$, with opposite signs for the two possibilities. Connecting corresponding strand ends gives the *closure*. Two words can describe the same closed knot even if they differ as elements of a fixed braid group. This is why the environment needs both braid relations and moves that preserve the closure while changing the braid.

![Three-strand drawings of the words [1,2,1,-2] and [2,1,2,-2], with the consecutive inverse pair bracketed in the second drawing.](images/braid-rewrite.svg)

*Figure 1. Read downward, one crossing per row. The thin gap marks the underpass. The bracket on the right isolates the two inverse letters. These open braids illustrate the first rewrite in equations (19)–(20); closing each braid gives the same knot.*

For an initial length $N_{\max}$ the network has room for twice that many letters. Zero is reserved for padding. For example, the toy word in Figure 1 would occupy four of eight input slots if the starting length were four. The six experimental starting lengths begin at twelve. The terminal state is the empty word on **one strand**: its closure is a circle. The strand count matters because closing several parallel empty strands would give several circles.

$$
s_t=(i_1,\ldots,i_{L_t},0,\ldots,0),\qquad L_t=|w_t|\le 2N_{\max}.
$$

For an ordinary move the reward is the negative current word length; the paper assigns an illegal action a penalty of $-4N_{\max}$. Thus a four-letter rearrangement may offer no immediate gain. In the usual discounted-return notation, the policy has a reason to take it if it exposes enough later reductions:

$$
r_{\mathrm{ordinary}}=-L,\qquad r_{\mathrm{illegal}}=-4N_{\max},\qquad
G_t=\sum_{k\ge0}\gamma^k r_{t+k}.
$$

The authors also tried using the length after Dehornoy reduction to calculate reward. Training was slower and performance was worse in their experiments. Their suggested explanation is that this reduced length can jump more erratically after a move. That is a useful distinction for my own work: an algebraically sophisticated measurement can still be a difficult learning signal.

## How the authors make the action space manageable

A policy that specifies a relation, a position and a generator has many versions of essentially the same choice. The paper’s initial count and its implemented action count are

$$
|\mathcal A_{\mathrm{naive}}|=2N_{\max}^2+2N_{\max}+4,\qquad
|\mathcal A_{\mathrm{agent}}|=N_{\max}+5 .
$$

At $N_{\max}=96$ that is **18,628 versus 101** choices. The smaller interface trades some one-step choices for sequences of shifts. Here is how to read the five fixed actions and the indexed family in §5.1.

| Action | What one policy decision does |
|---|---|
| Shift left or shift right | Rotate the word by one letter. On a closed braid this changes where I start reading. These are two separate actions. |
| BR1 and shift | Apply the three-letter braid relation at the first eligible site, then rotate the rewritten block to the end. |
| BR2 and shift | Commute eligible distant generators at the first available site, then rotate the block to the end. |
| Indexed conjugation | Wrap the word as $\sigma_i w\sigma_i^{-1}$, keeping the new letters. The length increases by two. |
| SmartCollapse | Run the deterministic simplification loop. This is the only action in the final interface that reduces length. |

Why move the rewritten block to the end? The word itself then records where the next scan starts. Keeping an invisible cursor instead would let two visually identical states respond differently to the next action. A left shift can also bring a different eligible site to the front. The interface omits an explicit stabilization action; the authors report that adding it slightly hurt performance in their trials. This restricted search and the length cap leave completeness open.

## Inside SmartCollapse

Algorithm 3 repeats four operations, in order: **cancel adjacent inverses, remove free strands, destabilize where allowed, then cancel separated inverses when the intervening letters commute with them**. It compares the word before and after each full pass and stops when they agree. Calling it on a word it cannot simplify is a legal action. One policy step can therefore do several algebraic operations, or none.

For the last operation the test on the intervening letters is essential. Suppose $u$ is the part between a generator and its inverse. When every generator in $u$ commutes with $\sigma_i$, the pair can be brought together:

$$
\sigma_i u\sigma_i^{-1}=u
\quad\text{if every letter of }u\text{ commutes with }\sigma_i .
$$

For example $[1,3,-1]$ reduces to $[3]$ by a distant-generator commutation and cancellation. Replacing the middle $3$ with $2$ invalidates that argument. A different ingredient is destabilization: if $\beta$ is an $n$-strand braid, the closure of $\beta\sigma_n^{\pm1}$ on $n+1$ strands is equivalent to the closure of $\beta$ on $n$ strands. This explains how the two-letter remnant in the opening example can eventually disappear.

A harder example in equation (21) starts with $[-1,2,1,-2]$. The paper inserts an inverse pair, rewrites the resulting three-letter block, and only then starts canceling. Figure 2 follows the algebraic stages, with the two final destabilizations grouped together. The horizontal axis counts the stages of the written demonstration; the RL interface may bundle or implement them differently.

![Six successive word lengths in equation (21): four, six, six, four, two and zero.](images/temporary-growth.svg)

*Figure 2. The first insertion makes the word longer. The following braid relation preserves that length but creates an adjacent inverse pair. A rule that rejected every length increase would exclude this path.*

## Where do the data and training signal come from?

Section 3 constructs a prior over braid presentations. **RandomUnknot** starts from the empty word, applies batches of random closure-preserving Markov moves and braid rewrites, calls SmartCollapse, and keeps a word at the requested length. An overshoot triggers a restart in Algorithm 5. Starting from the unknot supplies the label by construction. Section 3’s prose and the pseudocode in Algorithm 5 name different braid-relation routines inside this generator; the construction described here uses the feature they share, a closure-preserving rewrite.

For the paper’s broader classification database, **RandomKnot** starts from a random word. The authors screen candidate nontrivial examples with topological tests, including the Arf invariant and Alexander polynomial. Section 3 reports databases of over $10^4$ examples and the following length buckets. Those data describe a particular random-generation procedure. Equal probability for local move choices need not produce equal probability for knot types.

| Quantity in the paper | What it counts |
|---|---|
| 12, 24, 36, 48, 72, 96 | Initial word lengths. Written length counts crossings in the presentation; it can exceed the knot’s minimal crossing number. |
| 5 million training steps | Environment interactions for the reported RL training setup, about 24 hours on the authors’ GPU. A step is neither a distinct knot nor a labeled expert move. |
| 10,000 unknots | Common evaluation examples used to compare the agents and the random walker at a tested length; the paper gives the length-96 counts explicitly. |
| 500 actions | Evaluation limit for finding a successful reduction on one input. SmartCollapse counts as one action whenever called. |

The agent learns from trajectories of states, sampled actions and rewards. It does not need the reverse of the generator’s scrambling history as a target action at each state. The paper also has a separate supervised unknot classifier. Its class balance, classifier accuracy and test-set sizes answer a different question from these RL results. Section 5 reports a budget in interaction steps; it does not give a count of distinct training trajectories or a per-length training split from which those five million steps can be reconstructed.

## Why TRPO, and what did the policy learn?

The authors tried A2C, A3C, DQN, PPO and trust-region policy optimization (TRPO) with generalized advantage estimation. TRPO worked best in their search over configurations. A Reformer policy appeared slightly stronger but trained much more slowly, so they reported the feedforward TRPO agent. A useful way to express the policy update described in §5.2 is the standard TRPO surrogate. With trajectories sampled under the old policy, it favors actions whose estimated advantage $\widehat A_t$ is positive, subject to a bound on the average change in action distribution:

$$
\max_\theta\ \mathbb E_{\mathrm{old}}\!\left[
\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{old}}(a_t\mid s_t)}\widehat A_t\right],
\qquad
\mathbb E_{\mathrm{old}}\!\left[D_{\mathrm{KL}}(\pi_{\mathrm{old}}\Vert\pi_\theta)\right]\le\delta .
$$

Both policies in the KL term are evaluated at the sampled state. The trust-region radius $\delta$ limits a policy update. It does not limit how far a braid can change in one action. For intuition, generalized advantage estimation combines temporal-difference errors at several future steps:

$$
e_t=r_t+\gamma V(s_{t+1})-V(s_t),\qquad
\widehat A_t=\sum_{\ell\ge0}(\gamma\lambda)^\ell e_{t+\ell}.
$$

Here $V$ estimates future return. Delayed credit is exactly what the first braid relation in Figure 1 needs. These formulas give the standard meaning of TRPO and GAE named in the paper; the experiment does not establish an optimal policy for the unknot problem.

![Reported trained and untrained action frequencies at length 96, including the paper’s normalized conjugation category.](images/action-profile.svg)

*Figure 3. Redrawn from the labels in the paper’s Figure 13. The authors aggregate the indexed Markov-1 moves and divide by N for that category. Read the values using their plotting convention.*

At length 96 the trained agent often shifts left (0.351) or calls SmartCollapse (0.245), and almost never asks for a standalone right shift (0.002). There is an implementation-level reason: both relation actions already rotate the rewritten block toward the end. A policy needing the other direction must request it explicitly. Frequent left shifts are evidence about this particular action interface. They do not reveal a preferred direction intrinsic to knots.

## How to read the success rate

The test asks whether an agent reaches the empty one-strand word within budget on a known unknot. A random walker receives the same mathematical operations, including SmartCollapse. It controls for how much work the hand-written simplifier can do when the choices around it are unguided.

$$
\widehat p_{\mathrm{solve}}=\frac{\#\{\text{inputs reaching the empty word within 500 actions}\}}
{\#\{\text{tested unknot inputs}\}} .
$$

![Approximately 8,800, 3,400 and 1,000 out of 10,000 length-96 unknots solved by TRPO, A3C and the random walker.](images/length-96-results.svg)

*Figure 4. Approximate counts reported in §5.3 for the common length-96 test. The proportions here are calculated from those rounded counts.*

Across the tested lengths the paper describes TRPO’s solve rate as roughly 85%. At length 96 the reported counts correspond to about **88% for TRPO, 34% for A3C and 10% for the random walker**. The paper’s mean action counts are conditional on success: averaging over about 8,800 solved instances for TRPO and 1,000 for the random walker selects different subsets. A SmartCollapse call also costs more on a long word, so action count is only a proxy for runtime.

For my own search experiments, the most informative output would be a reduction trace with every macro expanded. Each elementary relation could then be replayed, all the way to the empty one-strand braid. A successful trace provides a checkable witness for that input. Running out of 500 actions only tells me how this policy performed under that budget. I would report both policy decisions and elementary rewrites so a reader can see how much work happened inside the simplifier.

*Source. Sergei Gukov, James Halverson, Fabian Ruehle and Piotr Sułkowski, “Learning to Unknot,” arXiv:2010.16263v1, 28 October 2020. Data generation: §3 and Appendix Algorithms 3, 5 and 6. Environment: §5.1, equations (18)–(24). Training and evaluation: §§5.2–5.4, Figures 12–13. All performance numbers above are the authors’ reported results.* [Paper, version used here](https://arxiv.org/abs/2010.16263v1)
