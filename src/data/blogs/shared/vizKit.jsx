import React from "react";

/* ───────────────────────── theme ───────────────────────── */

export const tint = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

// Modern view is always the cream paper theme; Jupyter view follows the OS scheme.
export const VIZ_CSS = `
.ifs-viz {
  --viz-card: #f6f8fa;
  --viz-surface: #ffffff;
  --viz-border: #d0d7de;
  --viz-border-strong: #8c959f;
  --viz-grid: #e6eaef;
  --viz-text: #1f2328;
  --viz-muted: #57606a;
  --viz-faint: #6e7781;
  --viz-blue: #0969da;
  --viz-orange: #bc4c00;
  --viz-purple: #8250df;
  --viz-green: #1a7f37;
  --viz-red: #cf222e;
  --viz-on-accent: #ffffff;
  --viz-blue-soft: color-mix(in srgb, var(--viz-blue) 14%, transparent);
  --viz-green-soft: color-mix(in srgb, var(--viz-green) 14%, transparent);
}
body[data-mode="modern"] .ifs-viz {
  --viz-card: var(--paper-deep, #e8dfca);
  --viz-surface: var(--paper, #f1ebde);
  --viz-border: var(--rule, #cdc2a8);
  --viz-border-strong: var(--rule-strong, #8d8367);
  --viz-grid: var(--rule-soft, #ddd2b8);
  --viz-text: var(--ink, #1a1714);
  --viz-muted: var(--ink-soft, #3a342c);
  --viz-faint: var(--ink-mute, #635a4c);
  --viz-blue: #1f5c99;
  --viz-orange: var(--accent, #a44616);
  --viz-purple: #6f3fa8;
  --viz-green: #2e6b30;
  --viz-red: #b3261e;
  --viz-on-accent: var(--paper, #f1ebde);
}
@media (prefers-color-scheme: dark) {
  body:not([data-mode="modern"]) .ifs-viz {
    --viz-card: #262626;
    --viz-surface: #1e1e1e;
    --viz-border: #444c56;
    --viz-border-strong: #636e7b;
    --viz-grid: #343434;
    --viz-text: #e6edf3;
    --viz-muted: #adbac7;
    --viz-faint: #8b949e;
    --viz-blue: #58a6ff;
    --viz-orange: #f78166;
    --viz-purple: #d2a8ff;
    --viz-green: #3fb950;
    --viz-red: #f85149;
    --viz-on-accent: #0d1117;
  }
}
.ifs-viz svg text { font-family: var(--font-mono, ui-monospace, monospace); }
`;

/* ───────────────────────── shared styles ───────────────────────── */

export const chartCard = {
  background: "var(--viz-card)",
  border: "1px solid var(--viz-border)",
  borderRadius: 10,
  padding: "1.2em 1.4em",
  margin: "1.8em 0",
  overflowX: "auto",
};

export const captionStyle = {
  textAlign: "center",
  fontSize: "0.85em",
  color: "var(--viz-muted)",
  marginTop: "0.6em",
};

/* ───────────────────────── AnimatedDiagram ───────────────────────── */

export function AnimatedDiagram({ children, caption, height = 220 }) {
  return (
    <div style={chartCard}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height,
          overflow: "hidden",
        }}
      >
        {children}
      </div>
      {caption && <p style={captionStyle}>{caption}</p>}
    </div>
  );
}

/* ───────────────────────── ThroughputChart ───────────────────────── */

