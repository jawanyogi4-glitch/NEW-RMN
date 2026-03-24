import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import ReactCodeMirror from '@uiw/react-codemirror';
import { useState } from 'react';
import { Button } from 'shyftlabs-dsl';
import styles from '../styles/components/html-editor.module.scss';

interface IHTMLEditor {
  htmlCode?: string;
  cssCode?: string;
  handleChange: (changeFor: 'htmlCode' | 'cssCode', value: string) => void;
}

const HTMLEditor: React.FC<IHTMLEditor> = props => {
  const { htmlCode, cssCode, handleChange } = props;
  const [visibleCodeEditor, setVisibleCodeEditor] = useState<'html' | 'css'>('html');

  return (
    <div className={styles.container}>
      <div className={styles.buttons_container}>
        <Button
          data-active={visibleCodeEditor === 'html'}
          label="HTML"
          onClick={() => setVisibleCodeEditor('html')}
          variant="text-only"
        />
        <Button
          label="CSS"
          data-active={visibleCodeEditor === 'css'}
          onClick={() => setVisibleCodeEditor('css')}
          variant="text-only"
        />
      </div>
      {visibleCodeEditor === 'html' ? (
        <ReactCodeMirror
          value={htmlCode}
          minHeight="200px"
          maxWidth="100%"
          onChange={value => handleChange('htmlCode', value)}
          extensions={[html({ autoCloseTags: true, selfClosingTags: true })]}
        />
      ) : (
        <ReactCodeMirror
          value={cssCode}
          minHeight="200px"
          maxWidth="100%"
          extensions={[css()]}
          onChange={value => handleChange('cssCode', value)}
        />
      )}
    </div>
  );
};

export default HTMLEditor;
