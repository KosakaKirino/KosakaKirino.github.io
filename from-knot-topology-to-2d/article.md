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

## Get coordinates in two different ways

For the **Tutte start**, I pin the exterior vertices, in their recorded order, to a convex regular polygon. Each interior vertex goes to the average position of its neighbors. If a vertex has three neighbors at positions *a*, *b* and *c*, its equation is simply *p = (a + b + c)/3*. The neighbors’ positions are themselves unknowns, so I solve these equations together, once for the horizontal coordinates and once for the vertical ones. This gives the mesh an embedding, although averaging can squeeze several interior crossings into a small region.

For the **circle-packing start**, I assign a circle to every mesh vertex. Two neighbors should touch, so circles with radii *rᵢ* and *rⱼ* must have their centers *rᵢ + rⱼ* apart. Three mutually tangent circles therefore determine a triangle of centers. Around an interior vertex, the angles of those triangles must add up to **2π**. I solve for positive radii using their logarithms as variables, then lay out the triangles with consistent orientation. Here the coordinates come from solving for tangencies. No knot strand in the finished picture is required to follow a circle.

The distinction shows up in the saved example. I measured the distance between the closest pair of crossings on the **finished curves** and divided it by the larger of the drawing’s width and height. That ratio was **0.194** for the Tutte-start drawing and **0.165** for the circle-packing-start drawing. Simply enlarging either picture leaves its ratio unchanged. On this input the closest pair has more room in the first drawing. The numbers describe one feature of these two outputs; they say little about, for example, how smoothly your eye can follow a long outer arc.

## Turn the mesh into ink, then check the ink

I join the routed strands with cubic Bézier segments. Each segment has two endpoints and two control points. Moving a control point lets me soften a bend without moving either endpoint. It also explains a failure worth testing for: a handle can swing an arc across a neighboring strand while every vertex in the construction mesh stays put. A valid straight-line mesh alone cannot certify the smoothed drawing.

I therefore check the curves that will actually be displayed. I detect their intersections, follow each closed component and compare the crossing visits to the input. At each intersection I check the pairing and the stored over-strand annotation. I also compare faces, the exterior and any nesting. An intersection point by itself has no height information. To make the stored choice visible, the renderer paints a short white stroke under the same stretch of over-strand ink, interrupting the view of the strand beneath it.

If smoothing produces an extra intersection or a contact too ambiguous to match reliably, I discard that candidate and keep a previously verified drawing when one is available. Both drawings in Figure 1 passed the geometry and topology checks recorded in the report. These are numerical checks on particular outputs. They let me answer the question that matters when inspecting a search step: **does this picture still show the diagram the search actually visited?**

*Project source. The figures and measurements come from the Knot Web technical report “From a Pure Topological State to a Two-Dimensional Layout” (《从纯拓扑状态到二维布局》). The worked example is the `figure-eight` entry in the report’s `data/selected-layouts.json`. Figure 1 uses the report’s exported Bézier paths; Figure 2 is an explanatory schematic.*
