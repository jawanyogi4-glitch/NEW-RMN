import { useEffect, useState, useMemo } from 'react';
import { carterColors, Typography, Button } from 'shyftlabs-dsl';
import { getAppBaseUrl } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { Column } from '@/components/data-grid/types';
import DataGrid from '@/components/data-grid/data-grid.component';
import { CopyIcon, Table2Icon } from '@/lib/icons';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import Hyperlink from '../hyperlink/hyperlink.component';
import chatStyles from './table-renderer.module.scss';
import { useTableExport } from './hooks/use-table-export.hook';

// Function to format table title from filename
const formatTableTitle = (src: string): string => {
  // Remove file extension and any suffix like -fur1
  const cleanSrc = src.replace(/\.json(-[a-zA-Z0-9]+)?\.json$/, '');

  // Replace underscores with spaces and capitalize each word
  const formattedTitle = cleanSrc
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

  return formattedTitle;
};

const MARKDOWN_LINK_REGEX = /\[(.*?)\]\(([^)]+)\)/g;

type TextPart = { type: 'text'; value: string } | { type: 'link'; text: string; url: string };

const parseMarkdownLinks = (value: string): TextPart[] => {
  const parts: TextPart[] = [];
  let lastIndex = 0;

  MARKDOWN_LINK_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;

  while ((match = MARKDOWN_LINK_REGEX.exec(value)) !== null) {
    const [fullMatch, linkText, linkUrl] = match;

    // Add plain text before the link
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        value: value.slice(lastIndex, match.index),
      });
    }

    // Add link
    parts.push({
      type: 'link',
      text: linkText,
      url: linkUrl,
    });

    lastIndex = match.index + fullMatch.length;
  }

  // Add remaining text after last link
  if (lastIndex < value.length) {
    parts.push({
      type: 'text',
      value: value.slice(lastIndex),
    });
  }

  return parts;
};

const renderCellWithLinks = (value: any, onClick: () => void): React.ReactElement => {
  if (typeof value !== 'string') {
    return value;
  }

  if (!MARKDOWN_LINK_REGEX.test(value)) {
    return <>{value}</>;
  }

  const parts = parseMarkdownLinks(value);

  return (
    <>
      {parts.map((part, index) =>
        part.type === 'text' ? (
          part.value
        ) : (
          <Hyperlink key={`link-${index}`} url={part.url} label={part.text} onClick={onClick} />
        ),
      )}
    </>
  );
};

// Table Component with DataGrid
export const TableRenderer: React.FC<{ src: string; styles: any }> = ({ src, styles }) => {
  const [tableData, setTableData] = useState<any[]>([]);
  const [columns, setColumns] = useState<Column[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { closeChatAgent } = useChatAgent();

  const exportColumns = useMemo(
    () => columns.map(col => ({ key: col.key, label: typeof col.label === 'string' ? col.label : col.key })),
    [columns],
  );

  const { handleCopyToSheet, copySuccess } = useTableExport(tableData, exportColumns);

  useEffect(() => {
    const fetchTableData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`${getAppBaseUrl()}${ROUTES.API.CHART_AGENT_RESOURCE}/${encodeURIComponent(src)}`);

        if (!response.ok) {
          throw new Error(`Failed to fetch table data: ${response.statusText}`);
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Invalid table data format');
        }

        // Generate columns from the first row
        const firstRow = data[0];
        const generatedColumns: Column[] = Object.keys(firstRow).map(key => ({
          key,
          label: key,
          sort: true,
          minWidth: 120,
          apply: row => renderCellWithLinks(row[key], closeChatAgent),
        }));

        setColumns(generatedColumns);
        setTableData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load table data');
      } finally {
        setIsLoading(false);
      }
    };

    if (src) {
      fetchTableData();
    }
  }, [src]);

  const handleDownloadCSV = () => {
    if (tableData.length === 0) return;

    const stripMarkdownLinks = (value: string): string => value.replace(/\[(.*?)\]\(([^)]+)\)/g, '$1');

    const escapeCSV = (value: any): string => {
      if (value === null || value === undefined) return '';
      const str = stripMarkdownLinks(String(value));

      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = columns.map(col => escapeCSV(col.label || col.key));
    const csvRows = [headers.join(',')];
    tableData.forEach(row => {
      const values = columns.map(col => escapeCSV(row[col.key]));
      csvRows.push(values.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${src.replace(/\.json$/, '')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div className={styles.tableContainer}>
        <div className={styles.tableError}>
          <Typography variant="body-regular" color={carterColors['text-500']}>
            Error loading table: {error}
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.tableContainer}>
        <div className={styles.tableContent}>
          <Typography variant="body-bold">{formatTableTitle(src)}</Typography>
          <DataGrid
            tableTitle=""
            columns={columns}
            data={tableData}
            idKey="Campaign ID"
            isLoading={isLoading}
            disableDefaultSort
            fallbackContent="No table data available"
            maxHeight={400}
            noBorder
            showPerPage={false}
            classes={{
              root: styles.dataGridRoot,
              theadRow: styles.dataGridHeader,
              tBodyRow: styles.dataGridRow,
              th: styles.dataGridHeaderCell,
              td: styles.dataGridCell,
            }}
          />
        </div>
      </div>
      {tableData.length > 0 && (
        <div className={chatStyles.container}>
          <div className={chatStyles.exportToSheetButton} aria-label="Export to sheet">
            <button type="button" onClick={handleDownloadCSV} className={chatStyles.exportToSheetButtonContent}>
              <Table2Icon size={24} color={carterColors['brand-700']} />
              <Typography variant="body-medium" color={carterColors['text-900']}>
                {copySuccess ? 'Copied!' : 'Export to sheet'}
              </Typography>
            </button>

            <Button
              type="button"
              onClick={handleCopyToSheet}
              icon={<CopyIcon color={carterColors['text-500']} />}
              variant="text-only"
            />
          </div>
        </div>
      )}
    </>
  );
};
