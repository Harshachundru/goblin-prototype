import { createContext, useContext, useEffect, useState } from 'react';
import { openDatabase } from './sqlite.js';

// Every .db / .sqlite file in /databases and its folders is picked up automatically.
const bundled = import.meta.glob('/databases/**/*.{db,sqlite,sqlite3}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** "landcover_lca_database_0.3.0.db" -> { id, family, version: "0.3.0" } */
function describeFile(fileName) {
  const id = fileName.replace(/\.(db|sqlite3?)$/i, '');
  const match = id.match(/^(.*?)[_\-\s]+v?(\d+(?:\.\d+)*)$/i);
  return {
    id,
    fileName,
    family: (match ? match[1] : id).replaceAll('_', ' '),
    version: match ? match[2] : null,
  };
}

// Databases A to Z with local files last, newest version first within each.
const compareVersions = (a, b) =>
  Boolean(a.local) - Boolean(b.local) ||
  a.group.localeCompare(b.group) ||
  a.family.localeCompare(b.family) ||
  (b.version ?? '').localeCompare(a.version ?? '', undefined, { numeric: true });

const LOCAL_GROUP = 'Opened from your computer';

/** The folder under /databases names the database; loose files use their family name. */
function groupOf(path) {
  const folders = path.split('/').slice(2, -1);
  return folders.join('/') || describeFile(path.split('/').pop()).family;
}

/** Splits an already sorted version list into [{ name, versions }]. */
export function groupVersions(versions) {
  const groups = new Map();
  for (const v of versions) {
    if (!groups.has(v.group)) groups.set(v.group, []);
    groups.get(v.group).push(v);
  }
  return [...groups].map(([name, list]) => ({ name, versions: list }));
}

// Ids appear in URLs, so two files with the same name in different folders need different ones.
function withUniqueIds(versions) {
  const count = new Map();
  for (const v of versions) count.set(v.id, (count.get(v.id) ?? 0) + 1);
  return versions.map((v) =>
    count.get(v.id) > 1 ? { ...v, id: `${v.group.replaceAll('/', '-')}-${v.id}` } : v,
  );
}

async function load(fileName, bytes, extra) {
  const { db, tables } = await openDatabase(bytes);
  return {
    ...describeFile(fileName),
    ...extra,
    db,
    tables,
    bytes,
    size: bytes.byteLength,
    rowCount: tables.reduce((sum, t) => sum + t.rowCount, 0),
  };
}

const DatabaseContext = createContext(null);

export function DatabaseProvider({ children }) {
  const [state, setState] = useState({ loading: true, versions: [], errors: [] });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = await Promise.allSettled(
        Object.entries(bundled).map(async ([path, url]) => {
          const fileName = path.split('/').pop();
          try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const bytes = new Uint8Array(await response.arrayBuffer());
            return await load(fileName, bytes, { group: groupOf(path) });
          } catch (error) {
            throw new Error(`${path.slice(1)}: ${error.message}`);
          }
        }),
      );
      if (cancelled) return;
      setState({
        loading: false,
        versions: withUniqueIds(
          results.filter((r) => r.status === 'fulfilled').map((r) => r.value),
        ).sort(compareVersions),
        errors: results.filter((r) => r.status === 'rejected').map((r) => r.reason.message),
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Opens a file chosen by the user. It stays in this browser tab only. */
  async function addFile(file) {
    const added = await load(file.name, new Uint8Array(await file.arrayBuffer()), {
      local: true,
      group: LOCAL_GROUP,
    });
    if (state.versions.some((v) => v.id === added.id)) {
      added.id = `${added.id}-local-${Date.now()}`;
    }
    setState((s) => ({ ...s, versions: [...s.versions, added].sort(compareVersions) }));
    return added;
  }

  return (
    <DatabaseContext.Provider value={{ ...state, addFile }}>{children}</DatabaseContext.Provider>
  );
}

export const useDatabases = () => useContext(DatabaseContext);

export const versionLabel = (v) => (v.version ? `v${v.version}` : v.id);
