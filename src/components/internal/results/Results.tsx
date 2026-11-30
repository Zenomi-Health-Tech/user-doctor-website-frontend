import { useEffect, useState } from 'react';
import api from '@/utils/api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ChevronLeft, Lightbulb } from 'lucide-react';
import Lottie from 'lottie-react';
import LottieLoader from '@/components/shared/LottieLoader';
import { planApi } from '@/components/teen/plan';
import '@/components/teen/teen.css';

interface Analytics {
  id: string; cycle: string; updatedAt: string; testsCompleted: number;
  rawScores: Record<string, number>; normalizedScores: Record<string, number>;
  bandLabels: Record<string, string>; bandColors: Record<string, string>;
  reportView: string; reportDownload: string;
}

export default function Results() {
  const [analytics, setAnalytics] = useState<Analytics[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [animated, setAnimated] = useState(false);
  const [courses, setCourses] = useState<{id: string; title: string; category: string; courseLink: string}[]>([]);
  const [allTestsDone, setAllTestsDone] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const [week, setWeek] = useState<{ streak: number; resets: number } | null>(null);
  const navigate = useNavigate();
  useAuth();

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/users/analytics');
        setAnalytics(res.data.data || []);
      } catch { }
      try {
        const res = await api.get('/users/get-all-courses');
        if (res.data?.success) setCourses(res.data.data || []);
      } catch { }
      // Check if all tests are completed. Same host/DB as the write
      // (update-test-score) - the scoring service's /api/testnames is a
      // separate service and can lag behind a just-completed write.
      try {
        const r = await api.get('/users/test-status');
        if (Array.isArray(r.data) && r.data.length > 0 && r.data.every((t: any) => t.testStatus === 'COMPLETED')) setAllTestsDone(true);
      } catch { }
      setLoading(false);
      setTimeout(() => setAnimated(true), 100);
      // This week, from the teen plan (streak from home, resets from stats)
      Promise.all([planApi.stats(), planApi.home()])
        .then(([st, h]) => setWeek({ streak: h?.streak?.days ?? 0, resets: st?.thisWeek?.resets ?? 0 }))
        .catch(() => {});
    })();
  }, []);

  if (loading) return <LottieLoader text="Loading your reports..." />;

  const selected = analytics[selectedIdx];
  const scores = selected?.normalizedScores || selected?.rawScores || {};
  const bandLabels = selected?.bandLabels || {};
  const bandColors = selected?.bandColors || {};

  // ── Empty State ──
  if (analytics.length === 0) {
    // All tests are done but no cycle came back — the report exists but is
    // still awaiting clinician/admin release, not "nothing completed yet".
    if (allTestsDone) {
      return (
        <div className="flex items-center justify-center min-h-[80vh] font-['Poppins']">
          <div className="text-center px-8 max-w-sm">
            <MeditationLottie />
            <h2 className="text-[22px] font-bold text-black mb-3">Report Under Review</h2>
            <p className="text-sm text-[#808080] leading-relaxed mb-6">
              Your clinician is reviewing your results. Your report will appear here as soon as it&apos;s shared with you.
            </p>
            <div className="bg-[#8B2D6C]/10 rounded-2xl p-4 flex items-start gap-3 text-left">
              <Lightbulb className="w-6 h-6 text-[#8B2D6C] flex-shrink-0 mt-0.5" />
              <p className="text-[13px] text-[#8B2D6C] font-medium">
                No action needed — check back soon or refresh this page.
              </p>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center min-h-[80vh] font-['Poppins']">
        <div className="text-center px-8 max-w-sm">
          <MeditationLottie />
          <h2 className="text-[22px] font-bold text-black mb-3">No Reports Yet</h2>
          <p className="text-sm text-[#808080] leading-relaxed mb-6">
            Complete your wellness assessments to see your personalized reports and insights here.
          </p>
          <div className="bg-[#8B2D6C]/10 rounded-2xl p-4 flex items-start gap-3 text-left">
            <Lightbulb className="w-6 h-6 text-[#8B2D6C] flex-shrink-0 mt-0.5" />
            <p className="text-[13px] text-[#8B2D6C] font-medium">
              Start a test from the home screen to begin tracking your wellness journey.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Rounds in order (Start, Midpoint, Finish). Only released cycles come back from /users/analytics,
  // so the report release gate still decides what the teen can see.
  const cycNo = (a: Analytics) => parseInt(String(a.cycle).replace(/\D/g, ''), 10) || 0;
  const ordered = [...analytics].sort((x, y) => cycNo(x) - cycNo(y) || new Date(x.updatedAt).getTime() - new Date(y.updatedAt).getTime());
  const ROUND = ['Start', 'Midpoint', 'Finish'];
  const tab = view ?? (ordered.length > 1 ? 3 : ordered.length - 1);
  const pick = (i: number) => { setView(i); if (i < 3) setSelectedIdx(analytics.indexOf(ordered[i])); setAnimated(false); setTimeout(() => setAnimated(true), 50); };
  // Overall wellness reads higher = better: severity scales (Sleep, Nutrition, PHQ-9, GAD-7) count as
  // 100 minus the score, Emotional as it is, so a better round never shows as a drop.
  const avgOf = (a?: Analytics) => {
    const v = Object.entries(a?.normalizedScores || a?.rawScores || {}).map(([k, x]) => {
      const n = Math.min(Math.max(Number(x) || 0, 0), 100);
      return SEVERITY_KEYS.some((sk) => findKey(k, [sk])) ? 100 - n : n;
    });
    return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : 0;
  };
  const roundSel = tab < 3 ? ordered[tab] : undefined;
  const selScores = roundSel ? (roundSel.normalizedScores || roundSel.rawScores || {}) : scores;
  const selBars = Object.entries(selScores).map(([key, value]) => ({ title: key, value: Number(value) || 0 }));
  const dateOf = (a?: Analytics) => a?.updatedAt ? new Date(a.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const shortOf = (a?: Analytics) => a?.updatedAt ? new Date(a.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
  const firstAvg = avgOf(ordered[0]);
  const reportOf = roundSel || ordered[ordered.length - 1];

  return (
    <div className="tn min-h-screen font-['Poppins'] bg-white">
      <div className="wnarrow px-4 sm:px-6 py-5">
        {/* Phone header, as in the app Stats tab */}
        <div className="flex items-center justify-between mb-5 lg:hidden">
          <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-[#8B2D6C]/20 flex items-center justify-center">
            <ChevronLeft className="w-5 h-5 text-[#8B2D6C]" />
          </button>
          <h1 className="text-xl font-bold text-black">Results</h1>
          <div className="w-10" />
        </div>

        {/* Start, Midpoint, Finish, All rounds */}
        <div className="rounds tabs4">
          {ROUND.map((r, i) => (
            <button key={r} className={`${tab === i ? 'on' : ''}${ordered[i] ? '' : ' off'}`} disabled={!ordered[i]} onClick={() => pick(i)}>{r}</button>
          ))}
          <button className={`${tab === 3 ? 'on' : ''}${ordered.length > 1 ? '' : ' off'}`} disabled={ordered.length < 2} onClick={() => pick(3)}>All rounds</button>
        </div>

        <div className="rp" data-r={tab}>
          <div className="cyc">
            <span className="ci2"><span className="ms">{tab === 3 ? 'insights' : 'assessment'}</span></span>
            <div style={{ flex: 1 }}>
              {tab === 3 ? (
                <>
                  <b>All {ordered.length} rounds</b>
                  <small>{ordered.map((a, i) => `${ROUND[i]} ${shortOf(a)}`).join(' · ')}</small>
                </>
              ) : (
                <>
                  <b>{ROUND[tab]}</b>
                  <small>{dateOf(roundSel)}</small>
                </>
              )}
            </div>
            <span className="cnt3">{tab === 3 ? `${ordered.length}/3` : `${roundSel?.testsCompleted ?? 0}/5`}</span>
          </div>

          <div className="ovr">
            <small>OVERALL WELLNESS</small>
            <b>{tab === 3 ? ordered.map((a) => `${avgOf(a)}%`).join(' → ') : `${avgOf(roundSel)}%`}</b>
            {tab === 0 || ordered.length < 2 ? <p>Normalized across all 5 scales</p> : (() => {
              const d = (tab === 3 ? avgOf(ordered[ordered.length - 1]) : avgOf(roundSel)) - firstAvg;
              return <span className="chg2">{d >= 0 ? '▲' : '▼'} {Math.abs(d)} since Start</span>;
            })()}
          </div>

          <div className="tn-rchart">
            {tab === 3
              ? <RoundsChart rounds={ordered.map((a) => a.normalizedScores || a.rawScores || {})} />
              : selBars.length > 0
                ? <AnimatedBarChart data={selBars} labels={roundSel?.bandLabels || bandLabels} colors={roundSel?.bandColors || bandColors} animated={animated} dark />
                : <div className="h-[220px] flex items-center justify-center rounded-2xl bg-white/10"><p className="text-sm text-white/70">Complete tests to see your scores here</p></div>}
          </div>
        </div>

        {/* Short Report, same call as before */}
        {reportOf?.reportView ? (
          <button
            onClick={async () => {
              try {
                const res = await api.get('/users/analytics');
                const fresh = (res.data.data || []).find((x: Analytics) => x.id === reportOf.id);
                window.open(fresh?.reportView || reportOf.reportView, '_blank');
              } catch {
                window.open(reportOf.reportView, '_blank');
              }
            }}
            className="pbtn w-full"
          >
            <span className="ms">description</span>Short Report
          </button>
        ) : (reportOf?.testsCompleted ?? 0) > 0 && (
          <div className="w-full mt-6 px-4 py-3.5 rounded-2xl flex items-center gap-3" style={{ background: 'rgba(255,152,0,0.1)', border: '1px solid rgba(255,152,0,0.3)' }}>
            <div className="w-4 h-4 flex-shrink-0 rounded-full border-2 border-orange-400 border-t-transparent animate-spin" />
            <p className="text-sm font-medium" style={{ color: '#e65100' }}>Your report is being generated. Pull down to refresh.</p>
          </div>
        )}

        {/* This week, from the teen plan */}
        {week && (
          <>
            <div className="sech" style={{ marginTop: 22 }}><b>This week</b></div>
            <div className="progc">
              <div className="wk">
                <div><span>🔥</span><b>{week.streak}</b><small>day streak</small></div>
                <div><span>🧩</span><b>{week.resets}</b><small>resets done</small></div>
              </div>
            </div>
          </>
        )}

        {/* Zenomi Learn Courses Card - only when all tests done */}
        {allTestsDone && (
          <div className="rounded-[20px] overflow-hidden mt-[30px]" style={{ background: 'linear-gradient(135deg, #704180, #8B2D6C)' }}>
            <div className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/[0.15] flex items-center justify-center text-xl">🎓</div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-bold text-[15px] sm:text-[17px] font-['Urbanist']">Zenomi Learn Courses</h3>
                  <p className="text-white/50 text-[11px] sm:text-xs">Curated for your wellness journey</p>
                </div>
                {courses.length > 0 && <div className="px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-bold">{courses.length}</div>}
              </div>
              {courses.length > 0 && (
                <div className="space-y-2 mb-4">
                  {courses.map((course) => (
                    <a key={course.id} href={course.courseLink} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-3 px-3.5 py-3 rounded-[14px] bg-white/10 hover:bg-white/[0.15] transition">
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate">{course.title}</p>
                        <p className="text-white/50 text-[11px]">{course.category}</p>
                      </div>
                      <svg className="w-3.5 h-3.5 text-white/40 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                    </a>
                  ))}
                </div>
              )}
              <a href="https://zenomilearn.zenomihealth.com" target="_blank" rel="noopener noreferrer"
                className="block w-full py-3.5 rounded-[14px] bg-white text-center text-[#704180] text-sm font-bold hover:bg-gray-50 transition">
                {courses.length > 0 ? 'View All Courses →' : 'View Courses →'}
              </a>
            </div>
          </div>
        )}

        <div className="h-24" />
      </div>
    </div>
  );
}

// ── All rounds: one group of bars per scale, Start, Midpoint, Finish side by side ──
const ROUND_TILE: Record<string, [string, string]> = { Sleep: ['🌙', '#7C5CFC'], Nutrition: ['🥗', '#2D9F83'], Emotional: ['🌱', '#FF6B9D'], 'PHQ-9': ['⛅', '#8B5CF6'], 'GAD-7': ['🧘', '#FF6B6B'] };
function RoundsChart({ rounds }: { rounds: Record<string, number>[] }) {
  const val = (r: Record<string, number>, k: string) => { const key = Object.keys(r).find((x) => findKey(x, [k])); return key ? Number(r[key]) || 0 : null; };
  const SF = ['S', 'M', 'F'].slice(0, rounds.length);
  const section = (keys: string[], severity: boolean) => {
    const cols = keys.map((k) => ({ k, vals: rounds.map((r) => val(r, k)) })).filter((c) => c.vals.some((v) => v !== null && v > 0));
    if (!cols.length) return null;
    return (
      <div className="chartc">
        <div className="chart2">
          <div className="yax">{['100%', '75%', '50%', '25%', '0%'].map((l) => <span key={l}>{l}</span>)}</div>
          <div className="plot">
            <div className="grid5">{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</div>
            <div className="rods">
              {cols.map((c) => {
                // Wellness Scores read taller = better (severity scales are flipped, as on the single round view);
                // Depression & Anxiety keeps raw severity, "Higher = more severe".
                const inv = !severity && SEVERITY_KEYS.includes(c.k);
                const shown = c.vals.map((v) => (v === null ? null : Math.round(inv ? 100 - v : v)));
                const first = shown.find((v) => v !== null) ?? 0;
                const last = [...shown].reverse().find((v) => v !== null) ?? 0;
                const d = last - first;
                const good = severity ? d <= 0 : d >= 0;
                return (
                  <div className="gcol" key={c.k}>
                    {d !== 0 && <span className={`chg ${good ? 'up' : 'dn'}`}>{d > 0 ? '▲' : '▼'} {Math.abs(d)} {d > 0 ? 'Higher' : 'Lower'}</span>}
                    <div className="gbars">
                      {c.vals.map((v, i) => {
                        if (v === null) return <div className="gb" key={i} />;
                        const color = severity ? severityColor(v) : SEVERITY_KEYS.includes(c.k) ? severityColor(v) : wellnessColor(v);
                        return (
                          <div className="gb" key={i}>
                            <span className="gv">{shown[i]}</span>
                            <i className={`grod r${Math.min(i, 2)}`} style={{ height: Math.max(((shown[i] || 0) / 100) * 120, 3), background: color }} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="xrow">
          {cols.map((c) => {
            const [e, t] = ROUND_TILE[c.k] || ['•', '#999999'];
            return (
              <div className="xn" key={c.k}>
                <span className="ctile" style={{ background: `${t}22`, boxShadow: `inset 0 0 0 1.5px ${t}55` }}>{e}</span>
                <span>{c.k === 'Emotional' ? <>Emotional<br />Wellness</> : c.k}</span>
                <small className="sfm">{SF.map((x) => <i key={x}>{x}</i>)}</small>
              </div>
            );
          })}
        </div>
      </div>
    );
  };
  const legend = (items: [string, string][]) => (
    <div className="leg">
      {items.map(([l, c]) => <span className="ld" key={l}><i style={{ background: c }} />{l}</span>)}
      <span className="ld rk">S Start · M Midpoint · F Finish</span>
    </div>
  );
  return (
    <>
      <div className="sech"><b>Wellness Scores</b><small>Green = good, red = needs attention</small></div>
      {legend([['Good', '#00C48C'], ['Fair', '#F5A623'], ['Moderate', '#FF8C00'], ['Needs attention', '#FF5C5C']])}
      {section(WELLNESS_KEYS, false)}
      <div className="sech"><b>Depression &amp; Anxiety Scores</b><small>Higher = more severe</small></div>
      {legend([['Minimal', '#00C48C'], ['Mild', '#F5A623'], ['Moderate', '#FF8C00'], ['Severe', '#FF5C5C']])}
      {section(ANXIETY_KEYS, true)}
    </>
  );
}

// ── Wellness Bar Chart — matches app WellnessBarChart exactly ──
const WELLNESS_KEYS = ['Sleep', 'Nutrition', 'Emotional'];
const ANXIETY_KEYS  = ['GAD-7', 'PHQ-9'];
// Sleep and Nutrition are stored as severity scores (higher = worse), same as
// GAD-7/PHQ-9 — only Emotional is a true higher-is-better score. See
// AI-Q-A-Report/app/services/test_config.py "higher_score_is_worse".
const SEVERITY_KEYS = ['Sleep', 'Nutrition', 'GAD-7', 'PHQ-9'];

function wellnessColor(v: number) {
  if (v >= 70) return '#00C48C';
  if (v >= 50) return '#F5A623';
  return '#FF5C5C';
}
function wellnessLabel(v: number) {
  if (v >= 70) return 'Thriving';
  if (v >= 50) return 'Fair';
  return 'Needs care';
}
function severityColor(v: number) {
  if (v <= 20) return '#00C48C';
  if (v <= 45) return '#F5A623';
  if (v <= 70) return '#FF8C00';
  return '#FF5C5C';
}
function severityLabel(v: number) {
  if (v <= 20) return 'Minimal';
  if (v <= 45) return 'Mild';
  if (v <= 70) return 'Moderate';
  return 'Severe';
}
// For the Wellness Scores section specifically — its own legend promises
// Good/Fair/Moderate/Needs attention, not the clinical Minimal/Mild/Moderate/
// Severe scale (that belongs to the Depression & Anxiety section below it).
function wellnessSeverityLabel(v: number) {
  if (v <= 20) return 'Good';
  if (v <= 45) return 'Fair';
  if (v <= 70) return 'Moderate';
  return 'Needs attention';
}
function findKey(raw: string, keys: string[]) {
  const n = raw.toLowerCase().replace(/-/g,'').replace(/_/g,'');
  return keys.find(k => k.toLowerCase().replace(/-/g,'').replace(/_/g,'') === n
    || raw.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(raw.toLowerCase()));
}

function BarSection({ title, note, legend, entries, labels, colors, animated, invertHeightForSeverity = false, dark = false }:
  { title: string; note: string; legend: {label:string; color:string}[];
    entries: {key:string; value:number}[]; labels: Record<string, string>; colors: Record<string, string>; animated: boolean; invertHeightForSeverity?: boolean; dark?: boolean }) {
  const BAR_H = 140;
  // The label sits above the bar within this same fixed-height budget —
  // reserve room for it so a near-100% bar doesn't visually overflow.
  const LABEL_H = 20;
  const MAX_BAR_H = BAR_H - LABEL_H;
  return (
    <div className="mb-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5">
        <span className={`text-sm font-bold ${dark ? 'text-white' : 'text-black'}`}>{title}</span>
        <span className={`text-[11px] ${dark ? 'text-white/85' : 'text-gray-400'}`}>{note}</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">
        {legend.map(l => (
          <div key={l.label} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: l.color }} />
            <span className={`text-[11px] ${dark ? 'text-white/85' : 'text-gray-500'}`}>{l.label}</span>
          </div>
        ))}
      </div>
      {/* Chart card — white with shadow like app */}
      <div className="rounded-2xl p-4" style={{ background: 'white', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
        <div className="flex" style={{ height: BAR_H + 24 }}>
          {/* Y-axis — confined to MAX_BAR_H (not the full BAR_H) and
              bottom-anchored, so "100%" lines up with where a truly
              full-height bar's top actually sits, not with the label row
              reserved above the bars. Previously "100%" sat at the very top
              of the box while even a perfect-score bar topped out LABEL_H
              below that, so nothing could ever visually reach 100%. */}
          <div className="flex flex-col justify-end pr-2" style={{ width: 36, height: BAR_H }}>
            <div className="flex flex-col justify-between text-[10px] text-gray-400 text-right" style={{ height: MAX_BAR_H }}>
              {['100%','75%','50%','25%','0%'].map(l => <span key={l}>{l}</span>)}
            </div>
          </div>
          {/* Bars */}
          <div className="flex-1 relative" style={{ height: BAR_H }}>
            {/* Grid lines — same MAX_BAR_H-tall, bottom-anchored area as the
                Y-axis labels above, so they line up with the bars. */}
            <div className="absolute left-0 right-0 bottom-0 flex flex-col justify-between pointer-events-none" style={{ height: MAX_BAR_H }}>
              {[0,1,2,3,4].map(i => <div key={i} className="border-b" style={{ borderColor:'rgba(0,0,0,0.07)' }} />)}
            </div>
            <div className="absolute inset-0 flex items-end justify-around px-1">
              {entries.map((e, i) => {
                const v = Math.min(Math.max(e.value, 0), 100);
                const inverted = SEVERITY_KEYS.includes(e.key);
                const color = colors[e.key] ?? (inverted ? severityColor(v) : wellnessColor(v));
                // In the Wellness Scores section, a severity metric's own
                // Good/Fair/Moderate/Needs-attention wording is used instead
                // of the server's raw clinical text (or GAD-7/PHQ-9's
                // Minimal/Mild/Moderate/Severe) — that section's legend
                // promises the former, not the latter.
                const useLocalWellnessLabel = invertHeightForSeverity && inverted;
                // Server labels are full clinical phrases ("Mild Emotional
                // Dysregulation") — too long for this narrow column. Just
                // the first word conveys severity and matches the old short
                // label vocabulary.
                const lbl = useLocalWellnessLabel
                  ? wellnessSeverityLabel(v)
                  : labels[e.key] ? labels[e.key].split(' ')[0] : (inverted ? severityLabel(v) : wellnessLabel(v));
                // Color always reflects the true severity direction (above) —
                // but in the Wellness Scores section, bar HEIGHT should read
                // "taller = better" consistently across every column, same as
                // color already does, so a good severity result (e.g. Sleep
                // "Minimal") doesn't look like a bad/empty bar next to a good
                // Emotional result. Depression & Anxiety keeps raw severity
                // height — it's explicitly labeled "Higher = more severe".
                const heightValue = useLocalWellnessLabel ? 100 - v : v;
                const barPx = Math.max((heightValue / 100) * MAX_BAR_H, 4);
                return (
                  <div key={e.key} className="flex flex-col items-center justify-end" style={{ width: 48 }}>
                    <span className="text-[9px] font-bold mb-1 leading-tight text-center" style={{ color }}>{lbl}</span>
                    <div className="rounded-t-lg transition-all ease-out"
                      style={{
                        width: 36, height: animated ? barPx : 2,
                        background: color,
                        boxShadow: `0 2px 4px ${color}44`,
                        transitionDuration: `${600 + i * 120}ms`,
                      }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {/* Metric name labels */}
        <div className="flex justify-around mt-2 pl-10">
          {entries.map(e => (
            <div key={e.key} className="text-center text-[10px] font-semibold text-gray-600 leading-tight" style={{ width: 48 }}>
              {(e.key === 'Emotional' ? 'Emotional\nWellness' : e.key).split('\n').map((w, wi) => <span key={wi}>{w}<br/></span>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AnimatedBarChart({ data, labels, colors, animated, dark = false }: { data: { title: string; value: number }[]; labels: Record<string, string>; colors: Record<string, string>; animated: boolean; dark?: boolean }) {
  const wellnessEntries = WELLNESS_KEYS
    .map(k => { const d = data.find(x => findKey(x.title, [k])); return { key: k, value: d?.value ?? 0 }; })
    .filter(e => e.value > 0);
  const anxietyEntries  = ANXIETY_KEYS
    .map(k => { const d = data.find(x => findKey(x.title, [k])); return { key: k, value: d?.value ?? 0 }; })
    .filter(e => e.value > 0);

  return (
    <div>
      {wellnessEntries.length > 0 && (
        <BarSection title="Wellness Scores" note="Green = good, red = needs attention"
          legend={[{label:'Good',color:'#00C48C'},{label:'Fair',color:'#F5A623'},{label:'Moderate',color:'#FF8C00'},{label:'Needs attention',color:'#FF5C5C'}]}
          entries={wellnessEntries} labels={labels} colors={colors} animated={animated} invertHeightForSeverity dark={dark} />
      )}
      {anxietyEntries.length > 0 && (
        <BarSection title="Depression & Anxiety Scores" note="Higher = more severe"
          legend={[{label:'Minimal',color:'#00C48C'},{label:'Mild',color:'#F5A623'},{label:'Moderate',color:'#FF8C00'},{label:'Severe',color:'#FF5C5C'}]}
          entries={anxietyEntries} labels={labels} colors={colors} animated={animated} dark={dark} />
      )}
    </div>
  );
}

// ── Meditation Lottie ──
function MeditationLottie() {
  const [animData, setAnimData] = useState<any>(null);
  useEffect(() => {
    fetch('/meditation.json').then(r => r.json()).then(setAnimData).catch(() => {});
  }, []);
  if (!animData) return <div className="h-[200px]" />;
  return <Lottie animationData={animData} loop style={{ height: 200 }} />;
}
