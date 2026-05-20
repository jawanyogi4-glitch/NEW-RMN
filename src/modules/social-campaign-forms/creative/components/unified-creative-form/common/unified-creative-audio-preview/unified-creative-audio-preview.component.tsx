import type { CSSProperties, FC } from 'react';
import { audioPreviewCx } from './audio-preview-utils';
import { DefaultPlayer } from './default-player.component';
import { MinimalPlayer } from './minimal-player.component';
import { PublishPlayer } from './publish-player.component';
import type { UnifiedCreativeAudioPreviewProps } from './creative-audio-preview.types';
import styles from './unified-creative-audio-preview.module.scss';
import { useAudioPlayer } from './use-audio-player.hook';

export type { UnifiedCreativeAudioPreviewProps, UnifiedCreativeAudioVariant } from './creative-audio-preview.types';

const UnifiedCreativeAudioPreview: FC<UnifiedCreativeAudioPreviewProps> = ({
  url,
  variant = 'default',
  wide = false,
  onClear,
  previewOnly = false,
  fileName,
  metaLine,
}) => {
  const { audioRef, playing, ringProgress, currentTime, duration, toggle, onSeekChange } = useAudioPlayer(
    url,
    previewOnly,
  );

  let variantClass = styles.default;
  if (variant === 'minimal') variantClass = styles.minimal;
  if (variant === 'publish') variantClass = styles.publish;

  const containerClass = audioPreviewCx(styles.container, variantClass, previewOnly && styles.previewOnly);

  const wideStyle = wide && variant === 'default' ? ({ maxWidth: 'min(560px, 100%)' } as CSSProperties) : undefined;

  const showAudioElement = !(variant === 'minimal' && previewOnly);

  let playerNode;
  if (variant === 'minimal') {
    playerNode = previewOnly ? (
      <MinimalPlayer previewOnly />
    ) : (
      <MinimalPlayer previewOnly={false} playing={playing} ringProgress={ringProgress} toggle={toggle} />
    );
  } else if (variant === 'publish') {
    playerNode = (
      <PublishPlayer
        duration={duration}
        playing={playing}
        currentTime={currentTime}
        onSeekChange={onSeekChange}
        toggle={toggle}
        fileName={fileName}
        metaLine={metaLine}
      />
    );
  } else {
    playerNode = (
      <DefaultPlayer
        duration={duration}
        previewOnly={previewOnly}
        playing={playing}
        currentTime={currentTime}
        onSeekChange={onSeekChange}
        onClear={onClear}
        toggle={toggle}
      />
    );
  }

  return (
    <div className={containerClass} style={wideStyle}>
      {showAudioElement && (
        <audio
          ref={audioRef}
          key={url}
          className={styles.audioHidden}
          src={url}
          preload="metadata"
          {...(previewOnly ? ({ 'aria-hidden': true } as const) : {})}
        />
      )}
      {playerNode}
    </div>
  );
};

export default UnifiedCreativeAudioPreview;
