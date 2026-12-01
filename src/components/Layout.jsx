import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { groupVersions, useDatabases, versionLabel } from '../lib/databases.jsx';
import { useToast } from './Toast.jsx';

function TopNav({ onToggleSidebar, sidebarOpen }) {
  const { user, logout } = useAuth();
  const { versionId, tableName } = useParams();
  const { versions } = useDatabases();
  const version = versions.find((v) => v.id === versionId);
  const initials = user.name.split(' ').map((w) => w[0]).join('').slice(0, 2);

  return (
    <header className="topnav">
      <button
        className="btn ghost"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
        aria-expanded={sidebarOpen}
      >
        ☰
      </button>
      <Link to="/" className="brand">GOBLIN <span>DB Explorer</span></Link>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        {version && (
          <Link to={`/v/${encodeURIComponent(version.id)}`}>
            {version.group} {versionLabel(version)}
          </Link>
        )}
        {version && tableName && <span aria-current="page">{tableName}</span>}
      </nav>
      <div className="user">
        <span className="avatar" aria-hidden="true">{initials}</span>
        <span className="user-text">
          <strong>{user.name}</strong>
          <small>{user.role}</small>
        </span>
        <button className="btn" onClick={logout}>Log out</button>
      </div>
    </header>
  );
}

function Sidebar({ onNavigate }) {
  const { versions, loading, addFile } = useDatabases();
  const { versionId } = useParams();
  const [search, setSearch] = useState('');
  const [openIds, setOpenIds] = useState({});
  const fileInput = useRef(null);
  const toast = useToast();
  const navigate = useNavigate();
  const needle = search.trim().toLowerCase();

  async function onFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      const added = await addFile(file);
      toast(`Opened ${file.name}`);
      navigate(`/v/${encodeURIComponent(added.id)}`);
    } catch (error) {
      toast(`Could not open ${file.name}: ${error.message}`);
    }
  }

  function renderVersion(v) {
    const tables = v.tables.filter((t) => t.name.toLowerCase().includes(needle));
    if (needle && !tables.length) return null;
    // The newest or current version starts expanded; a search expands all matches.
    const open = needle ? true : (openIds[v.id] ?? (v.id === (versionId ?? versions[0].id)));
    const base = `/v/${encodeURIComponent(v.id)}`;
    return (
      <div key={v.id} className="side-group">
        <div className="side-version">
          <button
            className="btn ghost chevron"
            aria-expanded={open}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${v.group} ${versionLabel(v)}`}
            onClick={() => setOpenIds((s) => ({ ...s, [v.id]: !open }))}
          >
            {open ? '▾' : '▸'}
          </button>
          <NavLink to={base} end className="side-link" onClick={onNavigate} title={v.fileName}>
            <span>
              <strong>{versionLabel(v)}</strong>
              <small>{v.family}</small>
            </span>
          </NavLink>
        </div>
        {open && (
          <ul>
            {tables.map((t) => (
              <li key={t.name}>
                <NavLink
                  to={`${base}/t/${encodeURIComponent(t.name)}`}
                  className="side-link"
                  onClick={onNavigate}
                  title={t.name}
                >
                  <span className="truncate">{t.name}</span>
                  <span className="badge">{t.rowCount}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <aside className="sidebar">
      <input
        type="search"
        placeholder="Find a table…"
        aria-label="Find a table"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <NavLink to="/" end className="side-link" onClick={onNavigate}>⌂ Overview</NavLink>
      <h2 className="side-heading">Databases</h2>
      {loading && <p className="muted small">Loading…</p>}
      {groupVersions(versions).map((group) => {
        const items = group.versions.map(renderVersion).filter(Boolean);
        if (!items.length) return null;
        return (
          <section key={group.name} aria-label={group.name}>
            <h3 className="side-db">{group.name}</h3>
            {items}
          </section>
        );
      })}
      {needle && !versions.some((v) => v.tables.some((t) => t.name.toLowerCase().includes(needle))) && (
        <p className="muted small">No tables match “{search}”.</p>
      )}
      <button className="btn open-file" onClick={() => fileInput.current.click()}>+ Open database file</button>
      <input ref={fileInput} type="file" accept=".db,.sqlite,.sqlite3" hidden onChange={onFile} />
    </aside>
  );
}

export default function Layout() {
  const narrow = () => window.matchMedia('(max-width: 800px)').matches;
  const [sidebarOpen, setSidebarOpen] = useState(() => !narrow());
  const { loading, errors } = useDatabases();
  const { pathname } = useLocation();
  const main = useRef(null);

  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={sidebarOpen ? 'shell' : 'shell collapsed'}>
      <TopNav sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((o) => !o)} />
      <Sidebar onNavigate={() => narrow() && setSidebarOpen(false)} />
      <main ref={main}>
        {errors.map((e) => <p key={e} className="notice error">Could not load {e}</p>)}
        {loading ? <p className="muted">Loading databases…</p> : <Outlet />}
      </main>
    </div>
  );
}
