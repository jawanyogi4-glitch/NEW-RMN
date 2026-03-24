import React from 'react';
import styled from 'styled-components';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';
import 'highlight.js/styles/vs2015.css';
import { getCodeContent, getLanguageFromClassName } from './code-utils';

export interface CodeComponentProps {
  children?: React.ReactNode;
  className?: string;
  inline?: boolean;
  node?: any;
  [key: string]: any;
}

const CodeComponent: React.FC<CodeComponentProps> = ({ children, className, ...props }) => {
  const getHighlightedCode = () => {
    const textContent = getCodeContent(children);
    const language = getLanguageFromClassName(className);
    try {
      let highlightedHTML: string;
      if (language && hljs.getLanguage(language)) {
        const result = hljs.highlight(textContent, { language });
        highlightedHTML = result.value;
      } else {
        const result = hljs.highlightAuto(textContent);
        highlightedHTML = result.value;
      }
      return DOMPurify.sanitize(highlightedHTML, {
        ALLOWED_TAGS: ['span'],
        ALLOWED_ATTR: ['class'],
        KEEP_CONTENT: true,
        RETURN_DOM_FRAGMENT: false,
        RETURN_DOM: false,
      });
    } catch (_error) {
      console.error('Highlight.js error:', _error);
      return DOMPurify.sanitize(textContent, { ALLOWED_TAGS: [] });
    }
  };

  return <StyledCode className={className} {...props} dangerouslySetInnerHTML={{ __html: getHighlightedCode() }} />;
};

const StyledCode = styled.code`
  color: #fff;
  padding: 2px 4px;
  background: #343434;
  font-family: 'Roboto Mono', monospace;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 21px;
  border-radius: 4px;
  white-space: pre;
  overflow-x: auto;

  /* Override highlight.js global styles */
  &.hljs {
    background: inherit !important;
    padding: inherit !important;
    color: inherit !important;
    display: inherit !important;
    border-radius: inherit !important;
  }

  /* Ensure highlight.js spans inherit base styles */
  span {
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
  }
`;

export default CodeComponent;
