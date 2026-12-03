---
title: "How I Draw a Knot from Topology Alone"
date: 2026-12-03
---

# How I Draw a Knot from Topology Alone

Pick a crossing in the left-hand drawing below and follow the strand until you come back to where you started. You can make the same trip on the right: the bends look different, but you encounter the same crossings in the same order and pass over or under at the same visits. Both pictures were drawn from a single record of the figure-eight knot. That record contains no coordinates.

![Two drawings of the same four-crossing figure-eight diagram, produced from a Tutte embedding and a circle packing. White gaps mark the underpasses.](images/figure-eight-layouts.svg)

*Figure 1. The same figure-eight diagram, drawn twice by Knot Web. These are the final curves from two runs recorded in the project report, including the curve-fitting and optimization steps. The labels identify how each run obtained its initial coordinates.*

I needed this separation for a knot-search project. A search algorithm can describe a state by listing crossings and how the strands connect. To inspect that state, I want to see an ordinary knot diagram. If the drawing code silently introduces a crossing or opens the wrong face to the outside, I end up inspecting a different state from the one the algorithm visited. Here is how I go from that record to a picture I can check.

## What survives when I erase the coordinates?

Imagine cutting out a small paper disk around one crossing. Four strand ends meet its rim. Label them 0, 1, 2, 3 as you go around. Someone entering at 0 continues through the crossing to 2. Someone entering at 1 continues to 3. One further piece of information matters: which of those two strands passes over the other? I save that choice explicitly. Swapping it changes the marked crossing while leaving all four port positions untouched.

![A marked crossing with four numbered ports, and the corresponding four-port disk in the auxiliary mesh. An orange square marks the midpoint belonging to one outgoing arc.](images/crossing-to-scaffold.svg)

*Figure 2. At left, the gap tells the reader that the strand from 0 to 2 passes over. At right, the port ring and the dashed spokes are construction lines. Each outgoing arc gets its own midpoint; one is shown.*

There are two useful walks through this data. Write **σ** for the cyclic order at each crossing and **τ** for the operation that takes a port to the other end of its arc. To follow the *strand*, traverse an arc with τ and leave the next crossing by the opposite port, σ². To trace the boundary of a *face*, traverse the same arc but take the preceding port in the cyclic order. With the orientation convention in my code, the face step is **φ = σ⁻¹ ∘ τ**. Repeating that step until it returns to its starting port traces one face boundary.

For the figure-eight example I can check the bookkeeping by hand. Four crossings give sixteen ports and eight arcs. The face walk yields six faces, including the exterior, so the connected projection satisfies Euler’s formula: **4 − 8 + 6 = 2**. I also record *which* face is exterior. Euler’s count would still pass if I opened a different face to the outside. For drawings with several disconnected projection groups, I record which face contains each nested group as well.

## Give each arc a route of its own

Why not place a point at each crossing and join neighboring points by straight lines? Consider two distinct arcs joining the same pair of crossings. Both straight segments would occupy exactly the same pixels, and the face between the arcs would disappear. An arc returning to its own crossing would fare even worse: its segment would have zero length.

Instead I expand each crossing into the four-port disk in Figure 2. I give **each arc its own midpoint**, even when another arc has the same endpoints. I then triangulate the bounded faces and crossing disks by adding centers and spokes, keeping the selected exterior boundary for the layout solver. This mesh is temporary. Its purpose is to give the solver distinct vertices and routes to place. The reader will eventually see only the strands.

## Seven ways to draw the same figure-eight

I use two measurements when reading the pictures below. Let $c_i$ be a crossing on the finished curves and let $S=\max(W,H)$ be the larger dimension of their bounding box. The closest crossing pair and the usable area of a bounded face give the dimensionless quantities

$$
g=\frac{\min_{i<j}\|c_i-c_j\|}{S},\qquad a_f=\frac{A_f-A_{\mathrm{children},f}}{S^2}.
$$

Here I subtract the area occupied by directly nested groups. Doubling the size of the drawing leaves both quantities unchanged. When there are fewer than two crossings I leave $g$ undefined. In the galleries, **g** always refers to the final curves. A method can open one cramped crossing pair and still leave a face too narrow to read.

![Three construction sketches: a pinned boundary with an interior average, three tangent circles with a triangle of centers, and an orthogonal route with a rounded corner.](images/embedding-principles.svg)

*Figure 3. Three ways to obtain the first coordinates. Follow the shaded interior vertex, the triangle of centers, and the dashed original corner. These are construction sketches; the next three figures use actual output curves.*

### Tutte embedding: where would a free vertex settle?