export function ThroughputChart({ data, title, xLabel, xKey, yMax, unit = "tok/s", format, width = 640, height = 280 }) {
  const pct = unit === "%";
  const tickLabel = (f) => {
    if (format) return format(yMax * f);
    const val = Math.round(yMax * f);
    return pct ? `${val}%` : val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : val;
  };
  const barLabel = (v) =>
    format ? format(v) : pct ? `${v}%` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : Math.round(v);
  const pad = { top: 30, right: 20, bottom: 45, left: 65 };
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  const xVals = data.map((d) => d[xKey]);
  const barW = Math.min(cw / xVals.length - 8, 50);

  return (
    <div style={chartCard}>
      <div style={{ fontSize: "0.9em", fontWeight: 600, color: "var(--viz-text)", marginBottom: "0.5em" }}>
        {title}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", maxWidth: width }} role="img" aria-label={title}>
        {/* Y gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = pad.top + ch * (1 - f);
          return (
            <g key={f}>
              <line x1={pad.left} y1={y} x2={pad.left + cw} y2={y} stroke="var(--viz-grid)" strokeWidth={1} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fill="var(--viz-faint)" fontSize={11} fontFamily="monospace">
                {tickLabel(f)}
              </text>
            </g>
          );
        })}
        <text x={pad.left - 8} y={pad.top - 10} textAnchor="end" fill="var(--viz-faint)" fontSize={10} fontFamily="monospace">
          {pct ? "% of time" : unit}
        </text>

        {/* Bars */}
        {data.map((d, i) => {
          const x = pad.left + (i + 0.5) * (cw / xVals.length) - barW / 2;
          const barH = (d.tokS / yMax) * ch;
          const y = pad.top + ch - barH;
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={barH} rx={3} fill={d.color || "var(--viz-blue)"} opacity={0.85} />
              <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill={d.color || "var(--viz-blue)"} fontSize={10} fontFamily="monospace" fontWeight={600}>
                {barLabel(d.tokS)}
              </text>
              <text x={x + barW / 2} y={pad.top + ch + 16} textAnchor="middle" fill="var(--viz-faint)" fontSize={10} fontFamily="monospace">
                {String(d[xKey]).split("\n").map((part, j) => (
                  <tspan key={j} x={x + barW / 2} dy={j === 0 ? 0 : 12}>{part}</tspan>
                ))}
              </text>
            </g>
          );
        })}

        {/* X label */}
        <text x={pad.left + cw / 2} y={height - 4} textAnchor="middle" fill="var(--viz-faint)" fontSize={11} fontFamily="monospace">
          {xLabel}
        </text>
      </svg>
    </div>
  );
}

/* ───────────────────────── ComparisonLineChart ───────────────────────── */

