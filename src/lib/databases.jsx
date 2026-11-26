import { createContext, useContext, useEffect, useState } from 'react';
import { openDatabase } from './sqlite.js';

// Every .db / .sqlite file in /databases is picked up automatically.
const bundled = import.meta.glob('/databases/*.{db,sqlite,sqlite3}', {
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

// Families A to Z, newest version first within each family.
const compareVersions = (a, b) =>
  a.family.localeCompare(b.family) ||
  (b.version ?? '').localeCompare(a.version ?? '', undefined, { numeric: true });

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
            return await load(fileName, new Uint8Array(await response.arrayBuffer()));
          } catch (error) {
            throw new Error(`${fileName}: ${error.message}`);
          }
        }),
      );
      if (cancelled) return;
      setState({
        loading: false,
        versions: results.filter((r) => r.status === 'fulfilled').map((r) => r.value).sort(compareVersions),
        errors: results.filter((r) => r.status === 'rejected').map((r) => r.reason.message),
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Opens a file chosen by the user. It stays in this browser tab only. */
  async function addFile(file) {
    const added = await load(file.name, new Uint8Array(await file.arrayBuffer()), { local: true });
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
