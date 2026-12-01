import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { groupVersions, useDatabases, versionLabel } from '../lib/databases.jsx';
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
          No databases found. Add a <code>.db</code> file under the <code>databases</code> folder, or use
          “Open database file” in the sidebar.
        </p>
      )}
      {groupVersions(versions).map((group) => (
        <section key={group.name} className="db-group" aria-label={group.name}>
          <div className="db-group-head">
            <h2>{group.name}</h2>
            <span className="muted small">
              {group.versions.length} {group.versions.length === 1 ? 'version' : 'versions'}
            </span>
          </div>
          <div className="cards">
            {group.versions.map((v) => (
              <article key={v.id} className="card">
                <h3>{versionLabel(v)}</h3>
                <p className="muted small">{v.fileName}</p>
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
        </section>
      ))}
      {sharing && (
        <ShareDialog
          title={`${sharing.group} ${versionLabel(sharing)}`}
          path={`/v/${encodeURIComponent(sharing.id)}`}
          localOnly={sharing.local}
          onClose={() => setSharing(null)}
        />
      )}
    </>
  );
}
