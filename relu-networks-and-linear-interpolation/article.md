---
title: "How a ReLU Network Draws a Linear Interpolant"
date: 2026-12-05
---

# How a ReLU Network Draws a Linear Interpolant

Suppose I give a network just three samples of a parabola: the points $(-1,1)$, $(0,0)$ and $(1,1)$. Can I write down weights that join them with straight lines, without fitting a single parameter? Yes. Each hidden unit needs to know where the slope changes; its output weight says by how much. Once I understood that correspondence, a theorem about the expressive power of neural networks became a construction I could carry out on paper.

That was the thread of my 2024 undergraduate thesis at Tongji University. I began by defining a network as a mathematical object, worked out which operations on those objects implement familiar operations on functions, and used them to build a one-hidden-layer ReLU interpolant. Here I follow that argument in one input dimension. The eleven illustrations are vector redrawings of the thesis figures; their captions retain the original numbering.

## A network and the function it computes

Start with the fully connected network below. It takes two numbers, transforms them through two hidden layers of width three, and returns two numbers. Each line into a unit supplies one coefficient of a weighted sum. The bias shifts that sum before the activation is applied.

![Fully connected layers with widths two, three, three and two.](images/01-dense.svg)

*Thesis Fig. 1.1. Every unit in one layer connects to every unit in the next. Activations act in the hidden layers.*

I call the stored matrices and bias vectors the network parameters. Its **realization** is the function obtained by evaluating them. For a network with layer widths $\ell_0,\ldots,\ell_L$, the matrix $W_k$ has $\ell_k$ rows and $\ell_{k-1}$ columns. With $z_0=x$, the evaluation rule is

$$
z_k=\rho(W_kz_{k-1}+b_k)\quad(1\le k<L),\qquad F(x)=W_Lz_{L-1}+b_L.
$$

![The same network labeled with its three affine maps and two hidden activations.](images/02-realization.svg)

*Thesis Fig. 2.2. Read from left to right: affine map, activation, affine map, activation, affine readout. The widths determine which matrices can be multiplied.*

The activation in the proof is $\rho(t)=\max(0,t)$, applied separately to each coordinate. A single ReLU has one bend. Translating its input moves the bend, and scaling its output changes the slope on one side. This is all the nonlinearity the construction will need.

![ReLU stays at zero for negative inputs and rises with slope one for positive inputs.](images/03-relu.svg)

*Thesis Fig. 2.3. At zero the slope changes from zero to one. A unit with bias −a puts that change at x = a.*

### What changes when a unit carries an array?

Chapter 2 also describes convolutional networks. The channel index tells us which feature array we are reading; a spatial index tells us where in that array we are reading it. A convolution uses the same kernel coefficients at many positions. In the full discrete convolution convention of the thesis, with input arrays extended by zero, a typical hidden channel is

$$
z_{k,j}(u)=\rho\left(b_{k,j}+\sum_i\sum_v W_{k,j,i}(v)\,z_{k-1,i}(u-v)\right).
$$

![One input channel feeds two hidden array channels, which both contribute to two output channels.](images/04-convolution.svg)

*Thesis Fig. 2.4. Follow one connection between grids: it carries a kernel acting on an array. The sum over incoming channels forms the next preactivation.*

![Two-dimensional grid schematic labeled with channel counts and the sizes drawn in the thesis.](images/05-tensor-shapes.svg)

*Thesis Fig. 2.5. The original two-dimensional schematic has channel counts 1, 2 and 2, and depicts grids of sizes 2 × 3, 3 × 3 and 4 × 2. Read the grids as a parameter illustration. Output sizes in an actual full convolution follow the rule below.*

For example, along an axis with input length $d$ and kernel length $c$, full convolution has length $d+c-1$. The number of channels, kernel size and output spatial size are distinct pieces of information. The rest of the proof uses scalar-input dense networks, for which I can specify every needed weight directly.

## An algebra for assembling networks

**Composition.** To run one network after another, the output width of the first must equal the input width of the second. There is a small economy at the interface. If the first network ends in $Ay+a$ and the second begins with $Bz+b$, their adjacent affine maps can be stored as one:

$$
B(Ay+a)+b=(BA)y+(Ba+b).
$$

![Two networks joined at compatible interfaces and their merged realization.](images/06-compose.svg)

*Thesis Fig. 3.6. The two middle affine interfaces fuse. Hidden activations on either side keep their original roles.*

**Parallel evaluation.** Given networks of matching depth, I can stack their states and put their weight matrices on the diagonal of a larger block matrix. For independent inputs $x,y$, the result is $(F(x),G(y))$. All cross-branch weights are zero; each branch still computes the same function as before.

![Two branches separately and as one block-diagonal network.](images/07-parallel.svg)

*Thesis Fig. 3.7. Empty space between the branches represents zero weights. Signals cannot cross from one branch to the other.*

**Scaling and affine readout.** If a network ends in $Wh+b$, multiplying its output by a scalar $c$ replaces the last layer by $(cW,cb)$. More generally, applying $y\mapsto Uy+v$ changes that layer to $(UW,Ub+v)$. In the interpolant, this is how each hidden bend gets its own signed coefficient.

