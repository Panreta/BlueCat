import { useState } from 'react';

const kindOf = (m) => (m.mime_type.startsWith('image/') ? 'image' : m.mime_type.startsWith('video/') ? 'video' : 'file');
const fmtSize = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

export default function MediaGallery({ media, onRemove }) {
  const [lightbox, setLightbox] = useState(null);
  if (!media?.length) return null;

  const visual = media.filter((m) => kindOf(m) !== 'file');
  const files = media.filter((m) => kindOf(m) === 'file');

  return (
    <>
      {visual.length > 0 && (
        <div className="gallery">
          {visual.map((m) => (
            <figure key={m.id}>
              {kindOf(m) === 'image' ? (
                <img src={m.url} alt={m.original_name} loading="lazy" onClick={() => setLightbox(m)} />
              ) : (
                <video src={m.url} controls preload="metadata" />
              )}
              {onRemove && (
                <button type="button" className="remove" onClick={() => onRemove(m)} title="Remove">✕</button>
              )}
            </figure>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <ul className="files">
          {files.map((m) => (
            <li key={m.id}>
              <a href={m.url} target="_blank" rel="noreferrer" download={m.original_name}>
                📄 {m.original_name}
              </a>
              <small className="muted">{fmtSize(m.size)}</small>
              {onRemove && (
                <button type="button" className="icon-btn small" onClick={() => onRemove(m)} title="Remove">✕</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <img src={lightbox.url} alt={lightbox.original_name} />
        </div>
      )}
    </>
  );
}
