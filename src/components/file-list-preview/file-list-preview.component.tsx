import { useEffect, useRef, useState } from 'react';
import { CloseIcon, PlayIcon } from '@/lib/icons';
import styles from './file-list-preview.module.scss';

type FileItem = {
  assetUrl: string;
  type: 'image' | 'video' | 'other';
};

interface IFileListPreview {
  fileList: Array<FileItem>;
  onCancelClick?: (item: FileItem) => void;
  onItemClick?: (item: FileItem) => void;
}

/** Still frame for remote video URLs; `<img>` cannot decode video bytes. */
const VideoFileThumb = ({ url }: { url: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const primedRef = useRef(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    primedRef.current = false;
    setLoadFailed(false);
    const v = videoRef.current;
    if (!v) return;

    const prime = () => {
      if (primedRef.current) return;
      primedRef.current = true;
      try {
        const dur = v.duration;
        const t =
          dur && Number.isFinite(dur) && dur > 0 ? Math.min(0.08, Math.max(0.001, dur * 0.002)) : 0.08;
        v.currentTime = t;
      } catch {
        try {
          v.currentTime = 0;
        } catch {
          /* ignore */
        }
      }
      v.pause();
    };

    const onLoadedData = () => prime();
    const onError = () => setLoadFailed(true);

    if (v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      prime();
    } else {
      v.addEventListener('loadeddata', onLoadedData);
    }
    v.addEventListener('error', onError);

    return () => {
      v.removeEventListener('loadeddata', onLoadedData);
      v.removeEventListener('error', onError);
    };
  }, [url]);

  if (loadFailed) {
    return (
      <span className={styles.video_thumb_wrap}>
        <span className={styles.video_thumb_fallback}>
          <PlayIcon size={22} strokeWidth={1.75} className={styles.video_thumb_play_icon} aria-hidden />
        </span>
      </span>
    );
  }

  return (
    <span className={styles.video_thumb_wrap}>
      <video
        ref={videoRef}
        src={url}
        muted
        playsInline
        preload="metadata"
        className={styles.video_thumb}
        tabIndex={-1}
        onSeeked={e => {
          e.currentTarget.pause();
        }}
        onPlay={e => {
          e.currentTarget.pause();
        }}
      />
      <span className={styles.video_thumb_overlay} aria-hidden>
        <PlayIcon size={18} strokeWidth={2} className={styles.video_thumb_play_icon} />
      </span>
    </span>
  );
};

const FileListPreview: React.FC<IFileListPreview> = props => {
  const { fileList, onCancelClick, onItemClick } = props;
  return (
    <div className={styles.clip}>
      <div className={styles.viewport}>
        <ul className={styles.track} aria-label="Selected files">
          {fileList.map(item => (
            <li key={item.assetUrl} className={styles.file_card}>
              {onItemClick ? (
                <button
                  type="button"
                  className={styles.preview_thumb_btn}
                  onClick={() => onItemClick(item)}
                  aria-label="Show in creative preview"
                >
                  {item.type === 'video' ? (
                    <VideoFileThumb url={item.assetUrl} />
                  ) : (
                    <img src={item.assetUrl} alt="" className={styles.preview_thumb_img} />
                  )}
                </button>
              ) : item.type === 'video' ? (
                <VideoFileThumb url={item.assetUrl} />
              ) : (
                <img src={item.assetUrl} alt="" />
              )}
              {!!onCancelClick && (
                <button
                  type="button"
                  onClick={() => onCancelClick(item)}
                  className={styles.remove_file_btn}
                  aria-label="Remove file"
                >
                  <CloseIcon size={12} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default FileListPreview;