![An affine readout after a network and the equivalent modified final layer.](images/08-readout.svg)

*Thesis Fig. 3.8. Scalar multiplication is the special case U = cI and v = 0 of the affine readout shown here.*

**Addition.** Parallel evaluation initially gives the branches separate inputs and outputs. To obtain $F(x)+G(x)$, copy the *same* input into both branches, evaluate them, and sum corresponding output coordinates. If $D(x)=(x,x)$ and $S(u,v)=u+v$, the whole construction reads

$$
F+G=S\circ(F\oplus G)\circ D.
$$

![Two linear routing maps, one summing corresponding coordinates and one copying inputs.](images/09-sum-copy.svg)

*Thesis Fig. 3.9. On the left, matching coordinates of two vectors meet at a sum. On the right, each input coordinate is sent to both copies.*

![A two-coordinate input copied into three branches, followed by a coordinatewise sum.](images/10-network-sum.svg)

*Thesis Fig. 3.10. Read the construction in execution order: copy, evaluate in parallel, sum. The diagram illustrates three branches; the same wiring works for any finite number.*

## Put one hidden unit at each change of slope

Take ordered knots $a=x_0<\cdots<x_K=b$ and sample values $f_j=f(x_j)$. Between successive knots use the secant slope $m_j$. Extend the interpolant by constants outside the interval, so the exterior slopes are zero:

$$
m_j=\frac{f_{j+1}-f_j}{x_{j+1}-x_j}\quad(0\le j<K),\qquad m_{-1}=m_K=0.
$$

![A piecewise-linear curve through five sample points, extended horizontally outside the endpoints.](images/11-interpolation.svg)

*Thesis Fig. 4.11. Each dot is a prescribed sample. The horizontal tails explain the two endpoint slope changes. This is a schematic interpolant; the parabola example below uses different samples.*

Theorem 4.4 of the thesis represents this interpolant exactly. Put a ReLU at each $x_j$ and weight it by the **change** of slope there:

$$
H(x)=f_0+\sum_{j=0}^{K}(m_j-m_{j-1})\,\rho(x-x_j).
$$

To check the formula, start to the left of $a$. Every ReLU is off, so $H=f_0$. On the interval $(x_i,x_{i+1})$ exactly the units with $j\le i$ contribute to the derivative. Their coefficients telescope to $m_i$. Continuity now gives the correct endpoint value on each interval in turn. Past $b$ the final unit switches on and the slope returns to zero. The hidden weights are all one, the biases are $-x_j$, and the output layer contains the slope differences. This gives $K+1$ hidden units for $K$ intervals, including both constant tails.

For the opening parabola the slopes are $-1$ and $1$. Including the exterior slopes gives changes $-1,2,-1$. The three-unit network is therefore

$$
H(x)=1-\rho(x+1)+2\rho(x)-\rho(x-1).
$$

On $[-1,1]$ it computes $|x|$. At $x=1/2$, the network gives $1/2$ while the parabola gives $1/4$. The difference is interpolation error. The network has realized its assigned broken line exactly.

## From an interpolant to an approximation theorem

Now set the largest grid spacing to $h$. If $x=(1-t)x_j+t x_{j+1}$, the interpolant there is the same convex combination of $f_j$ and $f_{j+1}$. Subtracting $f(x)$ and applying the triangle inequality gives

$$
|H(x)-f(x)|\le(1-t)|f_j-f(x)|+t|f_{j+1}-f(x)|\le\omega_f(h),
$$

where $\omega_f(h)$ is the maximum oscillation of $f$ between points at distance at most $h$ on the interval. For an $L$-Lipschitz function and an evenly spaced grid this yields the explicit width choice behind the thesis’s final theorem:

$$
\|H-f\|_\infty\le\frac{L(b-a)}{K},\qquad K>\frac{L(b-a)}{\varepsilon}.
$$

Theorem 4.5 states the result for the unit-Lipschitz case. The preceding estimate explains where a general Lipschitz constant enters. The proof first approximates the target by a broken line and then realizes that broken line exactly. Only the first step contributes approximation error.

There is one point I would correct in the note following Theorem 4.5. A continuous, nowhere-differentiable function on a compact interval **can** be approximated uniformly by these networks. Compactness gives uniform continuity, so $\omega_f(h)$ tends to zero even when no finite Lipschitz constant exists. What the Lipschitz assumption buys is the explicit $1/K$ error bound above. The same grid proof gives existence for every continuous target on the interval, without promising that rate.

This leaves a separate learning question. Here the sample locations and values determine every weight, and success is checked by an error estimate. When only noisy samples are available, a training algorithm must discover useful bends and decide how many to keep. My thesis gave me a way to keep those two questions distinct: what a network can represent, and how it might learn the representation.

*Source. Hongyi Lin (林弘毅), 《神经网络结构及万有逼近定理的数学综述》, undergraduate thesis in Mathematics and Applied Mathematics, Tongji University, 4 June 2024. Network representations are from Chapter 2, network operations from Chapter 3, and the interpolation construction and error bounds from Chapter 4. All eleven figures are English-language SVG redrawings of the corresponding thesis diagrams.*
