import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDatabases, versionLabel } from '../lib/databases.jsx';
import { readTable } from '../lib/sqlite.js';
import { downloadAllCsv, downloadCsv } from '../lib/export.js';
import ShareDialog from '../components/ShareDialog.jsx';
import { useToast } from '../components/Toast.jsx';
import NotFound from './NotFound.jsx';

export default function VersionPage() {
  const { versionId } = useParams();
  const { versions } = useDatabases();
  const [search, setSearch] = useState('');
  const [sharing, setSharing] = useState(null);
  const toast = useToast();
  const version = versions.find((v) => v.id === versionId);

  if (!version) return <NotFound what="database version" />;

  const base = `/v/${encodeURIComponent(version.id)}`;
  const tables = version.tables.filter((t) => {
    const needle = search.trim().toLowerCase();
    // Match table names and column names, so users can find "where is SOCref?".
    return [t.name, ...t.columns.map((c) => c.name)].some((n) => n.toLowerCase().includes(needle));
  });

  function exportTable(table) {
    const columns = table.columns.map((c) => c.name);
    downloadCsv(`${version.id}__${table.name}.csv`, columns, readTable(version.db, table.name));
    toast(`Exported ${table.name}.csv`);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{version.group} {versionLabel(version)}</h1>
          <p className="muted">{version.fileName} · {version.tables.length} tables</p>
        </div>
        <div className="row wrap">
          <button className="btn" onClick={() => setSharing({ title: `${version.group} ${versionLabel(version)}`, path: base })}>
            Share version
          </button>
          <button className="btn primary" onClick={() => downloadAllCsv(version)}>Export all (.zip)</button>
        </div>
      </div>
      <input type="search" className="search" placeholder="Search tables or columns…"
        aria-label="Search tables or columns" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Table</th><th>Columns</th><th className="num">Rows</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {tables.map((t) => {
              const path = `${base}/t/${encodeURIComponent(t.name)}`;
              return (
                <tr key={t.name}>
                  <td><Link to={path}><strong>{t.name}</strong></Link></td>
                  <td className="muted">{t.columns.map((c) => c.name).join(', ')}</td>
                  <td className="num">{t.rowCount.toLocaleString()}</td>
                  <td>
                    <div className="row">
                      <Link className="btn small primary" to={path}>View</Link>
                      <button className="btn small" onClick={() => setSharing({ title: t.name, path })}>Share</button>
                      <button className="btn small" onClick={() => exportTable(t)}>CSV</button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!tables.length && <tr><td colSpan="4" className="empty">No tables match your search.</td></tr>}
          </tbody>
        </table>
      </div>
      {sharing && <ShareDialog {...sharing} localOnly={version.local} onClose={() => setSharing(null)} />}
    </>
  );
}