I pin the boundary vertices in order to a convex regular polygon. Inside it, each vertex settles at the mean of its neighbors. With $j\sim i$ denoting adjacency, the general positive-weight equation and the corresponding energy for symmetric weights are

$$
p_i=\frac{\sum_{j\sim i}w_{ij}p_j}{\sum_{j\sim i}w_{ij}},\qquad
E_T=\frac12\sum_{\{i,j\}\in E} w_{ij}\|p_i-p_j\|^2.
$$

My solver uses uniform weights and solves the two coordinate systems separately. For three neighbors at $(0,0),(3,0),(0,3)$, the free vertex goes to $(1,1)$. A large cluster of free vertices can still settle close together. The planar embedding guarantee depends on the convex boundary and the connectivity assumptions of the mesh. The crossing disks and arc midpoints are important here.

### Circle packing: how large should each circle be?

I give each mesh vertex a circle. If circles $i,j$ touch, their centers are $r_i+r_j$ apart. Three mutually tangent circles therefore give me three side lengths. The angle at center $i$, and the condition for closing one turn around that center, are

$$
\theta_i(j,k)=2\arcsin\sqrt{\frac{r_jr_k}{(r_i+r_j)(r_i+r_k)}},
\qquad \sum_{(i,j,k)\ni i}\theta_i(j,k)=2\pi .
$$

Three equal circles give a 60-degree angle, so six such triangles close exactly around an interior center. On a real mesh I fix boundary radii to one and solve for interior log radii, $u_i=\log r_i$. After unfolding the triangles I check closure and unintended circle overlap. The resulting variation in local scale explains why the central lens and the outer loop in Figure 1 can respond differently.

### Two-start selection: which finished picture should I keep?

I run both preceding methods through curve fitting and validation. Among candidates allowed by the quality guards, I compare a score $Q$ built from face readability, arc-length variation, bending, compactness and crossing clearance. One term has a particularly simple interpretation. For $n$ crossings the target clearance and its penalty are

$$
g_*=\min\left(0.25,\frac{0.8}{\sqrt{\max(1,n)}}\right),
\qquad P_g=2\left[\max(0,1-g/g_*)\right]^2 .
$$

For four crossings, $g_*=0.25$. A drawing with half that clearance contributes 0.5 to the score through this term. The archived selector chose Tutte on the figure-eight. You can check the decision visually: the first and third panels below have exactly the same curves.

![The Tutte, circle-packing and two-start outputs of the figure-eight, with normalized crossing clearances.](images/starts-and-selection.svg)

*Figure 4. The observed clearances are 0.194, 0.165 and 0.194. The repeated first drawing in the selection panel records which candidate won.*

### Orthogonal routing: how many bends does each face need?

I temporarily restrict the four ports to compass directions. In units of a quarter turn, the boundary of an interior face must accumulate $+4$, and the exterior must accumulate $-4$. If crossing visits already contribute $b_f$, the remaining demand is

$$
d_f=4-b_f\quad\text{(interior)},\qquad d_f=-4-b_f\quad\text{(exterior)} .
$$

An interior face with two crossing visits still needs two quarter turns along its arcs. Each bend supplies a turn to one face and takes one from its neighbor. I solve a minimum-cost flow on the dual graph of faces to allocate those bends. Grid lines then receive coordinates satisfying $x_v-x_u\ge1$ for each required horizontal separation, with analogous vertical constraints. Finally I round each corner. For a 90-degree turn trimmed a distance $d$ on each leg, a circular-arc approximation uses a cubic handle of length

$$
h=\frac43 d\tan(\pi/8)\simeq 0.552285d .
$$

In Figure 5 the nearly straight runs still show how the route was constructed. The finished curve is free to soften during optimization.

### Shape-preserving packing: which local proportions should survive?

Starting from the circle packing, I save the direction and length of every reference mesh edge $v_e^0$. As the optimizer opens space, a candidate edge $v_e$ incurs the average penalty

$$
E_{\mathrm{pack}}=\frac1{|E|}\sum_e\left(1-\frac{v_e\cdot v_e^0}{\|v_e\|\|v_e^0\|}
+0.3\log^2\frac{\|v_e\|}{\|v_e^0\|}\right).
$$

Turning an edge without stretching it activates the first term. Doubling its length without turning it activates the second. At the curve stage I also check displacement, length and tangent changes against this route’s reference. Its archived final clearance is 0.135. The original full circle-packing run in Figure 4 reached 0.165. They are different optimization runs; the label describes what the method protects during its own steps.

