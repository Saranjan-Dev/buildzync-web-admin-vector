/**
 * Neutralizes spreadsheet formula injection (GAP-ADM-02 / GAP-ADM-08) by prefixing
 * leading `=`, `+`, `-`, `@`, tab, or carriage return characters with `'`,
 * then applies RFC-4180 CSV quoting and triggers a browser file download.
 */
export function exportSanitizedCsv(
  filename: string,
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null | undefined>>,
): void {
  const escapeCell = (raw: string | number | boolean | null | undefined): string => {
    const str = raw === null || raw === undefined ? '' : String(raw);
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
