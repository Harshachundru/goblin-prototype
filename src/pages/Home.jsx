import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useDatabases, versionLabel } from '../lib/databases.jsx';
import { download, downloadAllCsv } from '../lib/export.js';
import ShareDialog from '../components/ShareDialog.jsx';

export const formatSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function Home() {
  const { user } = useAuth();
  const { versions } = useDatabases();
  const [sharing, setSharing] = useState(null);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome, {user.name}</h1>
          <p className="muted">Choose a database version to view, share or export.</p>
        </div>
      </div>
      {!versions.length && (
        <p className="notice">
          No databases found. Add a <code>.db</code> file to the <code>databases</code> folder, or use
          “Open database file” in the sidebar.
        </p>
      )}
      <div className="cards">
        {versions.map((v) => (
          <article key={v.id} className="card">
            <h2>{versionLabel(v)}</h2>
            <p className="muted">{v.family}</p>
            <dl className="stats">
              <div><dt>Tables</dt><dd>{v.tables.length}</dd></div>
              <div><dt>Rows</dt><dd>{v.rowCount.toLocaleString()}</dd></div>
              <div><dt>Size</dt><dd>{formatSize(v.size)}</dd></div>
            </dl>
            <div className="row wrap">
              <Link className="btn primary" to={`/v/${encodeURIComponent(v.id)}`}>View</Link>
              <button className="btn" onClick={() => setSharing(v)}>Share</button>
              <button className="btn" onClick={() => downloadAllCsv(v)}>Export CSV (.zip)</button>
              <button className="btn" onClick={() => download(v.fileName, v.bytes, 'application/vnd.sqlite3')}>
                Download .db
              </button>
            </div>
          </article>
        ))}
      </div>
      {sharing && (
        <ShareDialog
          title={versionLabel(sharing)}
          path={`/v/${encodeURIComponent(sharing.id)}`}
          localOnly={sharing.local}
          onClose={() => setSharing(null)}
        />
      )}
    </>
  );
}
