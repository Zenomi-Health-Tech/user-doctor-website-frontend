// A simple player sheet for a kit part or a saved item (audio, video, or a link out).
import { Ms } from "./parts";

export interface Playable { title: string; subtitle?: string; mediaUrl?: string | null; openUrl?: string | null }

const isVideo = (u?: string | null) => !!u && /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(u);

export default function MediaSheet({ item, onClose }: { item: Playable | null; onClose: () => void }) {
  if (!item) return null;
  return (
    <div className="tn tm-wrap" onClick={onClose}>
      <div className="tm-box" onClick={(e) => e.stopPropagation()}>
        <div className="tm-h">
          <div><b>{item.title}</b>{item.subtitle && <small>{item.subtitle}</small>}</div>
          <button className="pg-b" onClick={onClose} aria-label="Close"><Ms>close</Ms></button>
        </div>
        {item.mediaUrl ? (
          isVideo(item.mediaUrl)
            ? <video src={item.mediaUrl} controls autoPlay playsInline className="tm-v" />
            : <audio src={item.mediaUrl} controls autoPlay className="tm-a" />
        ) : item.openUrl ? (
          <a className="tm-link" href={item.openUrl} target="_blank" rel="noopener noreferrer"><Ms>open_in_new</Ms>Open it in a new tab</a>
        ) : (
          <p className="tm-none">This one plays in the app for now.</p>
        )}
      </div>
    </div>
  );
}