![Orthogonal routing and shape-preserving packing applied to the same figure-eight input.](images/route-and-shape.svg)

*Figure 5. Compare the bends with the long outer arc. The left drawing started on a grid; the right one penalized changes to the packing’s local directions and lengths.*

### Packing shape with Tutte space targets: can I open a particular face?

This time I keep two complete reference drawings, $C$ for circle packing and $T$ for Tutte. I pair arcs by their topological endpoints and sample each whole arc at 17 approximately equal arc-length positions. This gives a shape comparison even when the references use different numbers of cubic segments. For a target level $\alpha\in\{0.25,0.5,0.75,1\}$ I request the following clearance and usable face areas in their reference coordinate system:

$$
g_\alpha=g_C+\alpha\max(0,g_T-g_C),\qquad
A_{f,\alpha}=A_f^C+\alpha\max(0,A_f^T-A_f^C).
$$

If a particular face is already roomier in $C$, it gets no request to expand. The positive requests for several other faces can compete for the same space. I move the anchors through a smooth displacement field and test the finished curves against the shape budget. This run returned **reduced**: it made an accepted trade-off and stopped short of satisfying all targets. Its gallery clearance uses the final drawing axes; the solver evaluates its targets after putting both references in a standard pose.

### Constrained stress: how far apart should two crossings sit?

I begin from the Tutte mesh. Let $h_{ij}$ be the shortest number of hops between two distinct crossings in the connected crossing graph. I estimate a length per hop from the initial Euclidean distances $d^0_{ij}$, then penalize deviations from those target lengths:

$$
s=\operatorname{mean}_{i<j}(d^0_{ij}/h_{ij}),\qquad
D_{ij}=s h_{ij},\qquad E_{\mathrm{stress}}=\operatorname{mean}_{i<j}\left(\frac{\|p_i-p_j\|}{D_{ij}}-1\right)^2 .
$$

Moving two vertices closer might lower this energy while flipping a mesh triangle. For a linear trial move, its signed area $A(t)$ is quadratic in the step fraction $t$. I check its minimum over the whole step, including any interior minimum, and require $A(t)\ge0.02A_{\rm Tutte}$. After constructing and checking the cubics, I compare the complete candidate to the Tutte baseline. On this input the stress candidate was **selected**.

![The two-reference target method and constrained stress output, each shown with the archived crossing clearance.](images/targets-and-stress.svg)

*Figure 6. Both drawings passed the recorded checks. The target method reached a partial space target, while the stress method returned its own candidate. The orthogonal and stress drawings both round to g = 0.208, despite their visibly different routes.*

## Turn the mesh into ink, then check the ink

I join the routed strands with cubic Bézier segments. Each segment has two endpoints and two control points. Moving a control point lets me soften a bend without moving either endpoint. It also explains a failure worth testing for: a handle can swing an arc across a neighboring strand while every vertex in the construction mesh stays put. A valid straight-line mesh alone cannot certify the smoothed drawing.

For anchors $P_0,P_3$ and control points $P_1,P_2$, the curve and its endpoint derivatives are

$$
C(t)=(1-t)^3P_0+3(1-t)^2tP_1+3(1-t)t^2P_2+t^3P_3,\quad 0\le t\le1 .
$$

$$
C'(0)=3(P_1-P_0),\qquad C'(1)=3(P_3-P_2).
$$

A change to $P_1$ changes the departure direction even if both endpoints stay put. This is why I check the crossings after fitting the cubics.

I therefore check the curves that will actually be displayed. I detect their intersections, follow each closed component and compare the crossing visits to the input. At each intersection I check the pairing and the stored over-strand annotation. I also compare faces, the exterior and any nesting. An intersection point by itself has no height information. To make the stored choice visible, the renderer paints a short white stroke under the same stretch of over-strand ink, interrupting the view of the strand beneath it.

If smoothing produces an extra intersection or a contact too ambiguous to match reliably, I discard that candidate and keep a previously verified drawing when one is available. Both drawings in Figure 1 passed the geometry and topology checks recorded in the report. These are numerical checks on particular outputs. They let me answer the question that matters when inspecting a search step: **does this picture still show the diagram the search actually visited?**

*Project source. The figures and measurements come from the Knot Web technical report “From a Pure Topological State to a Two-Dimensional Layout” (《从纯拓扑状态到二维布局》). The worked example is the `figure-eight` entry in the report’s `data/selected-layouts.json`. Figures 1 and 4–6 use the report’s exported Bézier paths. Figures 2 and 3 are explanatory sketches. The clearance labels and selection outcomes come from the archived results.*
