---
title: "How I Carry a Knot Diagram from One Frame to the Next"
date: 2026-12-03
---

# How I Carry a Knot Diagram from One Frame to the Next

In my [first post](../from-knot-topology-to-2d/index.html), I drew a knot diagram from a list of crossings and connections. Now imagine watching a search algorithm take one step. It removes a small pair of crossings. If I draw the new state from scratch, a loop on the other side of the picture might rotate or shrink. As a viewer, I would follow that loop with my eyes, looking for a move that never happened there.

I want to keep as much of the last drawing as the next move allows. The interesting part is deciding what “the same piece of strand” means after a crossing has split an arc in two.

## Where can I cut and rejoin the drawing?

Start with a Reidemeister I move: put a small curl in a strand, adding one crossing. Imagine drawing a box around the site before lifting your pen. The strand enters the box once and leaves it once. If those are the only two boundary visits, I can cut at those points, draw the curl inside, and join it to precisely the same two ends. A strand passing through the back of my proposed box would invalidate this construction, even if there seemed to be room for the curl on screen.

![A strand runs through a patch with two boundary ports. In the second drawing a curl crosses itself inside the patch while the exterior pieces meet the same two ports.](images/local-splice.svg)

*Figure 1. A schematic of an R1 insertion. The two dots mark the cuts. You can cover either dashed box with your thumb and see the same two pieces of strand outside it.*

In the implementation I find the cuts on the previous frame’s actual cubic Bézier curves. Each piece of an arc carries a segment identity and a parameter interval. De Casteljau subdivision gives me the cubic for an interval, so I can keep the exterior curve exactly even when a cut falls halfway between two stored anchors. I also carry the strand’s direction and tangent at the cut. Two pieces can meet at the right point and still make a visible kink if their tangents disagree.

Here is the cut algebraically. For the controls $P_0,\ldots,P_3$ of one cubic, set $P_i^{(0)}=P_i$. At parameter $u$, build three levels of linear interpolations:

$$
P_i^{(r)}=(1-u)P_i^{(r-1)}+uP_{i+1}^{(r-1)},\qquad r=1,2,3.
$$

The last point $P_0^{(3)}=C(u)$ is the join. Read the left edge of the construction to get the four controls of the left subcurve; read the other edge in reverse to get the right subcurve. Each piece follows the original cubic exactly. I can therefore measure a local move against the exterior curve that the user actually saw.

![A cubic split at its midpoint, with the two new control polygons and the shared join marked.](images/exact-cubic-cut.svg)

*Figure 2. An exact cut at u = ½. The left and right halves have their own four controls. At the join the two control polygons follow the same tangent.*

The move tells me what to look for. An R2 move involves four boundary ends and can introduce or remove a pair of crossings. An R3 move has six ends. I must trace three strands through the patch and check the new crossing order and which strand passes over at each crossing. A matching arc ID alone is weak evidence here: reconnecting endpoints can change what that ID describes.

## Which previous frame do I trust?

For step *t*, I take the requested combinatorial diagram as the target. I use the actual curves and the topology-to-geometry mapping from step *t − 1* as a geometric reference. Before a local edit, I check that this predecessor belongs to the same trajectory and revision, read its diagram back from the curves, and check the proposed move against the face where it is supposed to occur. If I jump directly to step 50 and frame 49 is unavailable, frame 50 gets a fresh layout. It can then serve as the predecessor for frame 51.

After splicing, I detect the intersections on the finished curves and recover the target diagram, including its crossing visits and over–under information. At an action’s endpoint I also check that the crossings and faces have enough room to read. Sometimes several Reidemeister moves belong to one recorded action. If a local attempt runs out of space halfway through, I discard the provisional pieces and retry from the original action predecessor. An invalid move or a predecessor from the wrong trajectory is an error in the request itself.

## What if a local splice will not fit?

