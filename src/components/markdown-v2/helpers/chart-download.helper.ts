export const formatChartTitle = (src: string): string => {
  const cleanSrc = src.replace(/\.json(-[a-zA-Z0-9]+)?\.json$/, '');

  const formattedTitle = cleanSrc
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

  return formattedTitle;
};

export const copyTableToClipboard = async (
  data: any[],
  columns: { key: string; label?: string }[],
): Promise<boolean> => {
  if (data.length === 0) return false;

  const headers = columns.map(col => col.label || col.key);
  const tsvRows = [headers.join('\t')];

  data.forEach(row => {
    const values = columns.map(col => {
      const value = row[col.key];
      if (value === null || value === undefined) return '';
      return String(value);
    });
    tsvRows.push(values.join('\t'));
  });

  const tsvContent = tsvRows.join('\n');

  try {
    await navigator.clipboard.writeText(tsvContent);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};
