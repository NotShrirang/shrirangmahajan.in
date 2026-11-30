import React, { useEffect, useState } from "react";
import Code from "../../../utils/codeUtils.jsx";
import BaseBlog from "../BaseBlog.js";
import cover from "../../../assets/images/blogs/TensoraxPart2/cover.png";
import {
  tint,
  VIZ_CSS,
  chartCard,
  captionStyle,
  AnimatedDiagram,
  ThroughputChart,
  ComparisonLineChart,
  LogBarChart,
  th,
  td,
} from "../shared/vizKit.jsx";

const PART1 = "/blogs/writing-cuda-kernels-from-scratch-a-beginner's-guide";
const REPO = "https://github.com/NotShrirang/tensorax";

/* ───────────────────────── SplitQAnimation ───────────────────────── */

const PHASES = ["QKᵀ", "softmax", "P·V"];

function SplitQAnimation() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setPhase((p) => (p + 1) % 3), 1400);
    return () => clearInterval(id);
  }, []);

  const panel = (x0, title, activeFor, labelFor) => (
    <g>
      <text x={x0 + 150} y={18} textAnchor="middle" fill="var(--viz-text)" fontSize={12} fontWeight={700}>
        {title}
      </text>
      {[0, 1, 2, 3].map((w) => {
        const active = activeFor(w);
        const y = 34 + w * 40;
        return (
          <g key={w}>
            <rect
              x={x0}
              y={y}
              width={300}
              height={32}
              rx={5}
              fill={active ? tint("var(--viz-green)", 22) : "var(--viz-surface)"}
              stroke={active ? "var(--viz-green)" : "var(--viz-border)"}
              strokeWidth={active ? 2 : 1}
              style={{ transition: "fill 0.3s, stroke 0.3s" }}
            />
            <text x={x0 + 10} y={y + 20} fill="var(--viz-text)" fontSize={11} fontWeight={600}>
              warp {w}
            </text>
            <text x={x0 + 70} y={y + 20} fill={active ? "var(--viz-green)" : "var(--viz-faint)"} fontSize={11}>
              {active ? labelFor(w) : "idle, waiting at __syncthreads"}
            </text>
          </g>
        );
      })}
    </g>
  );

  return (
    <AnimatedDiagram
      height={240}
      caption="Before: only warp 0 computed QKᵀ and softmax for the block while three warps waited. After (split-Q): each warp owns 16 query rows and all four run every phase."
    >
      <svg viewBox="0 0 700 230" style={{ width: "100%", height: "100%" }}>
        {panel(
          10,
          "Before: warp 0 does QKᵀ + softmax",
          (w) => phase === 2 || w === 0,
          (w) => (phase === 2 ? `P·V on d_v cols ${w * 128}–${w * 128 + 127}` : `${PHASES[phase]} for all 16 rows`)
        )}
        {panel(390, "After: split-Q across 4 warps", () => true, (w) => `${PHASES[phase]} on rows ${w * 16}–${w * 16 + 15}`)}
        <g>
          {PHASES.map((p, i) => (
            <g key={p}>
              <rect
                x={245 + i * 75}
                y={200}
                width={68}
                height={22}
                rx={11}
                fill={i === phase ? "var(--viz-blue)" : "var(--viz-surface)"}
                stroke="var(--viz-border)"
                style={{ transition: "fill 0.3s" }}
              />
              <text x={279 + i * 75} y={215} textAnchor="middle" fill={i === phase ? "var(--viz-on-accent)" : "var(--viz-muted)"} fontSize={11} fontWeight={600}>
                {p}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </AnimatedDiagram>
  );
}

/* ───────────────────────── BankConflictAnimation ───────────────────────── */

const ROW_COLORS = ["var(--viz-blue)", "var(--viz-orange)", "var(--viz-purple)", "var(--viz-green)"];

function BankConflictAnimation() {
  const [padded, setPadded] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setPadded((p) => !p), 2800);
    return () => clearInterval(id);
  }, []);

  const left = 50;
  const bankW = 19;
  const top = 46;

  return (
    <AnimatedDiagram
      height={270}
      caption="Eight lanes each read 16 bytes (4 banks) from a different row. With 128-byte rows every read lands on banks 0–3 and they queue up. Padding each row by 16 bytes shifts each row 4 banks over, so all eight reads go through at once."
    >
      <svg viewBox="0 0 700 260" style={{ width: "100%", height: "100%" }}>
        <text x={350} y={18} textAnchor="middle" fill="var(--viz-text)" fontSize={13} fontWeight={700}>
          {padded ? "Padded rows: 144-byte stride" : "Unpadded rows: 128-byte stride"}
        </text>
        {Array.from({ length: 32 }, (_, b) => (
          <g key={b}>
            <rect x={left + b * bankW} y={top - 14} width={bankW - 2} height={10} rx={2} fill="var(--viz-surface)" stroke="var(--viz-border)" />
            {b % 4 === 0 && (
              <text x={left + b * bankW + 1} y={top - 18} fill="var(--viz-faint)" fontSize={9}>
                {b}
              </text>
            )}
          </g>
        ))}
        <text x={left - 6} y={top - 6} textAnchor="end" fill="var(--viz-faint)" fontSize={9}>
          bank
        </text>
        {Array.from({ length: 8 }, (_, r) => {
          const bank = padded ? (r * 4) % 32 : 0;
          const level = padded ? 0 : r;
          return (
            <g
              key={r}
              style={{
                transform: `translate(${left + bank * bankW}px, ${top + level * 22}px)`,
                transition: "transform 0.7s ease",
              }}
            >
              <rect width={bankW * 4 - 2} height={18} rx={3} fill={tint(ROW_COLORS[r % 4], 35)} stroke={ROW_COLORS[r % 4]} />
              <text x={bankW * 2 - 1} y={13} textAnchor="middle" fill="var(--viz-text)" fontSize={10} fontWeight={600}>
                row {r}
              </text>
            </g>
          );
        })}
        <text x={350} y={240} textAnchor="middle" fill={padded ? "var(--viz-green)" : "var(--viz-red)"} fontSize={13} fontWeight={700}>
          {padded ? "1 pass: no two rows share a bank" : "8 passes: 8-way bank conflict on banks 0–3"}
        </text>
      </svg>
    </AnimatedDiagram>
  );
}

/* ───────────────────────── Formula ───────────────────────── */

function Formula() {
  const serif = { fontFamily: "'Cambria Math', 'STIX Two Math', 'Times New Roman', serif", fontStyle: "italic" };
  return (
    <div
      role="math"
      aria-label="Attention of Q, K, V equals softmax of Q K transpose over square root of d k, times V"
      style={{
        ...chartCard,
        textAlign: "center",
        fontSize: "clamp(0.9em, 4vw, 1.25em)",
        whiteSpace: "nowrap",
        color: "var(--viz-text)",
        padding: "1.1em 0.6em",
        overflowX: "auto",
      }}
    >
      <span style={{ ...serif, fontStyle: "normal" }}>Attention</span>
      <span style={serif}>(Q, K, V)</span> ={" "}
      <span style={{ ...serif, fontStyle: "normal" }}>softmax</span>
      <span style={{ fontSize: "1.6em", verticalAlign: "middle" }}>(</span>
      <span style={{ display: "inline-flex", flexDirection: "column", verticalAlign: "middle", textAlign: "center", margin: "0 0.15em" }}>
        <span style={{ ...serif, padding: "0 0.3em", borderBottom: "1.5px solid currentColor" }}>
          QK<sup style={{ fontSize: "0.6em" }}>T</sup>
        </span>
        <span style={{ ...serif, padding: "0.1em 0.3em 0" }}>
          √<span style={{ borderTop: "1.5px solid currentColor" }}>d<sub style={{ fontSize: "0.6em" }}>k</sub></span>
        </span>
      </span>
      <span style={{ fontSize: "1.6em", verticalAlign: "middle" }}>)</span>
      <span style={serif}> V</span>
    </div>
  );
}

/* ───────────────────────── StackedBars ───────────────────────── */

