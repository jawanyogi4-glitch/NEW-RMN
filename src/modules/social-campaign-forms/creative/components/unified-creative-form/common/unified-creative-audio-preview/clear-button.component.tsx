import type { FC } from 'react';
import { Button, carterColors } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './unified-creative-audio-preview.module.scss';

export interface ClearButtonProps {
  onClear: () => void;
}

export const ClearButton: FC<ClearButtonProps> = ({ onClear }) => (
  <Button
    type="button"
    variant="tertiary"
    size="small"
    className={styles.clearBtn}
    icon={<CloseIcon size={18} color={carterColors['text-800']} />}
    onClick={onClear}
    aria-label="Remove file"
  />
);
