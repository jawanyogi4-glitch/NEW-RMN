import { useState, useCallback } from 'react';
import { copyTableToClipboard } from '../helpers/chart-download.helper';

const MARKDOWN_LINK_REGEX = /\[(.*?)\]\(([^)]+)\)/g;

const stripMarkdownLinks = (value: any): any => {
  if (typeof value !== 'string') return value;
  return value.replace(MARKDOWN_LINK_REGEX, (_match, text) => text);
};

export const useTableExport = (data: any[], columns: { key: string; label?: string }[]) => {
  const [isCopying, setIsCopying] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopyToSheet = useCallback(async () => {
    if (data.length === 0) return;

    setIsCopying(true);
    const sanitizedData = data.map(row => {
      const cleanedRow: Record<string, any> = {};

      columns.forEach(col => {
        cleanedRow[col.key] = stripMarkdownLinks(row[col.key]);
      });

      return cleanedRow;
    });
    const success = await copyTableToClipboard(sanitizedData, columns);

    if (success) {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }

    setIsCopying(false);
  }, [data, columns]);

  return { handleCopyToSheet, isCopying, copySuccess };
};