function StackedBars({ title, bars, caption }) {
  const pct = (v, total) => {
    const p = (v / total) * 100;
    return p < 0.05 ? "~0%" : p < 1 ? `${p.toFixed(2)}%` : `${p.toFixed(1)}%`;
  };

  return (
    <div style={chartCard}>
      <div style={{ fontSize: "0.9em", fontWeight: 600, color: "var(--viz-text)", marginBottom: "0.8em" }}>{title}</div>
      {bars.map((b) => {
        const total = b.segments.reduce((s, seg) => s + seg.value, 0);
        return (
          <div key={b.label} style={{ marginBottom: "1.3em" }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.3em 1em", fontSize: "0.85em", marginBottom: "0.4em" }}>
              <b style={{ color: "var(--viz-text)" }}>{b.label}</b>
              <b style={{ color: "var(--viz-orange)" }}>{b.note}</b>
            </div>
            <div style={{ display: "flex", height: 30, borderRadius: 4, overflow: "hidden" }} role="img" aria-label={`${b.label}: ${b.segments.map((s) => `${s.label} ${pct(s.value, total)}`).join(", ")}`}>
              {b.segments.map((seg) => {
                const share = seg.value / total;
                return (
                  <div
                    key={seg.label}
                    style={{
                      flex: `${share} 0 0`,
                      minWidth: share > 0.0005 ? 2 : 0,
                      background: seg.color,
                      opacity: 0.88,
                      color: "var(--viz-on-accent)",
                      fontSize: "0.78em",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {share > 0.12 ? pct(seg.value, total) : ""}
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35em 1.2em", marginTop: "0.6em", fontSize: "0.78em", color: "var(--viz-muted)" }}>
              {b.segments.map((seg) => (
                <span key={seg.label} style={{ display: "inline-flex", alignItems: "center", gap: "0.4em" }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: seg.color, flex: "none" }} />
                  {seg.label}: {pct(seg.value, total)}
                </span>
              ))}
            </div>
          </div>
        );
      })}
      {caption && <p style={captionStyle}>{caption}</p>}
    </div>
  );
}

/* ───────────────────────── data ───────────────────────── */

const sec = (v) => (v === 0 ? "0" : v.toFixed(2));
const ms = (v) => (v === 0 ? "0" : v < 2 ? v.toFixed(2) : v.toFixed(1));

const MATMUL_E2E = [
  { k: "NumPy\nCPU", tokS: 2.03, color: "var(--viz-faint)" },
  { k: "naive", tokS: 1.25, color: "var(--viz-blue)" },
  { k: "smem\ncoalesced", tokS: 1.25, color: "var(--viz-blue)" },
  { k: "cache\nblocking", tokS: 1.06, color: "var(--viz-blue)" },
  { k: "tiled", tokS: 0.93, color: "var(--viz-blue)" },
  { k: "1D block\ntiling", tokS: 0.76, color: "var(--viz-blue)" },
  { k: "2D block\ntiling", tokS: 0.63, color: "var(--viz-blue)" },
  { k: "MMA\nTF32", tokS: 0.52, color: "var(--viz-green)" },
  { k: "cuBLAS", tokS: 0.09, color: "var(--viz-purple)" },
];

const ATTN_LADDER = [
  { label: "naive", value: 3016 },
  { label: "tiled", value: 1093 },
  { label: "flash", value: 97.6 },
  { label: "flash optimized", value: 15.0 },
  { label: "MMA, fp32 in", value: 10.1, color: "var(--viz-green)" },
  { label: "MMA, fp16 in", value: 4.7, color: "var(--viz-green)", highlight: true },
  { label: "PyTorch fp32", value: 1.3, color: "var(--viz-purple)", ref: true },
  { label: "PyTorch fp16", value: 0.25, color: "var(--viz-purple)", ref: true },
];

const FP32 = "var(--viz-orange)";
const FP16 = "var(--viz-blue)";

const JOURNAL = [
  { s: "start", tokS: 16.2, color: FP32 },
  { s: "cp.async", tokS: 12.7, color: FP32 },
  { s: "4\nwarps", tokS: 10.7, color: FP32 },
  { s: "O in\nregs", tokS: 8.4, color: FP32 },
  { s: "fp16\ninputs", tokS: 4.7, color: FP16 },
  { s: "split-Q", tokS: 4.1, color: FP16 },
  { s: "lazy\nrescale", tokS: 3.7, color: FP16 },
  { s: "template", tokS: 2.0, color: FP16 },
  { s: ".trans", tokS: 1.31, color: FP16 },
  { s: "cuDNN", tokS: 0.29, color: "var(--viz-purple)" },
];

const SWEEP_S = [256, 512, 1024, 2048, 4096, 8192];
const SWEEP = [
  { label: "d = 64", color: "var(--viz-green)", r: [0.23, 0.31, 0.5, 0.64, 0.71, 0.79] },
  { label: "d = 128", color: "var(--viz-blue)", r: [0.24, 0.27, 0.41, 0.48, 0.56, 0.6] },
  { label: "d = 256", color: "var(--viz-orange)", r: [0.16, 0.24, 0.3, 0.34, 0.39, 0.39] },
  { label: "d = 512", color: "var(--viz-purple)", r: [0.2, 0.29, 0.38, 0.45, 0.48, 0.5] },
];

function Table({ head, rows, align }) {
  return (
    <div style={{ overflowX: "auto", margin: "1.2em 0" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid var(--viz-border)" }}>
            {head.map((h, i) => (
              <th key={h} style={{ ...th, textAlign: align[i] }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} style={{ borderBottom: "1px solid var(--viz-border)", background: r.hl ? tint("var(--viz-green)", 10) : undefined }}>
              {r.cells.map((c, i) => (
                <td key={i} style={{ ...td, textAlign: align[i], fontWeight: r.hl ? 700 : 400 }}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ───────────────────────── BLOG CONTENT ───────────────────────── */

const title = "Writing CUDA Kernels from Scratch, Part 2: Tensor Cores and Flash Attention";

const content = (
  <div className="ifs-viz" style={{ width: "100%" }}>
    <style>{VIZ_CSS}</style>

    <div style={{ ...chartCard, margin: "0 0 1.6em" }}>
      This post continues{" "}
      <a href={PART1}>Writing CUDA Kernels from Scratch: A Beginner's Guide</a>.
      Part 1 covered threads and blocks, shared-memory tiling and register
      blocking for matrix multiplication. If those terms are new, start there.
    </div>

    <p>
      Part 1 ended with a register-blocked matmul kernel that was 3.5× faster
      than my naive one and still well behind cuBLAS. This post picks up from
      there, in{" "}
      <a href={REPO} target="_blank" rel="noreferrer">
        Tensorax
      </a>
      , the deep learning framework I'm writing from scratch in C++ and CUDA.
      It covers two things:
    </p>
    <ul>
      <li>
        <b>Finishing the matmul:</b> block tiling, then my first kernel on{" "}
        <b>Tensor Cores</b>, using inline PTX assembly.
      </li>
      <li>
        <b>Attention:</b> five kernels from naive to Flash-Attention-style,
        then the optimizations that took the Tensor Core version from 16.2
        ms to 1.31 ms.
      </li>
    </ul>
    <p>
      The best result: on one configuration, my attention kernel reaches{" "}
      <b>24.7 TFLOPS, 0.79× of cuDNN</b> (PyTorch's fused attention). On most
      configurations it's 2–5× slower. I'll show both, and the mistakes in my
      own measurements I had to correct along the way.
    </p>

    <h2>Setup, and how things were measured</h2>
    <p>
      Everything runs on an <b>RTX 3070 Ti Laptop GPU</b> (Ampere, sm_86).
      The numbers come from two kinds of measurement, and they shouldn't be
      mixed:
    </p>
    <ul>
      <li>
        <b>Kernel time</b> from Nsight Systems: GPU time for one launch after
        three warm-up launches. This is the kernel alone.
      </li>
      <li>
        <b>End-to-end time</b> from the benchmark scripts: wall-clock time over
        many runs, including the Python wrapper, output allocation and
        synchronization.
      </li>
    </ul>
    <p>
      The numbers in Part 1 came from an older version of the benchmark, so
      compare numbers within this post, not across the two posts.
    </p>

    {/* ───────────── MATMUL ───────────── */}
    <h2>Part A: Finishing the matmul</h2>

    <h3>Block tiling: more outputs per thread</h3>
    <p>
      Part 1's last idea was register blocking: each thread computes several
      outputs and keeps operands in registers to reuse them. Block tiling
      pushes that further.
    </p>
    <ul>
      <li>
        <b>1D block tiling:</b> each thread computes 8 outputs in a column.
        One value read from shared memory feeds 8 multiply-adds instead of 1.
      </li>
      <li>
        <b>2D block tiling:</b> each thread computes a 4×4 tile of outputs. It
        loads 4 values of A and 4 of B into registers and does all 16
        multiply-adds between them, an outer product.
      </li>
    </ul>
    <p>Kernel time for each variant (Nsight Systems, 1024×1024×1024 fp32, one launch):</p>

    <Table
      head={["Kernel", "Kernel time", "vs naive"]}
      align={["left", "right", "right"]}
      rows={[
        { cells: ["naive", "2.51 ms", "1.00×"] },
        { cells: ["smem coalesced", "2.50 ms", "1.01×"] },
        { cells: ["shared-memory cache blocking", "1.93 ms", "1.30×"] },
        { cells: ["tiled", "1.48 ms", "1.70×"] },
        { cells: ["1D block tiling", "624 µs", "4.03×"] },
        { cells: ["2D block tiling", "484 µs", "5.20×"], hl: true },
      ]}
    />
    <p>
      One honest note: "smem coalesced" performs exactly like naive because,
      despite its name, it never actually uses the shared-memory load. It has
      the same inner loop with a different thread layout. Each real step
      after that adds operand reuse, and the speedup follows the reuse.
    </p>

    <h3>Tensor Cores</h3>
    <p>
      Everything so far runs on the GPU's normal CUDA cores, one
      multiply-add per instruction. Ampere GPUs also have{" "}
      <b>Tensor Cores</b>: units that multiply small matrices in a single
      instruction. A warp (32 threads) issues one <code>mma.sync</code>, and
      the hardware computes a whole 16×8 output tile.
    </p>
    <p>
      There's no friendly C++ API for the exact form I wanted, so the kernel
      uses inline PTX, NVIDIA's GPU assembly. This is the wrapper from{" "}
      <code>matmul.cu</code>:
    </p>
    <Code
      language="cpp"
      content={`__device__ __forceinline__ void mma_m16n8k8_tf32(
    float d[4], const float a[4], const float b[2], const float c[4]) {
    // TF32 inputs travel as 32-bit registers; the hardware keeps
    // only 10 mantissa bits when it multiplies.
    uint32_t a0 = __float_as_uint(a[0]), a1 = __float_as_uint(a[1]);
    uint32_t a2 = __float_as_uint(a[2]), a3 = __float_as_uint(a[3]);
    uint32_t b0 = __float_as_uint(b[0]), b1 = __float_as_uint(b[1]);
    asm volatile(
        "mma.sync.aligned.m16n8k8.row.col.f32.tf32.tf32.f32 "
        "{%0, %1, %2, %3}, {%4, %5, %6, %7}, {%8, %9}, {%10, %11, %12, %13};\\n"
        : "=f"(d[0]), "=f"(d[1]), "=f"(d[2]), "=f"(d[3])
        : "r"(a0), "r"(a1), "r"(a2), "r"(a3), "r"(b0), "r"(b1),
          "f"(c[0]), "f"(c[1]), "f"(c[2]), "f"(c[3]));
}`}
      expander={false}
      copy={true}
    />
    <p>
      <code>m16n8k8</code> means one instruction multiplies a 16×8 tile of A
      by an 8×8 tile of B and adds the result into a 16×8 tile of C. The
      inputs are <b>TF32</b>: fp32 numbers with the mantissa cut to 10 bits.
      That's less precise than fp32, which is the price of using Tensor
      Cores on fp32 data.
    </p>
    <p>
      The kernel around it gives each block a 128×128 tile of C, split across
      4 warps that each own a 64×64 piece. Every 16 columns of K, the block
      loads tiles of A and B into shared memory with <code>float4</code>{" "}
      loads, and each warp runs 4 × 8 × 2 = 64 <code>mma.sync</code> calls
      on them.
    </p>

    <ThroughputChart
      data={MATMUL_E2E}
      title="Matmul end-to-end time (3 × 1024×1024 fp32, 100 runs, lower is better)"
      xLabel=""
      xKey="k"
      yMax={2.4}
      unit="s"
      format={sec}
      height={300}
    />
    <p>
      End to end, the Tensor Core kernel takes 0.52 s for 100 runs (about{" "}
      <b>1.24 TFLOPS</b>) against 0.63 s for 2D block tiling. cuBLAS takes
      0.09 s (about 7.4 TFLOPS), so my best matmul is still roughly{" "}
      <b>6× slower</b>. The kernel is missing things cuBLAS-class kernels
      rely on: it loads each tile synchronously with two block-wide barriers
      per step instead of prefetching the next tile while computing, and it
      reads Tensor Core fragments straight from shared memory without{" "}
      <code>ldmatrix</code>. Those are the next steps. The attention kernel
      below uses both, which is part of why it got further.
    </p>

    {/* ───────────── ATTENTION ───────────── */}
    <h2>Part B: Attention</h2>
    <p>Scaled dot-product attention, as defined in the Transformer paper:</p>
    <Formula />
    <p>
      Read inside out, that's four steps. A straightforward implementation,
      like eager PyTorch, runs each one as a separate kernel:
    </p>
    <ol>
      <li>
        <b>QKᵀ:</b> score every query against every key, giving an{" "}
        <i>S</i>×<i>S</i> score matrix per head.
      </li>
      <li>
        <b>÷ √d_k:</b> scale every score.
      </li>
      <li>
        <b>softmax:</b> for each row, subtract the max, exponentiate, and
        divide by the sum, turning scores into weights.
      </li>
      <li>
        <b>× V:</b> take the weighted sum of the value rows.
      </li>
    </ol>

    <div
      style={{
        border: "1px solid var(--viz-border)",
        borderLeft: "4px solid var(--viz-green)",
        background: tint("var(--viz-green)", 8),
        padding: "0.9em 1.1em",
        margin: "1.4em 0",
        borderRadius: "0 8px 8px 0",
      }}
    >
      <p style={{ margin: "0 0 0.6em" }}>
        <b>TL;DR</b> The two matrix multiplies do 98% of attention's math and
        keep the GPU busy. The scale and the softmax do under 2% of the math
        but take about 44% of the time, because they move a 537 MB score
        matrix through memory for a few operations per score. So the softmax
        is the part to fix, by making fewer trips to memory rather than doing
        fewer FLOPs. My first kernel used a naive three-pass softmax, and
        switching to a one-pass online softmax made it 2.8× faster.
      </p>
      <a href="#online-softmax" style={{ fontWeight: 600 }}>
        Skip the profiling and jump to "Online softmax: three passes become
        one" ↓
      </a>
    </div>

    <p>
      Two terms come up a lot from here on, so here they are in plain
      language first. Think of a GPU as a very fast cook with a pantry down
      the hall:
    </p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "1em", margin: "1em 0 1.4em" }}>
      {[
        {
          title: "Compute-bound",
          color: "var(--viz-blue)",
          body: "The cook is the bottleneck. Ingredients arrive faster than they can be chopped, so the kitchen is always busy cooking. To go faster, you need a faster cook or less cooking. Big matrix multiplies are like this: each number fetched gets used in thousands of multiplications.",
        },
        {
          title: "Memory-bound",
          color: "var(--viz-orange)",
          body: "The trips to the pantry are the bottleneck. Each ingredient gets one quick chop, then the cook waits for the next one. A faster cook changes nothing. To go faster, you need fewer trips. The softmax is like this: it fetches each score, does one or two operations, and writes it back.",
        },
      ].map((c) => (
        <div
          key={c.title}
          style={{
            flex: "1 1 240px",
            border: "1px solid var(--viz-border)",
            borderTop: `4px solid ${c.color}`,
            background: tint(c.color, 8),
            borderRadius: 8,
            padding: "0.8em 1em",
          }}
        >
          <div style={{ fontWeight: 700, color: c.color, marginBottom: "0.3em" }}>{c.title}</div>
          <div style={{ fontSize: "0.92em" }}>{c.body}</div>
        </div>
      ))}
    </div>
    <p>
      Which one a step is decides what's worth optimizing: making a
      memory-bound step do less math won't speed it up, but making fewer trips
      to memory will. The profile below puts numbers on this.
    </p>

    <h3>Profile of each step</h3>
    <p>
      Every kernel does two things: math, and moving data between the GPU's
      memory (DRAM) and its cores. Which one limits it depends on its{" "}
      <b>arithmetic intensity</b>: how many floating-point operations it does
      per byte it moves.
    </p>
    <div
      style={{
        borderLeft: "4px solid var(--viz-blue)",
        background: tint("var(--viz-blue)", 10),
        padding: "0.8em 1em",
        margin: "1em 0 1.2em",
        borderRadius: "0 6px 6px 0",
      }}
    >
      <b>Arithmetic intensity (AI)</b> = FLOPs ÷ bytes moved to and from
      memory.
      <br />A kernel can't finish faster than its math takes at peak compute,
      or faster than its data takes at full memory bandwidth, so its time is
      roughly the larger of the two. For the estimates below I use an{" "}
      <b>NVIDIA A100 (40 GB)</b>: <b>19.5 TFLOPS</b> in fp32 and{" "}
      <b>1,555 GB/s</b> of HBM bandwidth. Dividing one by the other, it needs
      about <b>12.5 FLOPs per byte</b> to keep its cores busy. Above that, a
      kernel is <b>compute-bound</b>. Below it, the kernel is{" "}
      <b>memory-bound</b>: its time is set by the bytes it moves, not the math
      it does.
    </div>
    <p>
      Take a typical head size: B=4, H=8, S=2048, <i>d_k</i> = <i>d_v</i> =
      64, in fp32. The score matrix is 32 heads × 2048 × 2048 × 4 bytes ={" "}
      <b>537 MB</b>, and every step after QKᵀ reads it and writes it back:
    </p>

    <Table
      head={["Step", "Compute (FLOPs)", "HBM traffic", "AI (FLOP/B)", "Bottleneck", "Est. time (A100)"]}
      align={["left", "right", "left", "right", "left", "right"]}
      rows={[
        {
          cells: [
            "1. QKᵀ",
            "17.18 GFLOP (2BHS²d_k)",
            "570.43 MB (read Q, K; write P)",
            "30.1",
            "Compute-bound (0.88 ms compute vs 0.37 ms memory)",
            "0.88 ms",
          ],
        },
        {
          cells: [
            "2. ÷ √d_k",
            "0.13 GFLOP (BHS²)",
            "1,073.74 MB (read P; write P′)",
            "0.125",
            "Memory-bound (0.01 ms compute vs 0.69 ms memory)",
            "0.69 ms",
          ],
        },
        {
          cells: [
            "3. softmax",
            "0.54 GFLOP (≈ 4BHS²)",
            "1,073.74 MB (read P′; write A)",
            "0.50",
            "Memory-bound (0.03 ms compute vs 0.69 ms memory)",
            "0.69 ms",
          ],
          hl: true,
        },
        {
          cells: [
            "4. × V",
            "17.18 GFLOP (2BHS²d_k)",
            "570.43 MB (read A, V; write O)",
            "30.1",
            "Compute-bound (0.88 ms compute vs 0.37 ms memory)",
            "0.88 ms",
          ],
        },
        {
          cells: ["Total", "35.03 GFLOP", "3,288.34 MB (3.29 GB)", "10.7", "Mixed", "3.14 ms"],
        },
      ]}
    />

    <p>Why each step lands where it does:</p>
    <ul>
      <li>
        <b>QKᵀ is compute-bound (AI 30.1).</b> Each element of Q and K is
        loaded once and used in 2,048 dot products, so there's a lot of math
        per byte. Most of its traffic is writing the 537 MB score matrix, and
        that's what caps its AI at roughly <i>d_k</i>/2 ≈ 32. That's still
        above 12.5, so the math takes longer than the memory (0.88 vs 0.37 ms).
      </li>
      <li>
        <b>÷ √d_k is memory-bound (AI 0.125).</b> One multiply per score,
        against 4 bytes read and 4 bytes written. It's 100× below the ridge
        point: the math would take 0.01 ms, but moving 1.07 GB takes 0.69 ms.
      </li>
      <li>
        <b>softmax is memory-bound (AI 0.50).</b> About 4 operations per score
        (max, subtract and exponentiate, sum, divide) for the same 8 bytes. A
        2,048-score row fits on chip, so each score is read once and written
        once, and that's still 25× below the ridge point: 0.03 ms of math, 0.69
        ms of memory.
      </li>
      <li>
        <b>× V is compute-bound (AI 30.1).</b> The mirror image of QKᵀ: each
        weight in A is used for 64 output columns and each row of V for 2,048
        queries. Reading the 537 MB weight matrix dominates the traffic, and
        the AI again comes out near <i>d_k</i>/2.
      </li>
    </ul>

    <StackedBars
      title="Standard attention, step by step (B=4, H=8, S=2048, d_k=64, fp32, A100)"
      bars={[
        {
          label: "Share of FLOPs",
          note: "scale + softmax: 1.9%",
          segments: [
            { label: "QKᵀ", value: 17.18, color: "var(--viz-blue)" },
            { label: "÷ √d_k", value: 0.134, color: "var(--viz-red)" },
            { label: "softmax", value: 0.537, color: "var(--viz-orange)" },
            { label: "× V", value: 17.18, color: "var(--viz-purple)" },
          ],
        },
        {
          label: "Share of time (estimated)",
          note: "scale + softmax: 44%",
          segments: [
            { label: "QKᵀ", value: 0.88, color: "var(--viz-blue)" },
            { label: "÷ √d_k", value: 0.69, color: "var(--viz-red)" },
            { label: "softmax", value: 0.69, color: "var(--viz-orange)" },
            { label: "× V", value: 0.88, color: "var(--viz-purple)" },
          ],
        },
      ]}
      caption="FLOPs and bytes counted exactly; times are roofline estimates on an A100 (40 GB), each step as its own kernel, taking the larger of compute time and memory time. Not measured."
    />

    <LogBarChart
      title="Arithmetic intensity of each step on an A100 (FLOPs per byte, log scale)"
      rows={[
        { label: "QKᵀ", value: 30.1, color: "var(--viz-blue)" },
        { label: "× V", value: 30.1, color: "var(--viz-purple)" },
        { label: "softmax", value: 0.5, color: "var(--viz-orange)", highlight: true },
        { label: "÷ √d_k", value: 0.125, color: "var(--viz-red)" },
        { label: "compute-bound at", value: 12.5, color: "var(--viz-green)", ref: true },
      ]}
      minExp={-1}
      maxExp={2}
      tickLabel={(t) => `${t}`}
      valueLabel={(v) => (v < 1 ? `${v}` : v.toFixed(1))}
    />

    <p>
      The two matmuls do 98% of the FLOPs, and they're compute-bound: the GPU
      spends their time doing math, which is what it's built for. The scale
      and the softmax do <b>under 2% of the FLOPs but take 44% of the time</b>,
      and almost all of it is spent waiting on memory. Per FLOP, the softmax
      costs about 25× more time than a matmul. Even with the scale folded into
      the QKᵀ kernel, as many implementations do, the softmax alone is still
      over a quarter of the time.
    </p>
    <p>
      Head size shifts the balance. The matmuls' cost per score grows with{" "}
      <i>d_k</i>, and the softmax's doesn't. At <i>d_k</i> = 64 the
      element-wise steps are 44% of the time. At <i>d_k</i> = 512, the
      journal's reference workload below, the matmuls dominate.
    </p>
    <p>
      So the softmax is the step worth optimizing, and the goal isn't fewer
      FLOPs. It's fewer bytes: keep the scores on chip instead of writing a
      537 MB matrix and reading it back. That's the idea behind Flash
      Attention. My kernels get there in stages, and the first stage is the
      softmax itself.
    </p>

    <h3>The naive softmax: where the time goes</h3>
    <div
      style={{
        borderLeft: "4px solid var(--viz-orange)",
        background: tint("var(--viz-orange)", 10),
        padding: "0.8em 1em",
        margin: "1em 0 1.2em",
        borderRadius: "0 6px 6px 0",
      }}
    >
      <b>Naive softmax</b> computes <code>softmax(x)ᵢ = exp(xᵢ − max) / Σ exp(xⱼ − max)</code>{" "}
      directly, in three passes over the scores: <b>(1)</b> find the max,{" "}
      <b>(2)</b> sum the exponentials, <b>(3)</b> divide each exponential by
      the sum. Each pass needs the previous pass's result: the exponentials
      need the final max (subtracting it keeps <code>exp</code> from
      overflowing), and the division needs the final sum. So as written, the
      passes can't be merged.
    </div>

    <div
      style={{
        border: "1px solid var(--viz-border)",
        borderLeft: "4px solid var(--viz-green)",
        background: tint("var(--viz-green)", 8),
        padding: "0.9em 1.1em",
        margin: "1.4em 0",
        borderRadius: "0 8px 8px 0",
      }}
    >
      <p style={{ margin: "0 0 0.6em" }}>
        <b>TL;DR</b> Naive softmax touches every score four times: it reads the
        score matrix three times and writes it once. Each pass does only one or
        two operations per score, so all three passes are memory-bound, and
        the math is about 2.5% of the time. The cost is set by how many times
        the matrix crosses the memory bus, not by how many FLOPs it does. In my
        attention kernel the three passes are even worse, because each one
        recomputes every Q·K dot product. Online softmax merges the passes.
      </p>
      <a href="#online-softmax" style={{ fontWeight: 600 }}>
        Skip the profiling and jump to "Online softmax: three passes become
        one" ↓
      </a>
    </div>

    <h3>Profile of the naive softmax, pass by pass</h3>
    <p>
      Take the same score matrix as before: 537 MB on the same A100, and run
      the naive softmax over it as written, with each pass a sweep through
      memory. As in the attention table, subtract-and-exponentiate counts as
      one operation:
    </p>

    <Table
      head={["Pass", "Compute (FLOPs)", "HBM traffic", "AI (FLOP/B)", "Bottleneck", "Est. time (A100)"]}
      align={["left", "right", "left", "right", "left", "right"]}
      rows={[
        {
          cells: [
            "1. find the max",
            "0.13 GFLOP (BHS²)",
            "536.87 MB (read S)",
            "0.25",
            "Memory-bound (0.007 ms compute vs 0.35 ms memory)",
            "0.35 ms",
          ],
        },
        {
          cells: [
            "2. sum of exponentials",
            "0.27 GFLOP (2BHS²)",
            "536.87 MB (read S)",
            "0.50",
            "Memory-bound (0.014 ms compute vs 0.35 ms memory)",
            "0.35 ms",
          ],
        },
        {
          cells: [
            "3. normalize",
            "0.27 GFLOP (2BHS²)",
            "1,073.74 MB (read S; write P)",
            "0.25",
            "Memory-bound (0.014 ms compute vs 0.69 ms memory)",
            "0.69 ms",
          ],
        },
        {
          cells: ["Total", "0.67 GFLOP", "2,147.48 MB (2.15 GB)", "0.31", "Memory-bound", "1.38 ms"],
          hl: true,
        },
      ]}
    />

    <p>Why each pass lands where it does:</p>
    <ul>
      <li>
        <b>Pass 1 is memory-bound (AI 0.25).</b> One comparison per score,
        against a 4-byte read. That's 50× below the ridge point: the
        comparisons would take 0.007 ms, but reading 537 MB takes 0.35 ms.
      </li>
      <li>
        <b>Pass 2 is memory-bound (AI 0.50).</b> A subtract-and-exponentiate
        and an add per score, for the same 4 bytes. The exponential sounds
        expensive, but GPUs compute it on dedicated special-function units, so
        the pass is still 25× below the ridge point. It waits on memory just
        like pass 1.
      </li>
      <li>
        <b>Pass 3 is memory-bound (AI 0.25).</b> It recomputes each
        exponential and divides it by the sum: two operations per score again,
        but now it reads 4 bytes <i>and</i> writes 4 bytes. Twice the traffic
        of the other passes, so twice the time.
      </li>
    </ul>

    <StackedBars
      title="Naive softmax, pass by pass (537 MB score matrix, fp32, A100)"
      bars={[
        {
          label: "Share of FLOPs",
          note: "0.67 GFLOP in total",
          segments: [
            { label: "pass 1: max", value: 0.134, color: "var(--viz-orange)" },
            { label: "pass 2: sum of exp", value: 0.268, color: "var(--viz-red)" },
            { label: "pass 3: normalize", value: 0.268, color: "var(--viz-purple)" },
          ],
        },
        {
          label: "Share of time (estimated)",
          note: "math: 2.5% of the time",
          segments: [
            { label: "pass 1: max", value: 0.345, color: "var(--viz-orange)" },
            { label: "pass 2: sum of exp", value: 0.345, color: "var(--viz-red)" },
            { label: "pass 3: normalize", value: 0.69, color: "var(--viz-purple)" },
          ],
        },
      ]}
      caption="FLOPs and bytes counted exactly; times are roofline estimates on an A100 (40 GB), each pass as one sweep through memory, taking the larger of compute time and memory time. Not measured."
    />

    <LogBarChart
      title="Arithmetic intensity of each pass on an A100 (FLOPs per byte, log scale)"
      rows={[
        { label: "pass 2: sum of exp", value: 0.5, color: "var(--viz-red)" },
        { label: "pass 1: max", value: 0.25, color: "var(--viz-orange)" },
        { label: "pass 3: normalize", value: 0.25, color: "var(--viz-purple)" },
        { label: "whole softmax", value: 0.31, color: "var(--viz-blue)", highlight: true },
        { label: "compute-bound at", value: 12.5, color: "var(--viz-green)", ref: true },
      ]}
      minExp={-1}
      maxExp={2}
      tickLabel={(t) => `${t}`}
      valueLabel={(v) => (v < 1 ? `${v}` : v.toFixed(1))}
    />

    <p>
      Every pass is memory-bound, so the FLOPs barely matter: the math is
      about 0.035 ms of the 1.38 ms. What matters is how many times the score
      matrix crosses the memory bus. Naive softmax reads it three times and
      writes it once, which is <b>2.15 GB of traffic for a 537 MB matrix</b>.
    </p>
    <p>
      That's also why the softmax in the attention table took 0.69 ms: that
      number assumes each 2,048-score row stays on chip, so every score is
      read once and written once. Written as three passes over memory, the
      same softmax takes twice as long. Each pass removed saves a full 537 MB
      read, which makes the number of passes the thing to attack.
    </p>

    <h3>The same three passes inside my attention kernel</h3>
    <p>
      My first attention kernel fuses all four steps into one and never
      writes the score matrix to memory. Instead, it stores no scores at all,
      and pays for that elsewhere. It runs the naive softmax with one thread
      per output element: one query row × one of the <i>d_v</i> output
      columns. Since it keeps no scores, every one of the three passes
      recomputes every Q·K dot product:
    </p>
    <Code
      language="cpp"
      content={`// one thread = one (query row, output column); condensed from attn.cu
float m = -FLT_MAX;                                  // pass 1: row max
for (int j = 0; j < S; j++) m = fmaxf(m, dot(q, K[j]) * scale);

float l = 0.0f;                                      // pass 2: sum of exps
for (int j = 0; j < S; j++) l += expf(dot(q, K[j]) * scale - m);

float out = 0.0f;                                    // pass 3: normalize, x V
for (int j = 0; j < S; j++)
    out += expf(dot(q, K[j]) * scale - m) / l * V[j][col];`}
      expander={false}
      copy={true}
    />
    <p>
      On the reference workload (B=4, H=8, S=256, <i>d_k</i> = <i>d_v</i> =
      512) that's 4.2 million threads, each computing 256 dot products of
      length 512 (1,024 FLOPs each) per pass.
    </p>

    <h3>Profile of the naive attention kernel</h3>
    <p>
      The kernel has five sections, and my section profiler,{" "}
      <code>benchmarks/profile_sections.py</code>, uses the same names.
      Here's the work in each one:
    </p>

    <Table
      head={["Kernel section", "Per thread", "Total work", "Share"]}
      align={["left", "left", "right", "right"]}
      rows={[
        { cells: ["Setup: index math, pointers", "a few integer ops", "~0", "~0%"] },
        { cells: ["Softmax pass 1: find the row max", "256 dot products", "1,100 GFLOP", "33.3%"] },
        { cells: ["Softmax pass 2: sum of exponentials", "256 dot products, 256 exp", "1,100 GFLOP + 1.1 G exp", "33.3%"] },
        { cells: ["Softmax pass 3: normalize, multiply by V", "256 dot products, 256 exp, 256 divides", "1,102 GFLOP + 1.1 G exp", "33.4%"] },
        { cells: ["Write the output", "1 store", "4.2 M stores", "~0%"] },
        { cells: ["Total executed", "", "~3,300 GFLOP", "100%"], hl: true },
        { cells: ["Actually needed (Q·Kᵀ and P·V once)", "", "4.3 GFLOP", "0.13%"] },
      ]}
    />

    <StackedBars
      title="Naive attention kernel: where the work goes"
      bars={[
        {
          label: "By kernel section",
          note: "softmax passes: >99.9%",
          segments: [
            { label: "setup", value: 0.01, color: "var(--viz-faint)" },
            { label: "softmax pass 1: max", value: 1100, color: "var(--viz-orange)" },
            { label: "softmax pass 2: sum of exp", value: 1100, color: "var(--viz-red)" },
            { label: "softmax pass 3: normalize, ×V", value: 1102, color: "var(--viz-purple)" },
            { label: "write output", value: 0.01, color: "var(--viz-faint)" },
          ],
        },
        {
          label: "By cause",
          note: "caused by the 3-pass softmax: 66.5%",
          segments: [
            { label: "Q·K redone in softmax passes 2 and 3", value: 2199, color: "var(--viz-orange)" },
            { label: "Q·K redone by each of 512 output columns", value: 1097, color: "var(--viz-purple)" },
            { label: "softmax math (max, scale, sum, divide)", value: 6.4, color: "var(--viz-blue)" },
            { label: "Q·Kᵀ and P·V, needed once", value: 4.3, color: "var(--viz-green)" },
          ],
        },
      ]}
      caption="Shares of executed floating-point work, counted from the kernel source; the 2.1 billion exponentials are on top. The measured total for this kernel is 3.02 s, about 1 s per pass."
    />

    <p>
      Split by cause instead of by section, the softmax's own math (max,
      scale, sum, divide) is only about 0.2% of the work. Almost everything
      else is Q·K recomputed:
    </p>
    <ul>
      <li>
        <b>Two-thirds: recomputed in passes 2 and 3.</b> This is the price of
        the three-pass shape, and it's what online softmax removes.
      </li>
      <li>
        <b>One-third: recomputed by each of the 512 output columns.</b> The
        threads that share a query row each compute that row's scores again.
        That's the thread layout, and it's the fix after online softmax.
      </li>
    </ul>
    <p>
      Together, every score is computed 1,536 times, about{" "}
      <b>770× more arithmetic</b> than attention needs. The GPU isn't idle:
      it runs over a trillion floating-point operations per second, almost
      all of them redundant.
    </p>

    <h3 id="online-softmax" style={{ scrollMarginTop: "5rem" }}>
      Online softmax: three passes become one
    </h3>
    <p>
      Online softmax breaks the two dependencies behind the three passes by
      keeping running values and correcting them when they turn out to be
      wrong.
    </p>
    <p>
      For a plain softmax over a matrix, online softmax keeps two running
      values per row: the max <code>m</code> and the sum <code>l</code>. When a
      new score raises the max, the sum so far was computed against a max that
      was too small, so it gets multiplied by <code>exp(m_old − m_new)</code>{" "}
      to move it onto the new scale. That folds passes 1 and 2 into one:
    </p>
    <Code
      language="cpp"
      content={`// pass 1: max and sum together
float m = -FLT_MAX, l = 0.0f;
for (int j = 0; j < S; j++) {
    float new_m = fmaxf(m, x[j]);
    l = l * expf(m - new_m) + expf(x[j] - new_m);   // rescale the old sum
    m = new_m;
}
// pass 2: normalize
for (int j = 0; j < S; j++) p[j] = expf(x[j] - m) / l;`}
      expander={false}
      copy={true}
    />
    <p>On the same 537 MB score matrix and the same A100:</p>
    <Table
      head={["", "Naive softmax", "Online softmax"]}
      align={["left", "right", "right"]}
      rows={[
        { cells: ["Passes over memory", "3 reads, 1 write", "2 reads, 1 write"] },
        { cells: ["HBM traffic", "2,147 MB", "1,611 MB"] },
        { cells: ["Operations per score", "5", "up to 7"] },
        { cells: ["AI (FLOP/B)", "0.31", "0.58"] },
        { cells: ["Est. time (A100)", "1.38 ms", "1.04 ms"], hl: true },
      ]}
    />
    <p>
      Online softmax does <b>more</b> math, up to 7 operations per score
      instead of 5, because of the extra exponential and multiply for the
      rescale. It's still faster, <b>1.04 ms instead of 1.38 ms</b>, because
      it moves 25% fewer bytes. On a memory-bound kernel, extra FLOPs are
      nearly free, and every pass you remove saves a full trip through memory.
    </p>
    <p>
      Attention goes one step further. The softmax weights are only ever used
      to multiply V, so the normalize pass can be folded in too: keep a
      running output <code>acc</code> next to <code>m</code> and{" "}
      <code>l</code>, rescale it with the same factor, and divide by{" "}
      <code>l</code> once at the very end. That's how three passes become
      one. This is the loop from my tiled kernel:
    </p>
    <Code
      language="cpp"
      content={`float m = -FLT_MAX, l = 0.0f, acc = 0.0f;
for (int j = 0; j < S; j++) {
    float score   = dot(q, K[j]) * scale;     // computed once per key
    float new_m   = fmaxf(m, score);
    float exp_old = expf(m - new_m);          // rescales everything so far
    float exp_new = expf(score - new_m);
    acc = acc * exp_old + exp_new * V[j][col];
    l   = l   * exp_old + exp_new;
    m   = new_m;
}
out = acc / l;                                // normalize once, at the end`}
      expander={false}
      copy={true}
    />
    <p>
      The correction is cheap compared with what it replaces. Per key, per
      thread:
    </p>
    <Table
      head={["", "Naive softmax (3 passes)", "Online softmax (1 pass)"]}
      align={["left", "right", "right"]}
      rows={[
        { cells: ["Q·K dot products", "3 × 1,024 FLOPs", "1 × 1,024 FLOPs"] },
        { cells: ["Exponentials", "2", "2"] },
        { cells: ["Other math", "3 scales, a divide, a multiply-add", "a scale, 5 multiplies and adds"] },
        { cells: ["Total", "~3,080 FLOPs + 2 exp", "~1,030 FLOPs + 2 exp"], hl: true },
      ]}
    />
    <p>
      Keeping the running values correct costs a few extra multiplies per
      key. Not recomputing the scores saves two 1,024-FLOP dot products per
      key. That predicts about a 3× speedup. The tiled kernel does exactly
      this, and also stages K and V in shared memory: it measures{" "}
      <b>1.09 s against naive's 3.02 s, 2.8×</b>. The output is the same as
      the naive three-pass softmax, up to floating-point rounding. Only the order of
      operations changes.
    </p>

    <h3>Computing each score once</h3>
    <p>
      Online softmax removed the 3× from the passes, but not the 512×. The
      tiled kernel still runs one thread per output column, and each one
      recomputes the same dot products, so it still executes about 1,100
      GFLOP for 4.3 GFLOP of real work.
    </p>
    <p>
      The <b>flash</b> kernel changes the mapping. One thread per query row
      computes each score once, keeps the block of scores in shared memory,
      and reuses them for all 512 output columns. That brings the arithmetic
      down to about what attention needs, and the time from 1.09 s to{" "}
      <b>97.6 ms</b>.
    </p>

    <h3>This is Flash Attention</h3>
    <p>
      That structure has a name. <b>Flash Attention</b> (Dao et al., 2022)
      combines three ideas, and by now all of them have come up:
    </p>
    <ul>
      <li>
        <b>Tiling:</b> load a block of queries and stream K and V through
        on-chip shared memory, block by block.
      </li>
      <li>
        <b>Online softmax:</b> keep the running max, sum and output for each
        query row, and rescale them when a new block raises the max.
      </li>
      <li>
        <b>No score matrix:</b> scores are produced, used and thrown away
        on chip. The 537 MB matrix is never written to memory.
      </li>
    </ul>
    <p>
      That last point is the goal from the profile at the start: fewer
      bytes, not fewer FLOPs. Here's the same A100 example (B=4, H=8, S=2048,{" "}
      <i>d_k</i> = 64, fp32) done the flash way, with 64 query rows per
      block like my kernel:
    </p>
    <Table
      head={["", "Standard attention", "Flash Attention"]}
      align={["left", "right", "right"]}
      rows={[
        { cells: ["Score matrix in HBM", "written and read back", "never"] },
        { cells: ["Compute (FLOPs)", "35.03 GFLOP", "34.9 GFLOP"] },
        { cells: ["HBM traffic", "3,288 MB", "~1,107 MB"] },
        { cells: ["AI (FLOP/B)", "10.7", "~31.5"] },
        { cells: ["Bottleneck", "Mixed", "Compute-bound"] },
        { cells: ["Est. time (A100)", "3.14 ms", "1.79 ms"], hl: true },
      ]}
    />
    <p>
      The traffic is now just Q and O once (17 MB each), plus K and V (34 MB
      together) read once by each of the 32 query blocks. The whole kernel
      becomes compute-bound, and 1.79 ms is essentially the time of the two
      matmuls alone: the softmax has gone from 44% of the time to nearly
      free. (Roofline estimate, not measured, and it ignores K/V hits in L2,
      which would lower the traffic further.)
    </p>
    <p>
      Two follow-ups matter for the rest of this post.{" "}
      <b>FlashAttention-2</b> (Dao, 2023) splits each block's query rows
      across warps and trims the non-matmul work, for example by dividing by
      the sum only once at the end. My kernels use both. <b>FlashAttention-3</b> (Shah et al., 2024) targets
      Hopper GPUs and their dedicated copy and async-matmul hardware, which
      my Ampere GPU doesn't have.
    </p>
    <p>
      My flash kernel has the right structure but runs on CUDA cores. The
      remaining kernels make the same work run faster rather than doing less
      of it:
    </p>
    <ul>
      <li>
        <b>flash optimized:</b> <code>float4</code> loads, warp-shuffle
        reductions and a lazy max update. 15.0 ms.
      </li>
      <li>
        <b>MMA:</b> Q·Kᵀ and P·V on Tensor Cores, fp16 multiply with fp32
        accumulate. 10.1 ms with fp32 inputs, 4.7 ms with fp16 inputs (see
        below).
      </li>
    </ul>

    <LogBarChart
      title="Attention kernels, end-to-end (B=4, H=8, S=256, d=512, log scale)"
      rows={ATTN_LADDER}
      minExp={-1}
      maxExp={4}
      tickLabel={(t) => (t >= 1000 ? `${t / 1000} s` : `${t} ms`)}
      valueLabel={(v) => (v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${v} ms`)}
      caption="From the journal's summary after the switch to fp16 inputs. PyTorch here is cuDNN's fused attention."
    />
    <p>
      From naive to the fp16 Tensor Core kernel is a <b>640×</b> speedup.
      PyTorch's fp16 attention was still <b>19× faster</b>. The rest of the
      post is about that gap.
    </p>

    <h2>The optimization journal</h2>
    <p>
      The first correct Tensor Core kernel took 16.2 ms. I kept a journal in
      the repo for every change I tried. Below are only the ones that worked
      and stayed. The workload is B=4, H=8, S=256, d=512 throughout, and
      run-to-run noise was about ±5–10%.
    </p>

    <ThroughputChart
      data={JOURNAL}
      title="Tensor Core attention, change by change: time per call (lower is better)"
      xLabel=""
      xKey="s"
      yMax={18}
      unit="ms"
      format={ms}
      height={290}
    />
    <p style={{ ...captionStyle, textAlign: "left", marginTop: "-1em" }}>
      B=4, H=8, S=256, d=512. The first four bars use fp32 inputs, the rest
      fp16. The timing method changed a few times over the journal, so read
      the bars as a trend, not side-by-side runs. cuDNN is shown for
      reference.
    </p>

    <h3>1. Moving data less</h3>
    <ul>
      <li>
        <b>Double-buffered <code>cp.async</code>:</b> load the next K/V chunk
        while the Tensor Cores work on the current one. 16.2 → 12.7 ms.
      </li>
      <li>
        <b>Four warps on P·V:</b> split the output columns across 4 warps
        instead of 1. 12.7 → 10.7 ms.
      </li>
      <li>
        <b>Output in registers:</b> accumulate straight into the{" "}
        <code>mma.sync</code> result instead of reading and writing the
        output tile in shared memory on every block. 10.7 → 8.4 ms.
      </li>
    </ul>

    <h3>2. fp16 inputs</h3>
    <p>
      The Tensor Cores already multiplied in fp16, so fp32 inputs were being
      converted chunk by chunk in shared memory. Taking fp16 inputs adds no
      new rounding and drops that conversion, the same way inference stacks
      keep the KV cache in fp16. Measured side by side:{" "}
      <b>10.1 → 4.7 ms</b>. From here I compare against PyTorch's fp16
      attention (0.25 ms).
    </p>

    <h3>3. Every warp runs every phase (split-Q)</h3>
    <p>
      Q·Kᵀ and softmax were still running on warp 0 only. Following Flash
      Attention 2, each block now takes 64 query rows, 16 per warp, and all
      four warps run every phase on their own rows. Softmax moves fully into
      registers: the row max and sum are combined with{" "}
      <code>__shfl_xor_sync</code>, and the probabilities go straight into
      the next Tensor Core instruction. <b>4.7 → 4.1 ms.</b>
    </p>

    <SplitQAnimation />

    <h3>4. Reading what the compiler produced</h3>
    <p>
      A <b>lazy rescale</b> (only rescale the output when the running max
      grows past a threshold) took it to 3.7 ms. Then{" "}
      <code>nvcc -Xptxas=-v</code> showed the real problem:
    </p>
    <Code
      language="text"
      content={`sdpa_kernel_mma_fp16:
  40 registers / thread
  1024 bytes stack frame, 0 spill stores, 0 spill loads`}
      expander={false}
      copy={false}
    />
    <p>
      The 1024-byte stack frame was exactly the output accumulator. Because
      the loop over output chunks had a runtime bound, the compiler had put
      the whole array in <b>local memory</b>. Making the chunk count a
      template parameter gives every loop a compile-time bound:
    </p>
    <Code
      language="cpp"
      content={`template <int DV_CHUNKS>           // d_v / 16, chosen at launch
__global__ void sdpa_kernel_mma_fp16(...) {
    float oacc[DV_CHUNKS][2][4];      // now pinned to registers
    ...
    #pragma unroll
    for (int i = 0; i < DV_CHUNKS; i++) { /* rescale, P·V */ }
}`}
      expander={false}
      copy={true}
    />
    <p>
      Up to d=256 the accumulator now lives fully in registers. At d=512 it
      partly spills at the 255-register limit, and it's still much faster:{" "}
      <b>3.7 → 2.0 ms</b>, the biggest single step in the journal.
    </p>

    <h3>5. Removing work from the hot path</h3>
    <ul>
      <li>
        <b>
          <code>ldmatrix.trans</code> for V:
        </b>{" "}
        transpose each 8×8 tile while loading it, instead of copying V into a
        second transposed buffer behind an extra barrier.{" "}
        <b>1.3–1.9× faster</b> depending on head size, 1.31 ms at the
        reference workload.
      </li>
      <li>
        <b>
          <code>exp2</code> softmax:
        </b>{" "}
        fold the softmax scale and log₂e into Q so each exponential is a
        cheaper <code>exp2</code>. 2–3% at large head sizes.
      </li>
    </ul>

    <h3>6. Removing bank conflicts</h3>
    <p>
      Nsight Compute flagged an <b>11-way bank conflict</b> on 79% of
      shared-memory loads. Every row stride was a power of two, so the rows{" "}
      <code>ldmatrix</code> reads together landed on the same banks. Padding
      each row by 8 fp16 (16 bytes) spreads them out:
    </p>

    <BankConflictAnimation />

    <p>
      The gain is largest at long sequences with small heads, where the Q·Kᵀ
      loop dominates. (At the d=512 reference workload it costs about 9%, but
      I kept it for the wins everywhere else.)
    </p>
    <Table
      head={["Config", "Before", "After", "Speedup"]}
      align={["left", "right", "right", "right"]}
      rows={[
        { cells: ["B=4, S=2048, d=64", "2.80 ms", "1.80 ms", "1.56×"] },
        { cells: ["B=4, S=4096, d=64", "8.91 ms", "6.20 ms", "1.44×"] },
        { cells: ["B=4, S=8192, d=64", "36.6 ms", "22.2 ms", "1.65×"], hl: true },
        { cells: ["B=1, S=8192, d=64", "8.88 ms", "5.65 ms", "1.57×"] },
      ]}
    />

    {/* ───────────── RESULT ───────────── */}
    <h2>Where it stands against cuDNN</h2>
    <p>
      The fairest comparison is a sweep: same fp16 inputs for both, many
      sequence lengths and head sizes, at least 50 iterations per cell. Here
      is my kernel's speed as a fraction of cuDNN's (1.0 would be a tie):
    </p>

    <ComparisonLineChart
      series={SWEEP.map((s) => ({ label: s.label, color: s.color, points: SWEEP_S.map((S, i) => [S, s.r[i]]) }))}
      title="Tensorax speed relative to cuDNN, fp16, B=4, H=8 (higher is better)"
      xLabel="sequence length S"
      yLabel="× cuDNN"
      yMax={1}
      logX
      formatY={(v) => `${v.toFixed(2)}×`}
      refLine={{ value: 1, label: "cuDNN" }}
    />
    <ul>
      <li>
        <b>Best case:</b> B=4, H=8, S=8192, d=64: <b>24.7 TFLOPS</b> against
        cuDNN's 31.3 TFLOPS, <b>0.79×</b>. Long sequences with small heads
        keep the Tensor Cores busy, and the gap mostly closes.
      </li>
      <li>
        <b>Worst cases:</b> short sequences, where cuDNN is up to about 6×
        faster, and large head sizes, where it stays 2–3× faster even at long
        sequences.
      </li>
      <li>
        <b>Not supported:</b> d=1024. Q alone would need 128 KB of shared
        memory per block, and this GPU allows 99 KB.
      </li>
    </ul>
    <p>
      At large head sizes, the likely limits are shared memory and repeated
      loads. At d=512, Q takes 64 KB of shared memory, so only one block fits
      on each SM, and every block re-reads all of K and V. Cutting that
      footprint, for example by streaming Q in chunks like K, is the next
      structural change.
    </p>

    {/* ───────────── LESSONS ───────────── */}
    <h2>What I learned</h2>
    <ol>
      <li>
        <b>Count the work before you optimize it.</b> Naive attention did
        770× more arithmetic than it needed. The first two big wins, online
        softmax and computing each score once, came from doing less work,
        not from doing the same work faster.
      </li>
      <li>
        <b>Look at what the compiler produced.</b> One <code>ptxas -v</code>{" "}
        run showed my "registers" were in local memory. Fixing that gave the
        biggest step in the journal.
      </li>
      <li>
        <b>Profiler predictions are local.</b> Nsight predicted a 31.8%
        speedup from fixing bank conflicts. The real result was anything from
        −9% to +65% depending on the shape.
      </li>
    </ol>

    <h2>What's next</h2>
    <ul>
      <li>
        <b>Attention:</b> stream Q through shared memory instead of keeping all
        of it resident, so more than one block fits per SM at large head sizes;
        persistent blocks; d=1024 support.
      </li>
      <li>
        <b>Matmul:</b> bring over what worked in attention, meaning{" "}
        <code>cp.async</code> double buffering, <code>ldmatrix</code> and
        padded shared memory, and see how much of the 6× gap to cuBLAS it
        closes.
      </li>
    </ul>

    <h2>Try it</h2>
    <Code
      language="bash"
      content={`pip install tensorax

# or from source, with the benchmarks
git clone https://github.com/NotShrirang/tensorax.git
cd tensorax
pip install -e .
python benchmarks/matmul_benchmark.py
python benchmarks/attn_sweep.py      # full (B, S, d) sweep vs PyTorch fp16`}
      expander={false}
      copy={true}
    />
    <p>
      The full journal, with every step's hypothesis and result, including
      the experiments that didn't work, is in{" "}
      <a href={`${REPO}/blob/main/docs/profiling/RESULTS.md`} target="_blank" rel="noreferrer">
        docs/profiling/RESULTS.md
      </a>
      . The kernels are in{" "}
      <a href={`${REPO}/tree/main/csrc/cuda/kernels`} target="_blank" rel="noreferrer">
        csrc/cuda/kernels
      </a>
      .
    </p>

    <h2>References</h2>
    <ul>
      <li>
        <a href={PART1}>Part 1: Writing CUDA Kernels from Scratch, A Beginner's Guide</a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/2205.14135" target="_blank" rel="noreferrer">
          FlashAttention (Dao et al., 2022)
        </a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/2307.08691" target="_blank" rel="noreferrer">
          FlashAttention-2 (Dao, 2023)
        </a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/2407.08608" target="_blank" rel="noreferrer">
          FlashAttention-3 (Shah et al., 2024)
        </a>
      </li>
      <li>
        <a href="https://docs.nvidia.com/cuda/parallel-thread-execution/index.html" target="_blank" rel="noreferrer">
          NVIDIA PTX ISA reference
        </a>{" "}
        (<code>mma.sync</code>, <code>ldmatrix</code>, <code>cp.async</code>)
      </li>
      <li>
        <a href="https://siboehm.com/articles/22/CUDA-MMM" target="_blank" rel="noreferrer">
          Simon Boehm, How to Optimize a CUDA Matmul Kernel
        </a>
      </li>
    </ul>
  </div>
);

const slug = "writing-cuda-kernels-from-scratch-part-2-tensor-cores-and-flash-attention";
const tags = [
  "CUDA",
  "GPU Programming",
  "Tensor Cores",
  "Flash Attention",
  "Matrix Multiplication",
  "PTX",
  "Performance Optimization",
  "Deep Learning",
];
const date = "2026-11-30";
const readTime = 22;

const TensoraxPart2Blog = new BaseBlog(title, content, slug, cover, tags, date, readTime);

export default TensoraxPart2Blog;
