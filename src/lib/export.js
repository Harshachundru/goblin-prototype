import { strToU8, zipSync } from 'fflate';
import { readTable } from './sqlite.js';

function csvCell(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Uint8Array) return `[binary ${value.length} bytes]`;
  let text = String(value);
  // Stop spreadsheet apps from running text cells as formulas. Numbers are left alone.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const toCsv = (columns, rows) =>
  [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');

function tsvCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/[\t\r\n]+/g, ' ');
  const risky = typeof value === 'string' && /^[=+\-@]/.test(text) && Number.isNaN(Number(text));
  return risky ? `'${text}` : text;
}

/** Tab-separated text, which pastes straight into Excel, Sheets or email. */
export const toTsv = (columns, rows) =>
  [columns, ...rows].map((row) => row.map(tsvCell).join('\t')).join('\n');

export function download(fileName, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The leading byte-order mark makes Excel read the file as UTF-8.
export const downloadCsv = (fileName, columns, rows) =>
  download(fileName, `﻿${toCsv(columns, rows)}`, 'text/csv;charset=utf-8');

/** Downloads every table of a database version as CSV files inside one zip. */
export function downloadAllCsv(version) {
  const files = {};
  for (const table of version.tables) {
    const columns = table.columns.map((c) => c.name);
    const csv = toCsv(columns, readTable(version.db, table.name));
    files[`${table.name.replace(/[\\/:*?"<>|]/g, '_')}.csv`] = strToU8(`\uFEFF${csv}`);
  }
  download(`${version.id}__csv.zip`, zipSync(files), 'application/zip');
}
