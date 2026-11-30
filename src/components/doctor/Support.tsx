// Help and support: Report an issue (a real ticket, POST /doctors/report-issue) and more help.
import { useState } from "react";
import { Send, Image, Trash2, ChevronRight, Mail } from "lucide-react";
import api from "@/utils/api";
import { useShell, Loading } from "./DoctorShell";
import { DeleteRequest } from "./EditProfile";
import { errMsg, SUPPORT_EMAIL } from "./lib";

export default function Support() {
  const { profile, toast } = useShell();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [img, setImg] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [del, setDel] = useState(false);
  if (!profile) return <Loading />;

  const send = async () => {
    setErr("");
    if (!title.trim() || !desc.trim()) return setErr("Please add a subject and what happened.");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("description", desc.trim());
      if (img) fd.append("image", img);
      await api.post("/doctors/report-issue", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast("Sent to the Zenomi team");
      setTitle(""); setDesc(""); setImg(null);
    } catch (e) {
      setErr(errMsg(e, "Could not send. Please try again."));
    } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="zd-h"><div><h1>Help and support</h1><p>Report an issue or find answers</p></div></div>
      <div className="zg zg21">
        <div className="zc">
          <h4>Report an issue</h4>
          <p className="zmut" style={{ margin: "-4px 0 12px" }}>Tell us what went wrong. We reply by email to {profile.email}.</p>
          <label className="zf"><small>Subject</small><input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="zf mt"><small>What happened</small><textarea value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
          <div className="zfile mt">
            <Image className="lc" />
            <div><b>{img ? img.name : "Screenshot (optional)"}</b><small>{img ? `${Math.round(img.size / 1024)} KB` : "One image"}</small></div>
            {img ? <button className="lnk" onClick={() => setImg(null)}>Remove</button> : <label>Add<input type="file" accept="image/*" onChange={(e) => setImg(e.target.files?.[0] || null)} /></label>}
          </div>
          {err && <div className="zerr">{err}</div>}
          <div className="zrow" style={{ marginTop: 14, justifyContent: "flex-end" }}><button className="zb p" disabled={busy} onClick={send}><Send />Send</button></div>
        </div>
        <div className="zc">
          <h4>More help</h4>
          <button className="zprow" onClick={() => setDel(true)}><span className="ic"><Trash2 /></span><b>Delete account request</b><ChevronRight className="ch" /></button>
          <a className="zprow" href={`mailto:${SUPPORT_EMAIL}`}><span className="ic"><Mail /></span><b>Write to {SUPPORT_EMAIL}</b><ChevronRight className="ch" /></a>
        </div>
      </div>
      {del && <DeleteRequest email={profile.email} onClose={() => setDel(false)} />}
    </div>
  );
}