export function ComparisonLineChart({ series, title, xLabel, yLabel, yMax, logX, formatY, refLine, width = 640, height = 300 }) {
  const legendRows = Math.ceil(series.length / 3);
  const pad = { top: 35 + (legendRows - 1) * 18, right: 20, bottom: 50, left: 65 };
  height += (legendRows - 1) * 18;
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  // Collect all x values
  const allX = [...new Set(series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b);

  const xPos = (v) => {
    if (logX) {
      const minLog = Math.log2(allX[0]);
      const maxLog = Math.log2(allX[allX.length - 1]);
      return pad.left + ((Math.log2(v) - minLog) / (maxLog - minLog)) * cw;
    }
    return pad.left + ((v - allX[0]) / (allX[allX.length - 1] - allX[0])) * cw;
  };
  const yPos = (v) => pad.top + ch * (1 - v / yMax);

  return (
    <div style={chartCard}>
      <div style={{ fontSize: "0.9em", fontWeight: 600, color: "var(--viz-text)", marginBottom: "0.5em" }}>
        {title}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", maxWidth: width }} role="img" aria-label={title}>
        {/* Y grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = yPos(yMax * f);
          const val = yMax * f;
          return (
            <g key={f}>
              <line x1={pad.left} y1={y} x2={pad.left + cw} y2={y} stroke="var(--viz-grid)" strokeWidth={1} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fill="var(--viz-faint)" fontSize={10} fontFamily="monospace">
                {formatY ? formatY(val) : val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : Math.round(val)}
              </text>
            </g>
          );
        })}
        <text x={pad.left - 8} y={pad.top - 10} textAnchor="end" fill="var(--viz-faint)" fontSize={10} fontFamily="monospace">
          {yLabel}
        </text>
        {refLine && (
          <g>
            <line x1={pad.left} y1={yPos(refLine.value)} x2={pad.left + cw} y2={yPos(refLine.value)} stroke="var(--viz-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={pad.left + cw - 4} y={yPos(refLine.value) - 6} textAnchor="end" fill="var(--viz-muted)" fontSize={10} fontFamily="monospace">
              {refLine.label}
            </text>
          </g>
        )}

        {/* X labels */}
        {allX.map((v) => (
          <text key={v} x={xPos(v)} y={pad.top + ch + 16} textAnchor="middle" fill="var(--viz-faint)" fontSize={10} fontFamily="monospace">
            {v}
          </text>
        ))}
        <text x={pad.left + cw / 2} y={height - 4} textAnchor="middle" fill="var(--viz-faint)" fontSize={11} fontFamily="monospace">
          {xLabel}
        </text>

        {/* Lines */}
        {series.map((s) => {
          const pts = s.points.map((p) => `${xPos(p[0])},${yPos(p[1])}`).join(" ");
          return (
            <g key={s.label}>
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              {s.points.map((p, i) => (
                <circle key={i} cx={xPos(p[0])} cy={yPos(p[1])} r={3.5} fill={s.color} />
              ))}
            </g>
          );
        })}

        {/* Legend */}
        {series.map((s, i) => (
          <g key={s.label}>
            <rect x={pad.left + 10 + (i % 3) * 175} y={7 + Math.floor(i / 3) * 18} width={12} height={12} rx={2} fill={s.color} />
            <text x={pad.left + 26 + (i % 3) * 175} y={17 + Math.floor(i / 3) * 18} fill="var(--viz-text)" fontSize={11} fontFamily="monospace">
              {s.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ───────────────────────── LogBarChart ───────────────────────── */

// Horizontal bars on a log10 axis, for values spanning several orders of magnitude.
export function LogBarChart({ rows, title, caption, minExp, maxExp, tickLabel, valueLabel, width = 660 }) {
  const labelW = 170;
  const padR = 70;
  const top = 16;
  const rowH = 30;
  const barH = 16;
  const H = top + rows.length * rowH + 30;
  const cw = width - labelW - padR;
  const x = (v) => labelW + ((Math.log10(v) - minExp) / (maxExp - minExp)) * cw;
  const ticks = Array.from({ length: maxExp - minExp + 1 }, (_, i) => 10 ** (minExp + i));

  return (
    <div style={chartCard}>
      <div style={{ fontSize: "0.9em", fontWeight: 600, color: "var(--viz-text)", marginBottom: "0.5em" }}>{title}</div>
      <svg viewBox={`0 0 ${width} ${H}`} style={{ width: "100%", maxWidth: width }} role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={top - 6} x2={x(t)} y2={top + rows.length * rowH} stroke="var(--viz-grid)" />
            <text x={x(t)} y={H - 10} textAnchor="middle" fill="var(--viz-faint)" fontSize={10} fontFamily="monospace">
              {tickLabel(t)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = top + i * rowH;
          return (
            <g key={r.label}>
              {r.ref && <line x1={8} y1={y - 3} x2={width - 8} y2={y - 3} stroke="var(--viz-border)" strokeDasharray="4 3" />}
              <text
                x={labelW - 10}
                y={y + 13}
                textAnchor="end"
                fill={r.ref ? "var(--viz-muted)" : "var(--viz-text)"}
                fontSize={11.5}
                fontFamily="monospace"
                fontWeight={r.highlight ? 700 : 400}
                fontStyle={r.ref ? "italic" : "normal"}
              >
                {r.label}
              </text>
              <rect x={labelW} y={y + 1} width={Math.max(2, x(r.value) - labelW)} height={barH} rx={2} fill={r.color || "var(--viz-blue)"} opacity={r.ref ? 0.55 : 0.9} />
              <text x={Math.max(labelW + 2, x(r.value)) + 5} y={y + 13} fill={r.color || "var(--viz-blue)"} fontSize={10.5} fontFamily="monospace" fontWeight={600}>
                {valueLabel(r.value)}
              </text>
            </g>
          );
        })}
      </svg>
      {caption && <p style={captionStyle}>{caption}</p>}
    </div>
  );
}

export function StatCard({ value, label, detail, color }) {
  return (
    <div style={{ flex: "1 1 140px", minWidth: 140 }}>
      <div style={{ fontSize: "1.5em", fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: "0.85em", color: "var(--viz-text)", fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: "0.75em", color: "var(--viz-muted)" }}>{detail}</div>
    </div>
  );
}

export const th = { textAlign: "right", padding: "0.45em 0.5em", fontSize: "0.8em", whiteSpace: "nowrap" };
export const td = { textAlign: "right", padding: "0.45em 0.5em", fontSize: "0.8em" };
