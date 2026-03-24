import React from 'react';
import Lottie from 'lottie-react';
import chatLoaderAnimation from '@/assets/animation/chat-loader.json';
import styles from './system-message-loader.module.scss';

interface SystemMessageLoaderProps {
  className?: string;
  inline?: boolean;
}

const SystemMessageLoader: React.FC<SystemMessageLoaderProps> = ({ className, inline = false }) => {
  return (
    <span className={`${inline ? styles.inline_container : styles.container} ${className || ''}`}>
      <Lottie
        animationData={chatLoaderAnimation}
        loop
        autoplay
        className={styles.loader_animation}
      />
    </span>
  );
};

export default SystemMessageLoader;



