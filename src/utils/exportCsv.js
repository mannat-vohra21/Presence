/* ============================================================
   CSV EXPORT — turns an array of rows into a .csv file that
   opens in Excel / Google Sheets, then downloads it.
   ============================================================ */

/* Wrap a value in quotes if it has a comma, quote or new line. */
function cell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/* headers: ['Roll', 'Name'], rows: [['21CS101', 'Aman'], …] */
export function toCsv(headers, rows) {
  return [headers, ...rows].map((r) => r.map(cell).join(',')).join('\n');
}

/* Blob = file made in the browser; the hidden <a> click starts the download. */
export function downloadCsv(filename, headers, rows) {
  const blob = new Blob(['\uFEFF' + toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
