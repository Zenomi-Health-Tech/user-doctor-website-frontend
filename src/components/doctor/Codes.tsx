// Referral codes: five free codes, Generate, copy and share each one, and who used it. Plans are hidden for now.
import { useEffect, useState } from "react";
import { Plus, Copy, Share2, Mail } from "lucide-react";
import api from "@/utils/api";
import { useShell, Loading, Modal, Pill } from "./DoctorShell";
import { FREE_CODES } from "./Home";
import { RefCode, errMsg, fmtDay, fmtShort, plural, shortName } from "./lib";

const message = (code: string) => `Join me on Zenomi Health. Download the app and use my code ${code} when you sign up.`;

function statusOf(c: RefCode): [string, string] {
  if (c.isUsed) return ["Used", "ok"];
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return ["Expired", "grey"];
  return ["Unused", "plum"];
}

export default function Codes() {
  const { profile, reloadProfile, toast } = useShell();
  const [codes, setCodes] = useState<RefCode[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<RefCode | null>(null);

  const load = () => api.get("/doctors/referral-code").then((r) => setCodes(r.data?.data || [])).catch(() => setCodes([]));
  useEffect(() => { load(); }, []);

  const made = profile?.freeReferralsGenerated ?? 0;
  const left = Math.max(0, FREE_CODES - made);
  const full = !!profile && left === 0;

  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); toast(done); } catch { toast("Copy did not work in this browser.", true); }
  };
  const share = async (code: string) => {
    if (navigator.share) {
      try { await navigator.share({ title: "Zenomi Health", text: message(code) }); } catch { /* closed */ }
    } else copy(message(code), "Message copied. Paste it in any chat or email.");
  };
  const generate = async () => {
    if (full) return;
    setBusy(true);
    try {
      const r = await api.post("/doctors/referral-code", {});
      const d = r.data?.data;
      await Promise.all([load(), reloadProfile()]);
      if (d?.code) setFresh({ id: d.id, referralCode: d.code, expiresAt: d.expiresAt, createdAt: d.createdAt, isUsed: false, user: {} });
    } catch (e) {
      toast(errMsg(e, "Could not make a code. Please try again."), true);
    } finally { setBusy(false); }
  };

  const genBtn = (
    <button className="zb p" disabled={busy || full} onClick={generate} title={full ? "All 5 free codes are made" : undefined}><Plus />Generate a code</button>
  );

  return (
    <div>
      <div className="zd-h">
        <div><h1>Referral codes</h1><p>Each teen joins with one code</p></div>
        <div className="r hide-m">{genBtn}</div>
      </div>
      <div className="zrh">
        <small>Free codes</small>
        <b className="t">{profile ? `${Math.min(made, FREE_CODES)} of ${FREE_CODES} made` : ""}</b>
        <div className="bar"><i style={{ width: `${Math.min(100, (made / FREE_CODES) * 100)}%` }} /></div>
        <p>{full ? "All 5 free codes are made." : profile ? `Each teen signs up with one code. ${plural(left, "free code")} left.` : ""}</p>
        <div className="hide-d"><button className="zb w" disabled={busy || full} onClick={generate}><Plus />Generate a code</button></div>
      </div>

      <div className="zc mt">
        <h4>Your codes<small>{codes ? plural(codes.length, "code") : ""}</small></h4>
        {!codes ? <Loading /> : codes.length === 0 ? <div className="zempty">No codes yet. Generate one and send it to a teen.</div> : (
          <>
            <div className="ztable ztw">
              <table className="zt">
                <thead><tr><th>Code</th><th>Made</th><th>Expires</th><th>Status</th><th>Used by</th><th /></tr></thead>
                <tbody>
                  {codes.map((c) => {
                    const [st, k] = statusOf(c);
                    return (
                      <tr key={c.id}>
                        <td className="zcode">{c.referralCode}</td>
                        <td>{fmtShort(c.createdAt)}</td>
                        <td>{fmtShort(c.expiresAt)}</td>
                        <td><Pill k={k}>{st}</Pill></td>
                        <td>{c.isUsed ? `${shortName(c.user?.name)}${c.user?.claimedAt ? ` · ${fmtShort(c.user.claimedAt)}` : ""}` : ""}</td>
                        <td className="r">{st === "Unused" && <span className="act">
                          <button className="zb g sm" onClick={() => copy(c.referralCode, `${c.referralCode} copied`)}><Copy />Copy</button>
                          <button className="zb o sm" onClick={() => share(c.referralCode)}><Share2 />Share</button>
                        </span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="zlist">
              {codes.map((c) => {
                const [st, k] = statusOf(c);
                const sub = c.isUsed ? `Used by ${shortName(c.user?.name)}${c.user?.claimedAt ? ` · ${fmtShort(c.user.claimedAt)}` : ""}`
                  : st === "Expired" ? `Ran out ${fmtShort(c.expiresAt)}, nobody used it` : `Not used yet · expires ${fmtShort(c.expiresAt)}`;
                return (
                  <div key={c.id} className="zli">
                    <div><b className="zcode">{c.referralCode}</b><small>{sub}</small></div>
                    {st === "Unused" ? (
                      <>
                        <button className="zb g sm" aria-label="Copy" onClick={() => copy(c.referralCode, "Code copied. Paste it in any message.")}><Copy /></button>
                        <button className="zb g sm" aria-label="Share" onClick={() => share(c.referralCode)}><Share2 /></button>
                      </>
                    ) : <Pill k={k}>{st}</Pill>}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {fresh && (
        <Modal onClose={() => setFresh(null)}>
          <h3>Your new code</h3>
          <p className="s">One teen can use it. Send it any way you like.</p>
          <div className="zbig"><small>Referral code</small><b>{fresh.referralCode}</b>{fresh.expiresAt && <em>Expires {fmtDay(fresh.expiresAt)}</em>}</div>
          <div className="zf mt"><small>Message to send</small><div style={{ fontSize: 13, marginTop: 2 }}>{message(fresh.referralCode)}</div></div>
          <div className="ft">
            <a className="zb o" href={`mailto:?subject=${encodeURIComponent("Join me on Zenomi Health")}&body=${encodeURIComponent(message(fresh.referralCode))}`}><Mail />Email it</a>
            <button className="zb o" onClick={() => copy(message(fresh.referralCode), "Message copied")}><Copy />Copy message</button>
            <button className="zb p" onClick={() => copy(fresh.referralCode, `${fresh.referralCode} copied`)}><Copy />Copy code</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
