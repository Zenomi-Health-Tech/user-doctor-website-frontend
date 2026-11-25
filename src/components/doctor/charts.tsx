// Inline SVG charts, ports of the approved analytics helpers in the design generator (parts.py).
import { useId } from "react";

const P = "#704180";
const LIGHT: Record<string, string> = { "#704180": "#C9A3DA", "#8B2D6C": "#E7A6CF", "#17A2A2": "#9EE3E0" };

const fmt = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, "")}k` : `${Math.round(v * 10) / 10}`);

function Grid({ w, h, m, top, bot, left }: { w: number; h: number; m: number; top: number; bot: number; left: number }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((k) => {
        const y = h - bot - (k * (h - top - bot)) / 4;
        return (
          <g key={k}>
            <line x1={left} x2={w - 8} y1={y} y2={y} stroke="#EDE5F2" strokeDasharray={k ? "3 5" : "0"} />
            <text x={left - 8} y={y + 3.5} fontSize="9.5" fill="#A196AC" textAnchor="end">{fmt((m * k) / 4)}</text>
          </g>
        );
      })}
    </>
  );
}

/** Grouped bars, one set per round. Values out of mx; null draws nothing. */
export function GroupBars({ labels, sets, cols = ["#C9A3DA", P], w = 620, h = 200, mx = 100 }: { labels: string[]; sets: (number | null)[][]; cols?: string[]; w?: number; h?: number; mx?: number }) {
  const id = useId().replace(/:/g, "");
  const top = 22, bot = 26, left = 34;
  const slot = (w - left - 10) / labels.length;
  const bw = Math.min(slot * 0.3, 26);
  const hh = (v: number) => (v / mx) * (h - top - bot);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img">
      <defs>
        {cols.map((c, k) => (
          <linearGradient key={k} id={`${id}${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} /><stop offset="1" stopColor={LIGHT[c] || c} /></linearGradient>
        ))}
      </defs>
      <Grid w={w} h={h} m={mx} top={top} bot={bot} left={left} />
      {labels.map((l, i) => (
        <g key={l}>
          {sets.map((st, k) => {
            const v = st[i];
            if (v == null) return null;
            const x = left + i * slot + (slot - bw * sets.length - 4 * (sets.length - 1)) / 2 + k * (bw + 4);
            const y = h - bot - hh(v);
            const r = Math.min(6, bw / 2, hh(v));
            return (
              <g key={k}>
                <path d={`M${x},${y + hh(v)} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${y + hh(v)} Z`} fill={`url(#${id}${k})`} />
                <text x={x + bw / 2} y={y - 5} fontSize="9.5" fontWeight="700" fill={k === sets.length - 1 ? cols[cols.length - 1] : "#9A8FA5"} textAnchor="middle">{Math.round(v)}</text>
              </g>
            );
          })}
          <text x={left + i * slot + slot / 2} y={h - 7} fontSize="10" fill="#6B6076" textAnchor="middle">{l}</text>
        </g>
      ))}
    </svg>
  );
}

function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
    d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** Line with dots and values, for PHQ 9 across rounds. */
export function LineDots({ data, labels, w = 320, h = 140, c = "#8B2D6C", mx }: { data: number[]; labels: string[]; w?: number; h?: number; c?: string; mx?: number }) {
  const id = useId().replace(/:/g, "");
  if (data.length < 2) return null;
  const top = 18, bot = 24, left = 34, n = data.length;
  const m = mx || Math.max(...data) * 1.18 || 1;
  const px = (i: number) => left + 24 + (i * (w - left - 60)) / (n - 1);
  const py = (v: number) => h - bot - (v / m) * (h - top - bot);
  const pts = data.map((v, i) => [px(i), py(v)] as [number, number]);
  const path = smooth(pts);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".32" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
      <Grid w={w} h={h} m={m} top={top} bot={bot} left={left} />
      <path d={`${path} L${px(n - 1)},${h - bot} L${px(0)},${h - bot} Z`} fill={`url(#${id})`} />
      <path d={path} fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="5" fill="#fff" stroke={c} strokeWidth="2.6" />
          <text x={x} y={y - 11} fontSize="10" fontWeight="700" fill={c} textAnchor="middle">{fmt(data[i])}</text>
          <text x={x} y={h - 6} fontSize="9.5" fill="#A196AC" textAnchor="middle">{labels[i]}</text>
        </g>
      ))}
    </svg>
  );
}

/** Single bars with a soft track, for minutes per week. */
export function VBars({ data, labels, w = 420, h = 150, c = "#17A2A2" }: { data: number[]; labels: string[]; w?: number; h?: number; c?: string }) {
  const id = useId().replace(/:/g, "");
  const top = 20, bot = 24, left = 34, n = data.length || 1;
  const m = Math.max(20, Math.ceil((Math.max(...data, 0) * 1.18) / 20) * 20);
  const slot = (w - left - 10) / n, bw = Math.min(slot * 0.58, 34);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} /><stop offset="1" stopColor={LIGHT[c] || c} /></linearGradient></defs>
      <Grid w={w} h={h} m={m} top={top} bot={bot} left={left} />
      {data.map((v, i) => {
        const x = left + i * slot + (slot - bw) / 2, hv = (v / m) * (h - top - bot), y = h - bot - hv;
        return (
          <g key={i}>
            <rect x={x} y={top} width={bw} height={h - top - bot} rx="7" fill="#F7F2FA" />
            <rect x={x} y={y} width={bw} height={hv} rx="7" fill={`url(#${id})`} />
            <text x={x + bw / 2} y={y - 6} fontSize="9.5" fontWeight="700" fill="#6B6076" textAnchor="middle">{v}</text>
            <text x={x + bw / 2} y={h - 6} fontSize="9.5" fill="#A196AC" textAnchor="middle">{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** ZenomiLearn: eight week squares, done, part way, or not started. */
export function WeekDots({ done, current, pct, total = 8 }: { done: number; current: number | null; pct: number; total?: number }) {
  return (
    <div className="wdots">
      {Array.from({ length: total }, (_, i) => {
        const wk = i + 1;
        const isDone = wk <= done;
        const isPart = !isDone && current === wk && pct > 0;
        return (
          <div key={wk} className={`wd${isDone ? " d" : isPart ? " p" : ""}`}>
            <span style={isPart ? { background: `conic-gradient(#704180 0 ${pct}%,#EBDDF2 ${pct}% 100%)` } : undefined}>{isDone ? "✓" : isPart ? `${Math.round(pct)}%` : wk}</span>
            <em>W{wk}</em>
          </div>
        );
      })}
    </div>
  );
}
