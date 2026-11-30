// The night glass panel from the approved teen sign in, used by the signed out clinician pages.
import React from "react";
import "./doctor.css";

const CHECKS: [string, string][] = [["🌙", "124,92,252"], ["🥗", "45,159,131"], ["⛅", "139,92,246"], ["🧘", "255,107,107"], ["🌱", "255,107,157"]];

export function Sky() {
  return (
    <>
      <i className="zn-g g1" /><i className="zn-g g2" />
      <em className="zn-tw a">✦</em><em className="zn-tw b">✦</em><em className="zn-tw c">•</em><em className="zn-tw d">✦</em>
      <svg className="zn-hills" viewBox="0 0 360 120" preserveAspectRatio="none">
        <path d="M0 70 C60 40 110 55 170 62 C230 70 290 38 360 52 L360 120 L0 120Z" fill="rgba(255,255,255,.05)" />
        <path d="M0 92 C70 70 130 84 200 86 C260 88 310 70 360 78 L360 120 L0 120Z" fill="rgba(255,255,255,.07)" />
      </svg>
    </>
  );
}

export function Moon({ arc = true }: { arc?: boolean }) {
  return (
    <div className="zn-art">
      <div className="zn-moon"><i /><i className="r2" /><span className="zn-logo"><img src="/zenomiIcon.png" alt="Zenomi" /></span></div>
      {arc && CHECKS.map(([e, t], i) => <span key={i} className={`zn-o o${i}`}><span style={{ ["--tint" as string]: t } as React.CSSProperties}>{e}</span></span>)}
    </div>
  );
}

export default function Night({ left, children, reg }: { left: React.ReactNode; children: React.ReactNode; reg?: boolean }) {
  return (
    <div className="zn">
      <div className="zn-l"><Sky />{left}</div>
      <div className={`zn-r${reg ? " reg" : ""}`}><div>{children}</div></div>
    </div>
  );
}
