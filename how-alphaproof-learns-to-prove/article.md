---
title: "How AlphaProof Learns from a Proof That Lean Can Check"
date: 2026-12-06
---

# How AlphaProof Learns from a Proof That Lean Can Check

Suppose you know that two propositions, $P$ and $Q$, are both true. Prove $Q\land P$. Most people would put the two facts in the requested order and stop. For a learning system, even this tiny example raises three different questions. Which instruction should it try? If that instruction works, how much of the proof is left? Once it finishes, which of its decisions should it practice?

AlphaProof gives those jobs to different components. A neural network proposes Lean tactics and estimates the difficulty of the remaining goals. Tree search tries alternative tactics. Lean checks what each tactic actually does, and its kernel checks the assembled proof. In this post I use **reinforcement learning with verifiable rewards (RLVR)** to describe that grounding. The AlphaProof paper calls its methods reinforcement learning and test-time reinforcement learning (TTRL). Its reward design is more interesting than a final correct/incorrect bit. [AlphaProof paper, overview and Methods](https://www.nature.com/articles/s41586-025-09833-y)

## One proof, seen from inside the environment

Here is a teaching example in Lean syntax. It is my illustration of the mechanics. The authors did not report a search trace for this theorem.

~~~lean
example (P Q : Prop) (hP : P) (hQ : Q) : Q ∧ P := by
  constructor
  · exact hQ
  · exact hP
~~~

The initial **state** exposes the hypotheses and the open goal. The **action** is text such as `constructor`. Trying `exact hP` immediately fails because a proof of $P$ does not by itself establish $Q\land P$. The search can discard that proposal without guessing how incorrect it was. The tactic `constructor` succeeds and creates two obligations. This is a legitimate step, but neither obligation has been discharged. Only after both `exact` steps succeed can the two proof terms be assembled.

![Alternatives at the root include a tactic that fails and a tactic that produces two independently required subgoals.](images/lean-proof-tree.svg)

*Figure 1. At the root, one successful tactic route suffices. Below the split, both children must close. The colored labels are an explanatory trace of the small example.*

A step that type-checks gives the search a successor state. A completed candidate faces a stronger test: the system runs standard Lean on a file containing the whole theorem and proof, and checks the axioms on which the result depends. A placeholder cannot serve as a final proof. There is also a boundary to this assurance. If a translation accidentally formalizes a weaker theorem, the kernel can correctly certify that weaker theorem. Formalization accuracy and proof validity have to be assessed separately. [Methods, “Interfacing with Lean”](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)

## What is the reward for a split?

The paper charges one unit for each tactic applied. On a successful linear path with $d$ remaining tactic steps, the return is

$$
r_t=-1,\qquad G_t=\sum_{k=0}^{d-1}(-1)=-d .
$$

Independent subgoals introduce a choice of objective. AlphaProof takes the minimum of the child returns. If a tactic creates subproofs of lengths $d_1,\ldots,d_m$, the negative return along the hardest branch, including that tactic, is

$$
G_{\mathrm{parent}}=-1+\min_i(-d_i)=-1-\max_i d_i .
$$

In Figure 1 the two children each need one tactic. That makes the illustrated return $-2$, although **three** tactics appear in the script. A direct `exact And.intro hQ hP` could close the root in one tactic and yield $-1$. This also shows what the metric measures: one powerful tactic can hide substantial computation.

Consider two hypothetical ways to split a harder goal. One leaves branches of one and five steps, the other leaves branches of three and three. Both spend six child tactics. Including the split, their returns are $-6$ and $-4$. The value target favors the balanced decomposition. Search therefore has a reason to examine a troublesome outstanding subgoal early: a beautiful proof of the easy sibling cannot rescue an impossible branch. [Methods, “Lean environment” and “Tree search algorithm”](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)

## How does the search decide what to try next?

The proof network is a 3-billion-parameter encoder–decoder. Given the printed tactic state $s$, its policy generates candidate tactic strings, while its value head estimates the expected return. At a newly expanded node the search samples several tactics, executes them in Lean, discards invalid ones and merges equivalent successor states. A frequently revisited state may receive additional samples, so an initially overlooked tactic can enter the tree later.

At an ordinary choice node, the selection score has the following form. Here $P_\tau$ denotes the temperature-adjusted policy prior, $N(s,a)$ counts visits to an edge, and $Q$ is the search’s transformed value estimate.

$$
\mathrm{score}(s,a)=Q(s,a)+c(s)P_\tau(a\mid s)
\frac{\sqrt{\sum_b N(s,b)}}{1+N(s,a)} .
$$

As a numerical illustration, hold the total visits at 25 and let $c=1$. A move with $Q=0.60$, prior 0.40 and nine visits scores 0.80. A second move with $Q=0.45$, prior 0.20 and one visit scores 0.95. The search can afford to investigate the less explored move even though its current value is lower. These numbers illustrate the equation; they are not measured AlphaProof outputs.

A simulation carries the leaf estimate back up the selected path and updates visit counts and search values. Network weights stay fixed during this simulation. At an AND node the system considers unfinished children and prioritizes difficult ones, reversing the value preference used at an ordinary choice node. Lean determines which branches close; the value estimate helps decide where to spend the next simulation. [Methods, “Prover agent”](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)

## Where do training examples come from?

There are two distinct uses of language models here. An auto-formalizer turns informal problems into candidate Lean statements. The proof network learns how to work on Lean states. The authors used roughly one million informal statements to generate about 80 million formal training statements. These are **problems to attempt**, not 80 million solved examples. Supervised training on Mathlib proofs gives the initial policy examples of useful Lean tactics.

The main RL loop then creates its own worked examples. A scheduler called the *matchmaker* assigns a statement, a prove-or-disprove objective and a search budget to an actor. A disproof means a checked proof of the negated statement. That distinction matters for automatically generated statements: some are false, and searching forever for a proof of a false conjecture would waste the budget.

![The matchmaker assigns problems to search actors. Verified traces feed the learner and updated weights return to actors. Timeouts feed scheduling statistics.](images/experience-loop.svg)

*Figure 2. Follow the two return paths. A checked proof or disproof supplies tactic examples. A timeout can change the next budget or problem priority; it supplies no successful trace for the learner.*

The scheduler revisits new and intermittently solved problems, reduces priority for repeatedly mastered or persistently unsuccessful ones, and retires successfully disproved statements. A failure can justify a larger search budget up to a cap. This produces a changing curriculum as the network improves.

For the main learner, 90% of examples in a batch come from replayed proofs and disproofs and 10% from Mathlib’s supervised data. A policy example says which tactic occurred at a state in an extracted proof. In standard notation the corresponding cross-entropy contribution is

$$
\mathcal L_{\mathrm{policy}}(s,a^*)=-\log\pi_\theta(a^*\mid s).
$$

The value head receives the return at the corresponding goal or subgoal. In the teaching example, the state asking for $Q$ paired with `exact hQ` would make a useful one-step example. The rejected `exact hP` at the root would produce no such pair. Although the policy update resembles supervised learning, the set of demonstrations depends on the current policy, the search and the verifier. Better weights can unlock a proof that supplies tomorrow’s training data. [Methods, “Main RL” and Supplementary Information](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)

## What changes at test time?

With a fixed generalist model I can increase the search budget. This gives its existing policy more chances to find a proof. **Test-time RL changes the model weights for the target.** Start a specialist from the generalist, generate a curriculum around the unsolved target, run the actor–learner loop on the target and its variants, and try the original target again.

Imagine a target involving a sum for every positive integer $n$. A numerical specialization at $n=3$, a proposed recurrence from $n$ to $n+1$, and a version with a weakened hypothesis ask different questions. A specialization may be easy; the weakened version may admit a counterexample. A verified proof or disproof of a variant can train the specialist. None of those outcomes by itself settles the original universal claim. This illustrative family explains why success on variants and success on the actual target have separate denominators.

AlphaProof uses both Gemini-generated and programmatically generated variants. Candidates are checked for valid Lean syntax, deduplicated and can seed further rounds of generation. The paper reports hundreds of thousands of distinct syntactically valid variants per target. Solving them changes what the specialist is likely to try when it returns to the original theorem. Extended Data Fig. 5 gives a real variant family for IMO 2024 Problem 1. [Methods, “Scaling with TTRL”, and Extended Data Fig. 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)

## How much did the extra computation buy?

![Formal-IMO solve rates of 33.2 and 43.7 percent with ordinary search, and 53.9 and 58.3 percent with test-time RL, at the four budgets in Table 1.](images/formal-imo-results.svg)

*Figure 3. Redrawn from the formal-imo column of Table 1. Bar lengths are solve rates. Budget labels are average inference-time TPU compute per problem; they exclude amortized main training and do not measure elapsed time on a single competition clock.*

On formal-imo, ordinary search rose from **33.2% at two TPU minutes** to **43.7% at twelve TPU hours**. The specialist settings reached **53.9% at fifty TPU days** and **58.3% at five hundred TPU days**. The last two settings change the learning procedure **and** spend considerably more compute. Subtracting 43.7 from 58.3 gives a difference between two reported configurations; attributing all 14.6 percentage points to weight updates alone would require a matched-budget comparison. [Paper, Table 1 and Fig. 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)

The live 2024 IMO evaluation is a separate result. The problems were manually formalized. AlphaProof solved three of the five non-geometry problems, and AlphaGeometry 2 solved the geometry problem. Together the systems earned 28 of 42 points, a silver-medal-equivalent score, using multi-day computation. The result is evidence about formal proof search with that preparation and budget. [DeepMind’s competition account](https://deepmind.google/blog/ai-solves-imo-problems-at-silver-medal-level/)

## What I would carry into my own RLVR experiments

In [knot simplification](../reinforcement-learning-to-unknot/index.html), a move can be legal and still take the search nowhere useful. AlphaProof gives me a precise way to log the analogous distinction: count accepted local moves, independently replay complete solutions, and record how often search exhausts its budget. Those three counts answer different questions.

For cross-scale transfer I would add a fourth measurement. After adapting on a batch of longer braids, I would freeze the policy and test it on **fresh** braids at that length, with the same search budget. AlphaProof’s specialist is designed to solve its particular target. My proposed measurement asks how much of an adaptation survives when the target instance changes.

*Primary source: “Olympiad-level formal mathematical reasoning with reinforcement learning,” Nature (2025), DOI 10.1038/s41586-025-09833-y. The proof example, numerical search example and diagrams are expository. Performance figures are the authors’ reported results.* [Published paper](https://doi.org/10.1038/s41586-025-09833-y) · [Full text and links to supplementary pseudocode](https://pmc.ncbi.nlm.nih.gov/articles/PMC12999475/)