I can often preserve the overall pose even when I cannot certify an untouched exterior. I first construct a valid layout of the target and identify features present in both drawings, such as a surviving crossing or one of its directed ports. These correspondences let me fit a translation, a rotation and a uniform scale. This matters when two arcs pass close together: choosing the closest old point could send a new point toward a different strand.

A newly introduced point has no old position. I estimate where it should go using nearby **already matched** guides. Suppose the fitted positions of three nearby surviving guides are all a little too far to the right. Their residual displacements suggest that the new point should also shift left. The implementation interpolates residuals from up to four guides, weighting nearer guides more heavily. I can then try a strong pull toward the old geometry and progressively weaken it if the rebuilt curves fail the checks.

For a matched point $p_k$ in the fresh drawing and its position $q_k$ in the previous one, I fit a similarity $F(p)=sRp+t$, using a rotation $R$, uniform scale $s$, and translation $t$. For a new guide at $p$, the residuals of the nearby matched guides supply a proposed target:

$$
\delta_k=q_k-F(p_k),\qquad
w_k=\frac{1}{\max(10^{-6},\|F(p)-F(p_k)\|^2)} .
$$

$$
q(p)=F(p)+\frac{\sum_k w_k\delta_k}{\sum_k w_k},\qquad
p_\lambda=(1-\lambda)F(p)+\lambda q(p).
$$

Halving a distance gives roughly four times the weight until the numerical floor applies. At $\lambda=1$ I test the full residual displacement. At $\lambda=0$ only the fitted pose remains. Each trial rebuilds and checks one candidate drawing; the viewer sees the accepted frame.

There is one more detail I can see with the naked eye. A Bézier anchor can stay perfectly still while one of its handles swings the strand into a different shape. When an anchor has a compatible role in both frames, I track its position **and both handle endpoints**. This lets me detect motion that a comparison of crossing centers alone would miss.

## What happens after a full cycle?

Even good-looking individual steps can compound. If successive pose fits each choose a scale just below one, their product can leave the diagram much smaller when the trajectory returns to its starting topology. The upper row below shows this effect on a recorded R2–R3 cycle. Try comparing the width of the outermost loop in the first and last columns.

![Two rows of the same R2–R3 trajectory at frames zero, four and eight. The default continuation shrinks substantially, while the fixed-scale run retains a span close to the initial drawing.](images/repeated-cycle.svg)

*Figure 3. Actual curves from the project archive. Both rows start with the same drawing. All six panels use one display scale; each panel is centered separately, so the figure reveals shrinkage but removes translation.*

In the lower row I use the span of the first frame as a ruler for the whole chain. I measure span as the larger of the curve bounding box’s width and height. For each new target I align a fresh drawing to that reference scale, then match surviving crossing centers and sample surviving directed arcs at one-quarter, one-half and three-quarters of their approximate arc length. These points guide a smooth deformation. I move anchors with the deformation and transport their handles using its local derivative. I then rebuild the cubic curves, recover the target topology and check the resulting span against a band of 95–105% of the reference. A drawing can pass that scale check and still have a visibly different loop shape.

## Four ways to carry information beyond the local splice

**Fixed-scale semantic flow.** Let $S_0$ be the span of the first frame, and let $K$ contain the crossing centers and directed-arc samples that have counterparts in both frames. I keep that set fixed while I compare a candidate to its predecessor. Their normalized mismatch is

$$
R_{\rm sem}=\frac{1}{S_0}\sqrt{\frac{1}{|K|}\sum_{k\in K}\|p_k-q_k\|^2}.
$$

A smooth flow $\Phi$ moves each anchor $p$. Its derivative transports the relative tangent handle $h$. A translation moves an anchor without changing the handle vector; a local rotation turns both tangents at once.

$$
p'=\Phi(p),\qquad h'=D\Phi(p)\,h,\qquad 0.95S_0\le S'\le1.05S_0 .
$$

