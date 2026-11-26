import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';

let sqlPromise;
const getSql = () => (sqlPromise ??= initSqlJs({ locateFile: () => wasmUrl }));

const quoteId = (name) => `"${String(name).replaceAll('"', '""')}"`;

function query(db, sql) {
  const statement = db.prepare(sql);
  const rows = [];
  while (statement.step()) rows.push(statement.get());
  const columns = statement.getColumnNames();
  statement.free();
  return { columns, rows };
}

/** Opens SQLite file bytes and returns the database plus a summary of its tables. */
export async function openDatabase(bytes) {
  const SQL = await getSql();
  const db = new SQL.Database(bytes);
  const names = query(
    db,
    "SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name COLLATE NOCASE",
  ).rows.map((r) => r[0]);

  const tables = names.map((name) => ({
    name,
    rowCount: query(db, `SELECT COUNT(*) FROM ${quoteId(name)}`).rows[0][0],
    // table_info columns: cid, name, type, notnull, dflt_value, pk
    columns: query(db, `PRAGMA table_info(${quoteId(name)})`).rows.map((r) => ({
      name: r[1],
      type: r[2] || 'ANY',
      required: r[3] === 1,
      primaryKey: r[5] > 0,
    })),
  }));

  return { db, tables };
}

export const readTable = (db, name) => query(db, `SELECT * FROM ${quoteId(name)}`).rows;
