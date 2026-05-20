import type { ChangeEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioPlayerState } from './creative-audio-preview.types';

export function useAudioPlayer(url: string, previewOnly: boolean): AudioPlayerState {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [ringProgress, setRingProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Reset all state whenever the URL changes.
  useEffect(() => {
    setRingProgress(0);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
  }, [url]);

  const syncFromElement = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    const t = el.currentTime;
    const d = el.duration;
    setCurrentTime(Number.isFinite(t) ? t : 0);
    if (d && Number.isFinite(d) && d > 0) {
      setDuration(d);
      setRingProgress(t / d);
    } else {
      setRingProgress(0);
    }
  }, []);

  // Full playback listeners — skipped in previewOnly mode.
  useEffect(() => {
    if (previewOnly) return;
    const el = audioRef.current;
    if (!el) return;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      setRingProgress(0);
      setCurrentTime(0);
    };

    el.addEventListener('timeupdate', syncFromElement);
    el.addEventListener('loadedmetadata', syncFromElement);
    el.addEventListener('durationchange', syncFromElement);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onEnded);

    return () => {
      el.removeEventListener('timeupdate', syncFromElement);
      el.removeEventListener('loadedmetadata', syncFromElement);
      el.removeEventListener('durationchange', syncFromElement);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onEnded);
    };
  }, [url, syncFromElement, previewOnly]);

  // Duration-only listener for previewOnly strip (no playback).
  useEffect(() => {
    if (!previewOnly) return;
    const el = audioRef.current;
    if (!el) return;

    const applyDuration = () => {
      const d = el.duration;
      if (d && Number.isFinite(d) && d > 0) setDuration(d);
    };

    el.addEventListener('loadedmetadata', applyDuration);
    el.addEventListener('durationchange', applyDuration);
    applyDuration();

    return () => {
      el.removeEventListener('loadedmetadata', applyDuration);
      el.removeEventListener('durationchange', applyDuration);
    };
  }, [url, previewOnly]);

  const toggle = useCallback(() => {
    if (previewOnly) return;
    const el = audioRef.current;
    if (!el) return;
    el.paused ? void el.play().catch(() => {}) : el.pause();
  }, [previewOnly]);

  const onSeekChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (previewOnly) return;
      const el = audioRef.current;
      if (!el || !Number.isFinite(duration) || duration <= 0) return;
      const next = Number.parseFloat(e.target.value);
      el.currentTime = next;
      setCurrentTime(next);
      setRingProgress(next / duration);
    },
    [duration, previewOnly],
  );

  return { audioRef, playing, ringProgress, currentTime, duration, toggle, onSeekChange };
}
