import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useDatabases, versionLabel } from '../lib/databases.jsx';
import { readTable } from '../lib/sqlite.js';
import { downloadCsv } from '../lib/export.js';
import { sourceLinks } from '../lib/sources.js';
import Modal from '../components/Modal.jsx';
import ShareDialog from '../components/ShareDialog.jsx';
import { useToast } from '../components/Toast.jsx';
import NotFound from './NotFound.jsx';

const PAGE_SIZES = [10, 25, 50, 100];

const display = (value) => {
  if (value === null) return <span className="null">NULL</span>;
  if (value instanceof Uint8Array) return `[binary ${value.length} bytes]`;
  return String(value);
};

function SourceLinks({ text }) {
  const links = sourceLinks(text);
  if (!links.length) return null;
  return (
    <ul className="source-links" aria-label="Original sources">
      {links.map(({ label, url }) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>
        </li>
      ))}
    </ul>
  );
}

function compare(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

export default function TablePage() {
  const { versionId, tableName } = useParams();
  const { versions } = useDatabases();
  const version = versions.find((v) => v.id === versionId);
  const table = version?.tables.find((t) => t.name === tableName);

  if (!table) return <NotFound what="table" />;
  // The key resets view state (hidden columns, open dialogs) between tables.
  return <TableView key={`${version.id}/${table.name}`} version={version} table={table} />;
}

function TableView({ version, table }) {
  // Search, sort and paging live in the URL so shared links show the same view.
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('data');
  const [hidden, setHidden] = useState(() => new Set());
  const [selected, setSelected] = useState(null);
  const [sharing, setSharing] = useState(false);
  const toast = useToast();

  const allRows = useMemo(() => readTable(version.db, table.name), [version, table]);
  const columns = table.columns.map((c) => c.name);
  const shown = columns.map((name, index) => ({ name, index })).filter((c) => !hidden.has(c.name));

  const search = params.get('q') ?? '';
  const sortIndex = columns.indexOf(params.get('sort'));
  const descending = params.get('dir') === 'desc';
  const pageSize = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : 25;

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const matches = needle
      ? allRows.filter((r) => r.some((v) => v !== null && String(v).toLowerCase().includes(needle)))
      : allRows;
    if (sortIndex < 0) return matches;
    return [...matches].sort((a, b) => {
      const x = a[sortIndex];
      const y = b[sortIndex];
      // Empty values go last in both directions.
      if (x === null || y === null) return (x === null) - (y === null);
      return descending ? compare(y, x) : compare(x, y);
    });
  }, [allRows, search, sortIndex, descending]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, Math.floor(Number(params.get('page'))) || 1));
  const start = (page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  function update(changes) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );
  }

  // Click cycles: ascending, descending, original order.
  function sortBy(name) {
    if (params.get('sort') !== name) update({ sort: name, dir: null, page: null });
    else if (!descending) update({ dir: 'desc', page: null });
    else update({ sort: null, dir: null, page: null });
  }

  function toggleColumn(name) {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  const pick = (list) => list.map((row) => shown.map((c) => row[c.index]));

  function exportCsv(list, suffix) {
    const fileName = `${version.id}__${table.name}${suffix}.csv`;
    downloadCsv(fileName, shown.map((c) => c.name), pick(list));
    toast(`Exported ${list.length} rows to ${fileName}`);
  }

  const filtered = rows.length !== allRows.length;
  const sharePath = `/v/${encodeURIComponent(version.id)}/t/${encodeURIComponent(table.name)}${
    params.size ? `?${params}` : ''
  }`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{table.name}</h1>
          <p className="muted">
            {version.group} {versionLabel(version)} · {allRows.length.toLocaleString()} rows · {columns.length} columns
          </p>
        </div>
        <div className="row wrap">
          <button className="btn" onClick={() => setSharing(true)}>Share</button>
          {filtered && (
            <button className="btn" onClick={() => exportCsv(allRows, '')}>Export all rows</button>
          )}
          <button className="btn primary" disabled={!rows.length}
            onClick={() => exportCsv(rows, filtered ? '__filtered' : '')}>
            Export CSV ({rows.length} rows)
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {['data', 'schema'].map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t === 'data' ? 'Data' : 'Schema'}
          </button>
        ))}
      </div>

      {tab === 'schema' ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Column</th><th>Type</th><th>Primary key</th><th>Required</th></tr></thead>
            <tbody>
              {table.columns.map((c) => (
                <tr key={c.name}>
                  <td><strong>{c.name}</strong></td>
                  <td><code>{c.type}</code></td>
                  <td>{c.primaryKey ? 'Yes' : ''}</td>
                  <td>{c.required ? 'Yes' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <input type="search" className="search" placeholder="Search all columns…" aria-label="Search rows"
              value={search} onChange={(e) => update({ q: e.target.value, page: null })} />
            <details className="columns-menu">
              <summary className="btn">Columns ({shown.length}/{columns.length})</summary>
              <div className="menu">
                {columns.map((name) => (
                  <label key={name} className="check">
                    <input type="checkbox" checked={!hidden.has(name)}
                      // At least one column must stay visible.
                      disabled={!hidden.has(name) && shown.length === 1}
                      onChange={() => toggleColumn(name)} />
                    {name}
                  </label>
                ))}
              </div>
            </details>
            <span className="muted small">Click a row to see full values.</span>
          </div>

          <div className="table-wrap grid">
            <table>
              <thead>
                <tr>
                  <th className="num">#</th>
                  {shown.map((c) => {
                    const active = c.index === sortIndex;
                    return (
                      <th key={c.name} aria-sort={active ? (descending ? 'descending' : 'ascending') : 'none'}>
                        <button onClick={() => sortBy(c.name)}>
                          {c.name} <span aria-hidden="true">{active ? (descending ? '▼' : '▲') : '↕'}</span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row, i) => (
                  <tr key={start + i} className="clickable" onClick={() => setSelected(row)}>
                    <td className="num">
                      <button className="row-open" aria-label={`Open row ${start + i + 1}`}>{start + i + 1}</button>
                    </td>
                    {shown.map((c) => (
                      <td key={c.name} className={typeof row[c.index] === 'number' ? 'num' : ''}>
                        <div className="cell" title={row[c.index] === null ? '' : String(row[c.index])}>
                          {display(row[c.index])}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={shown.length + 1} className="empty">
                      {allRows.length ? 'No rows match your search.' : 'This table is empty.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span className="muted small">
              {rows.length ? `${start + 1}–${start + pageRows.length} of ${rows.length}` : '0 rows'}
              {filtered && ` (filtered from ${allRows.length})`}
            </span>
            <label className="small">
              Rows per page{' '}
              <select value={pageSize} onChange={(e) => update({ size: e.target.value, page: null })}>
                {PAGE_SIZES.map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <div className="row">
              <button className="btn small" disabled={page === 1} onClick={() => update({ page: page - 1 })}>
                ‹ Previous
              </button>
              <span className="small">Page {page} of {pageCount}</span>
              <button className="btn small" disabled={page === pageCount} onClick={() => update({ page: page + 1 })}>
                Next ›
              </button>
            </div>
          </div>
        </>
      )}

      {selected && (
        <Modal title="Row details" side onClose={() => setSelected(null)}>
          <dl className="detail">
            {columns.map((name, i) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  {display(selected[i])}
                  {name.toLowerCase() === 'source' && <SourceLinks text={selected[i]} />}
                </dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
      {sharing && (
        <ShareDialog title={table.name} path={sharePath} localOnly={version.local}
          data={{ columns: shown.map((c) => c.name), rows: pick(rows) }}
          onClose={() => setSharing(false)} />
      )}
    </>
  );
}
