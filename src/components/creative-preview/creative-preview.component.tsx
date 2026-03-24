import { Tooltip, Typography } from 'shyftlabs-dsl';
import { CreativeSizeType, Variable } from 'types';
import { useMemo } from 'react';
import Image from 'next/image';
import { validateAndSanitizeUrl } from '@/common/helpers';
import NoDataPlaceholder from '../no-data-placeholder/no-data-placeholder.component';
import styles from './creative-preview.module.scss';
import { injectDisableStyles } from './creative-preview.helper';
import CreativePreviewMetadata from './metadata/creative-preview-metadata.component';

interface ICreativePreview {
  className?: string;
  hideTitle?: boolean;
  content?: string;
  variables?: any[];
  type?: 'url' | 'html' | 'video';
  creativeType?: CreativeSizeType;
  creativeSize?: string;
  subtitleUrl?: string | null;
  originalVariables?: Array<Variable>;
}

const CreativePreview: React.FC<ICreativePreview> = props => {
  const {
    type = 'url',
    className = '',
    hideTitle = false,
    subtitleUrl,
    originalVariables = [],
    variables = [],
    content = '',
    creativeType,
    creativeSize,
  } = props;

  const generatedContent = useMemo(() => {
    let htmlContent = '';
    if (originalVariables?.length > 0) {
      htmlContent = variables?.reduce((acc, curr) => {
        const placeholder = originalVariables?.find(item => item.id === curr.key)?.placeholder;
        return curr.value ? acc.replace(placeholder, curr.value) : acc;
      }, content || '');
    } else {
      htmlContent = variables?.reduce((acc, curr) => {
        const placeholder = curr.placeholder;
        return curr.value ? acc.replace(placeholder, curr.value) : acc;
      }, content || '');
    }
    return injectDisableStyles(htmlContent);
  }, [content, variables, originalVariables]);

  // Validate content URL to prevent open redirect
  const validatedContent = useMemo(() => {
    if (type === 'url' && content) {
      try {
        return validateAndSanitizeUrl(content, true); // Allow internal URLs for content
      } catch (error) {
        console.error('Invalid content URL:', error);
        return '';
      }
    }
    return content;
  }, [content, type]);

  return (
    <>
      <div className={`${styles.container} ${className}`}>
        {!hideTitle && (
          <Typography fontWeight="Semibold" textAlign="center">
            Ad Preview
          </Typography>
        )}
        {!validatedContent ? (
          <div className={styles.no_data_wrapper}>
            <NoDataPlaceholder
              className={styles.no_data_container}
              title="Upload Creatives to preview Ad"
              description="You will see the Ad Preview here"
            />
          </div>
        ) : type === 'url' ? (
          <div className={styles.content_wrapper}>
            <Image
              src={validatedContent}
              width={0}
              height={0}
              alt="Creative Preview"
              sizes="(max-width: 768px) 100vw"
            />
          </div>
        ) : type === 'video' ? (
          <video key={validatedContent} width="100%" height="267" preload="auto" controls autoPlay loop>
            <source src={validatedContent} type="video/mp4" />
            {!!subtitleUrl && <track src={subtitleUrl} kind="subtitles" srcLang="en" label="English" />}
          </video>
        ) : (
          <Tooltip title="This is a read-only view. Interactions are disabled.">
            <iframe className={className || styles.inner_wrapper} srcDoc={generatedContent} />
          </Tooltip>
        )}
      </div>
      <CreativePreviewMetadata
        content={validatedContent}
        creativeSize={creativeSize}
        showMetadata={creativeType === CreativeSizeType.Display && type === 'url'}
      />
    </>
  );
};

export default CreativePreview;
