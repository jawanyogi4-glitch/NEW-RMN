import { unified } from 'unified';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import React from 'react';
import { ImageGrid } from './image-grid.component';
import CodeComponent from './code.component';
import styles from './markdown.module.scss';
import PreComponent from './pre.component';

const H1 = (props: any) => <h1 className={styles['markdown-h1']} {...props} />;
const H2 = (props: any) => <h2 className={styles['markdown-h2']} {...props} />;
const H3 = (props: any) => <h3 className={styles['markdown-h3']} {...props} />;
const H4 = (props: any) => <h4 className={styles['markdown-h4']} {...props} />;
const H5 = (props: any) => <h5 className={styles['markdown-h5']} {...props} />;
const P = (props: any) => <p className={styles['markdown-p']} {...props} />;
const UL = (props: any) => <ul className={styles['markdown-ul']} {...props} />;
const OL = (props: any) => <ol className={styles['markdown-ol']} {...props} />;
const LI = (props: any) => <li className={styles['markdown-li']} {...props} />;
const Blockquote = (props: any) => <blockquote className={styles['markdown-blockquote']} {...props} />;

const Thead = (props: any) => <thead {...props} />;
const Tbody = (props: any) => <tbody {...props} />;
const Tr = (props: any) => <tr {...props} />;
const Th = (props: any) => <th className={styles['markdown-th']} {...props} />;
const Td = (props: any) => <td className={styles['markdown-td']} {...props} />;
const A = (props: any) => <a className={styles['markdown-a']} target="_blank" rel="noopener noreferrer" {...props} />;

const TableWrapper = (props: any) => (
  <div className={styles['markdown-table-wrapper']}>
    <table className={styles['markdown-table']} {...props} />
  </div>
);

interface MarkdownComponentProps {
  children: string;
  context?: 'chat' | 'artifact';
  onAddImageToInput?: (imageUrl: string) => Promise<void>;
}

const ImgWithContext = (props: any, onAddImageToInput?: (imageUrl: string) => Promise<void>) => {
  let src = props.src;
  if (src && !src.startsWith('/api/s3fetch/resource/')) {
    if (src.startsWith('generated/')) {
      src = '/api/s3fetch/resource/' + src;
    }
  }
  return <ImageGrid images={[src]} maxImages={1} onAddImageToInput={onAddImageToInput} />;
};

export const MarkdownComponent = ({ children, context = 'chat', onAddImageToInput }: MarkdownComponentProps) => {

  const markdownComponents = {
    h1: H1,
    h2: H2,
    h3: H3,
    h4: H4,
    h5: H5,
    p: P,
    ul: UL,
    ol: OL,
    li: LI,
    pre: (props: any) => <PreComponent {...props} context={context} />,
    code: CodeComponent,
    blockquote: Blockquote,
    img: (props: any) => ImgWithContext(props, onAddImageToInput),
    a: A,
    table: TableWrapper,
    thead: Thead,
    tbody: Tbody,
    tr: Tr,
    th: Th,
    td: Td
  };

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
        .replace(/['']/g, "'")
    );
  }

  return (
    <div className={styles['markdown-root']}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeRaw,
          [
            rehypeSanitize,
            {
              allowedTags: ['div', 'span', 'strong', 'pre', 'p', 'br', 'em', 'code'],
              allowedAttributes: {
                div: ['class'],
                span: ['class'],
              },
            },
          ],
        ]}
        components={markdownComponents}
        skipHtml={false}
      >
        {cleanMarkdown(children)}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownComponent;
