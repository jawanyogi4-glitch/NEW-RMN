import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import styled from '@emotion/styled';
import { unified } from 'unified';
import { useEffect, useState } from 'react';
import { CircularProgress } from '@/lib/material-ui';

const h1 = styled.h1`
  margin: 0px 0px 16px 0px;
  font-size: 18px;
`;

const h2 = styled.h2`
  margin: 0px 0px 12px 0px;
  font-size: 16px;
`;

const h3 = styled.h3`
  margin: 0px 0px 10px 0px;
  font-size: 14px;
`;

const p = styled.p`
  margin: 10px 0px;
  padding: 8px;
  font-size: 12px;
  line-height: 1.5;
`;

const ul = styled.ul`
  padding: 4px;
  font-size: 12px;
  list-style-type: disc;
  margin-left: 20px;
`;

const ol = styled.ol`
  padding: 4px;
  font-size: 12px;
  list-style-type: decimal;
  margin-left: 20px;
`;

const li = styled.li`
  margin-bottom: 8px;
`;

const code = styled.code`
  font-size: 12px;
  background-color: #f0f0f0;
  padding: 2px 4px;
  border-radius: 4px;
`;

const blockquote = styled.blockquote`
  margin-left: 20px;
  border-left: 2px solid #000;
  padding-left: 10px;
  margin-bottom: 12px;
`;

const StyledImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
`;

const TableWrapper = styled.div`
  overflow: auto;
  width: 100%;
  margin: 16px 0;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  background: #fff;
`;

const StyledTable = styled.table`
  border-collapse: collapse;
  width: 100%;
  min-width: 600px;
  font-size: 12px;
  background: #fff;
`;

const thead = styled.thead``;
const tbody = styled.tbody``;

const tr = styled.tr`
  &:nth-child(even) td {
    background: #fafbfc;
  }
`;

const th = styled.th`
  text-align: left;
  padding: 10px 16px;
  background: #f4f6f8;
  font-weight: 600;
  border-bottom: 2px solid #e0e0e0;
  white-space: nowrap;
`;

const td = styled.td`
  padding: 10px 16px;
  border-bottom: 1px solid #e0e0e0;
  vertical-align: middle;
  white-space: nowrap;
`;

export const MarkdownComponent = ({ url }: { url: string }) => {
  const [loading, setLoading] = useState(false);
  const [markdown, setMarkdown] = useState('');
  const markdownComponents = {
    h1,
    h2,
    h3,
    p,
    ul,
    ol,
    li,
    code,
    blockquote,
    img: ({ ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
      <a href={props.src} target="_blank" rel="noopener noreferrer">
        <StyledImg {...props} />
      </a>
    ),
    table: (props: React.HTMLAttributes<HTMLTableElement>) => (
      <TableWrapper>
        <StyledTable {...props} />
      </TableWrapper>
    ),
    thead,
    tbody,
    tr,
    th,
    td,
  };

  useEffect(() => {
    if (!url) {
      setLoading(false);
      setMarkdown('');
      return;
    }
    setLoading(true);
    fetch(url, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    })
      .then(res => res.text())
      .then(text => {
        setMarkdown(text);
      })
      .catch(() => {
        setMarkdown('');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [url]);

  function cleanMarkdown(raw: string) {
    return (
      String(
        unified()
          .use(remarkParse)
          .use(remarkGfm)
          .use(remarkStringify, {
            listItemIndent: 'tab',
            bullet: '*',
            fences: false,
          } as any)
          .processSync(raw),
      )
        // 2) Optional: normalize curly quotes → straight
        .replace(/['']/g, "'")
    );
  }

  return loading ? (
    <div
      style={{
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100%',
      }}
    >
      <CircularProgress style={{ color: 'carter(--brand-600)' }} />
    </div>
  ) : (
    <div>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        components={markdownComponents}
      >
        {cleanMarkdown(markdown)}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownComponent;