Here $S'$ is the finished candidate’s span. I recompute intersections after transporting the controls: a cubic built from the transported tangents only approximates the image of the original cubic under a nonlinear flow.

**Protected multi-frame fusion.** With a short window of known future states, I can ask where a strand comes back as well as where it goes next. I keep the first frame fixed and propose locally near-rigid deformations of a triangular cage. If $P_t(k)$ is landmark $k$ in frame $t$, write $E_{\rm adj}$ for the sum of squared separations across adjacent frames and $E_{\rm loop}$ for the analogous sum across repeated states. Both use matched points and divide squared distances by $S_0^2$. With $E_{\rm stay}$ measuring departure from the initial window drawings, the report uses

$$
E_{\rm window}=E_{\rm adj}+2E_{\rm loop}+0.2E_{\rm stay}.
$$

The repeated-state term can justify moving a strand a little farther now to reduce the displacement when it returns. The cage and the window objective propose candidates. Each frame still has to reproduce its target diagram.

**Optional shared drawing.** When the same combinatorial state occurs twice, I try reusing one drawing at both occurrences. That can close the loop exactly for those two pictures, yet introduce a jump from the frame immediately before one of them. I compare the whole window and keep the previously checked chain if the shared candidate fails its guards.

**Material-cycle refinement.** A crossing can slide along a short segment with a large change in its Bézier parameter. I track its position along the original strand using approximate arc length. On the candidate chain, a small vector $x$ of adjustments is fitted to a preferred cycle-improving direction $d$. For each protected measurement $g$, a residual $r_g$ and its local linearization $J_g$ constrain the trial:

$$
\min_x\ \tfrac12\|x-d\|^2,\qquad
\|r_g+J_gx\|_2\le b_g,\qquad -1\le x_i\le1 .
$$

The allowance $b_g$ applies to this linear model. I replay the proposed adjustment on the actual curves, verify that each crossing still belongs to the expected strand interval, and recheck the original geometry and cycle measurements. If those checks fail, the earlier accepted drawing survives.

![Default and material-cycle outputs at intermediate states one and two of a five-crossing trajectory.](images/five-crossing-frames.svg)

*Figure 4. The same two target states from a second archived trajectory. Compare down a column to hold topology fixed, or across a row to see one method advance. All panels share a scale and are centered individually. The material-cycle row shows what the pipeline returned, which can include an earlier protected stage.*

The report measured two questions separately across five recorded trajectories. **How far did common arcs move between neighboring frames?** The default method had a mean normalized error of **0.0833**, compared with **0.1448** for the fixed-scale flow. **How closely did a repeated state return to its earlier drawing in the original coordinate system?** Here the mean errors were **0.2729** and **0.0731**, respectively. Lower is better for each measure. These are historical results on the same set of trajectories, with 14 comparable adjacent steps and 13 cycle links. They explain how a method can make it easier to recognize a returning diagram while moving a strand farther at an individual step.

![Two bar charts compare mean adjacent and cycle-return error across five continuation methods. Both use the same zero-to-0.30 scale.](images/continuation-errors.svg)

*Figure 5. The same historical comparison across all five methods. The default has the lowest neighboring-frame error in this batch. The material-cycle pipeline has the lowest mean cycle-return error. Each column measures a different question; comparisons are most informative down a column.*

When I inspect a search trace, I now look at both the edited patch and a distant loop. The patch tells me whether the intended move appeared in the right place. The distant loop tells me how much work the viewer must do to follow the rest of the knot. Checking the discrete frames establishes what was drawn at each recorded step. A claim about every instant of motion between those frames would require a separate argument.

*Source: Knot Web technical report “继承自上帧的拓扑布局” (October 2026), especially the chapters on local moves, fixed-scale continuation and the archived repeated cycle. Figures 1–2 are construction sketches. Figures 3–4 use the report’s exported cubic paths from the October 25 runs. Figure 5 plots its recorded five-method comparison.*
