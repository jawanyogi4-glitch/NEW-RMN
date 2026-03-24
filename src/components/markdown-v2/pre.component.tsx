import React, { useState } from 'react';
import { Copy, WrapText } from 'lucide-react';
import { getCodeContent, getLanguageFromClassName } from './code-utils';
import CodeComponent from './code.component';
import styles from './pre.module.scss';
const PreComponent: React.FC<{
  children?: React.ReactNode;
  context?: 'chat' | 'artifact';
  [key: string]: any;
}> = ({ children, context = 'chat', ...props }) => {
  const [isWrapped, setIsWrapped] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const getCodeInfo = () => {
    const childrenArray = React.Children.toArray(children);
    const foundChild = childrenArray.find(
      child =>
        React.isValidElement(child) &&
        (child.type === 'code' || child.type === CodeComponent)
    );
    const codeChild = foundChild as React.ReactElement<{ className?: string; children?: React.ReactNode }>;
    let language = '';
    let codeContent = '';
    if (codeChild?.props) {
      language = getLanguageFromClassName(codeChild.props.className);
      codeContent = getCodeContent(codeChild.props.children);
    } else {
      if (props.className) {
        language = getLanguageFromClassName(props.className);
      }
      codeContent = getCodeContent(children);
    }
    let displayName = 'Code';
    if (language) {
      displayName = language.charAt(0).toUpperCase() + language.slice(1);
    }
    return { language, displayName, codeContent };
  };

  const handleCopy = async () => {
    try {
      const { codeContent } = getCodeInfo();
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(codeContent);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } else {
          throw new Error('Copy command failed');
      }
    } catch (_err) {
      console.error('Failed to copy text: ', _err);
    }
  };

  const toggleWrap = () => {
    setIsWrapped(!isWrapped);
  };

  const { displayName } = getCodeInfo();
  const isArtifact = context === 'artifact';

  return (
    <div className={styles['markdown-codeblock-container']}>
      <div className={styles['markdown-codeblock-header']}>
        <span className={styles['markdown-language-label']}>{displayName}</span>
        <div className={styles['markdown-button-group']}>
          {!isArtifact && (
            <button className={styles['markdown-action-button']} onClick={handleCopy} title="Copy code">
              <Copy />
              {copySuccess ? 'Copied!' : 'Copy'}
            </button>
          )}
          <button className={styles['markdown-action-button']} onClick={toggleWrap} title="Toggle text wrapping">
            {isWrapped ? <WrapText color="#3C89E8" /> : <WrapText />}
            Wrap Text
          </button>
        </div>
      </div>
      <pre
        className={
          styles['markdown-pre-content'] + (isWrapped ? ' ' + styles['wrapped'] : '')
        }
        {...props}
      >
        {children}
      </pre>
    </div>
  );
};

export default PreComponent;
