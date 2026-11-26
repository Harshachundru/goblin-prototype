import { useState } from 'react';
import Modal from './Modal.jsx';
import { toTsv } from '../lib/export.js';

export default function ShareDialog({ title, path, data, localOnly, onClose }) {
  // Shown inside the dialog, because a modal dialog covers page-level messages.
  const [status, setStatus] = useState('');
  const url = `${window.location.origin}${window.location.pathname}#${path}`;
  const subject = `Database data: ${title}`;
  const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(done);
    } catch {
      setStatus('Copy failed. Select the text and copy it manually, or use Export CSV.');
    }
  }

  return (
    <Modal title={`Share ${title}`} onClose={onClose}>
      {localOnly ? (
        <p className="notice">
          This database was opened from your computer, so a link will not work for anyone else.
          Export a CSV, or add the file to the <code>databases</code> folder.
        </p>
      ) : (
        <>
          <label className="field">
            Link to this view
            <div className="row">
              <input readOnly value={url} onFocus={(e) => e.target.select()} />
              <button className="btn primary" onClick={() => copy(url, 'Link copied')}>Copy</button>
            </div>
          </label>
          <p className="muted small">
            Recipients must sign in.
            {isLocalHost && ' This is a localhost address, so it only opens on this computer until the app is hosted.'}
          </p>
        </>
      )}
      <div className="row wrap">
        {!localOnly && (
          <a
            className="btn"
            href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(url)}`}
          >
            Email link
          </a>
        )}
        {!localOnly && navigator.share && (
          <button className="btn" onClick={() => navigator.share({ title: subject, url }).catch(() => {})}>
            More options…
          </button>
        )}
        {data && (
          <button
            className="btn"
            onClick={() => copy(toTsv(data.columns, data.rows), `${data.rows.length} rows copied`)}
          >
            Copy {data.rows.length} rows (paste into Excel)
          </button>
        )}
      </div>
      <p className="small" role="status">{status}</p>
    </Modal>
  );
}
