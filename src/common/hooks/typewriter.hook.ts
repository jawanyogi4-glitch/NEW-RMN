import { useState, useEffect, useRef } from 'react';

interface UseTypewriterOptions {
  msPerChar?: number;
  delay?: number;
  onComplete?: () => void;
}

/**
 * A custom hook that animates text to look like it's being typed
 * @param text The text to animate
 * @param options Configuration options for the animation
 * @returns The current state of the animated text
 */
export const useTypewriter = (
  text: string,
  options: UseTypewriterOptions = {}
): string => {
  const { msPerChar = 20, delay = 0, onComplete } = options;
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const textRef = useRef(text);

  // Reset when text changes
  useEffect(() => {
    textRef.current = text;
    setDisplayedText('');
    setIsTyping(true);

    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Start typing after delay
    timeoutRef.current = setTimeout(() => {
      setDisplayedText('');
      setIsTyping(true);
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [text, delay]);

  // Handle the typing animation
  useEffect(() => {
    if (!isTyping) return;

    if (displayedText.length < textRef.current.length) {
      const timeout = setTimeout(() => {
        setDisplayedText(textRef.current.substring(0, displayedText.length + 1));
      }, msPerChar);

      return () => clearTimeout(timeout);
    } else {
      setIsTyping(false);
      if (onComplete) onComplete();
    }
  }, [displayedText, isTyping, msPerChar, onComplete]);

  return displayedText;
};