import { Button, Callout, SectionCard, Typography, showSnackbar } from 'carter-dsl';
import { useMemo, useState } from 'react';
import { CopyIcon, FileJson } from '@/lib/icons';
import UsersService from '@/services/users/users.service';
import logger from '@/common/logger';
import styles from './user-api-key.module.scss';

const API_KEY_COPY_WARNING_TITLE = `API key has been successfully generated`;
const API_KEY_COPY_WARNING_DESCRIPTION = `Your new API key has been successfully generated! 
Please copy and securely store it, to authenticate and use the Carter Public APIs. Any previously generated keys will be disabled in 72 hours`;

const UserApiKeyComponent = () => {
  const usersService = useMemo(() => new UsersService(), []);
  const [generatedKey, setGeneratedKey] = useState<string | undefined>(undefined);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isInvalidating, setIsInvalidating] = useState(false);

  const copyAndSecure = async () => {
    try {
      if (generatedKey) {
        await navigator.clipboard.writeText(generatedKey);
        showSnackbar({ message: 'API key has been successfully copied', type: 'success' });
      }
    } catch (error) {
      logger.error('Failed to copy text to clipboard:', error);
    }
  };

  const handleRegenerate = async () => {
    try {
      setIsGenerating(true);
      setGeneratedKey(undefined);
      const response = await usersService.generateApiKey(undefined, { silent: true });
      if (response?.generateApiKey) {
        setGeneratedKey(response?.generateApiKey);
        showSnackbar({ message: 'Your API key has been generated successfully', type: 'success' });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInvalidate = async () => {
    try {
      setIsInvalidating(true);
      const response = await usersService.invalidateApiKey(undefined, { silent: true });
      setGeneratedKey(undefined);
      if (response?.inValidateApiKey) {
        showSnackbar({
          message: 'All API key(s) have been invalidated successfully and are no longer active',
          type: 'neutral',
        });
      }
    } finally {
      setIsInvalidating(false);
    }
  };

  return (
    <SectionCard icon={<FileJson size={24} />} label="Public API Key">
      <div className={styles.container}>
        <div className={styles.key_block}>
          <Typography variant="body-medium">Generate Public API Key</Typography>
          <Button variant="primary" onClick={handleRegenerate} size="small" loading={isGenerating}>
            Generate Key
          </Button>
        </div>
        <div
          className={`${styles.callout_collapse} ${generatedKey ? styles.callout_expanded : ''}`}
          aria-hidden={!generatedKey}
        >
          <div className={styles.callout_inner}>
            {!!generatedKey && (
              <Callout
                variant="success"
                title={API_KEY_COPY_WARNING_TITLE}
                description={API_KEY_COPY_WARNING_DESCRIPTION}
                action={<CopyIcon className={styles.copy_icon} size={16} onClick={copyAndSecure} />}
              />
            )}
          </div>
        </div>
        <div className={styles.key_block}>
          <Typography variant="body-medium">Disable Public API Keys</Typography>
          <Button variant="primary" color="negative" onClick={handleInvalidate} size="small" loading={isInvalidating}>
            Disable All Keys
          </Button>
        </div>
      </div>
    </SectionCard>
  );
};

export default UserApiKeyComponent;
