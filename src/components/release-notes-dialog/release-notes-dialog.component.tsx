import { carterColors, Typography } from 'shyftlabs-dsl';
import { useEffect, useRef, useState } from 'react';
import { ReleaseNote } from '@/types/release-notes';
import { ChevronRightIcon, CloseIcon, RocketIcon } from '@/lib/icons';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import MarkdownComponent from '../markdown/markdown.component';
import styles from './release-notes-dialog.module.scss';

interface IReleaseNotesDialog {
  notes?: Array<ReleaseNote>;
  handleClose: () => void;
  markVersionAsRead: () => Promise<void>;
}

const ReleaseNotesDialog: React.FC<IReleaseNotesDialog> = props => {
  const { handleClose, notes = [], markVersionAsRead } = props;
  const [selectedVersion, setSelectedVersion] = useState<ReleaseNote>(notes[0]);
  const hasMarkedRef = useRef(false);

  useEffect(() => {
    if (notes.length) {
      setSelectedVersion(notes[0]);
    }
  }, [notes]);

  useEffect(() => {
    if (!hasMarkedRef.current) {
      markVersionAsRead();
      hasMarkedRef.current = true;
    }
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.header_info_container}>
          <div className={styles.icon_container}>
            <RocketIcon size={24} color={carterColors['brand-600']} />
          </div>
          <div>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              New Updated Feature
            </Typography>
            <Typography variant="body-regular" color={carterColors['text-600']}>
              We’ve made some updates—see what’s new and enhanced.
            </Typography>
          </div>
        </div>
        <CloseIcon size={20} onClick={handleClose} className={styles.closeIcon} />
      </div>
      <div className={styles.body_container}>
        <div className={styles.version_list}>
          {notes.map(item => (
            <button
              className={styles.version_btn}
              key={item.version}
              data-active={selectedVersion?.version === item.version}
              onClick={() => setSelectedVersion(item)}
            >
              <div className={styles.typography_container}>
                <Typography variant="caption-semibold" color={carterColors['text-900']}>
                  {item.version}
                </Typography>
                {item.date && (
                  <Typography variant="caption-regular">
                    ({DateTimeParser(item.date, DATE_FORMAT.DD_MM_YYYY).format(DATE_FORMAT.MMM_DD_YYYY)})
                  </Typography>
                )}
              </div>
              <div className={styles.expand_icon}>
                <ChevronRightIcon color={carterColors['brand-600']} />
              </div>
            </button>
          ))}
        </div>
        <div className={styles.version_info}>
          <MarkdownComponent url={selectedVersion?.url} />
        </div>
      </div>
    </div>
  );
};

export default ReleaseNotesDialog;
