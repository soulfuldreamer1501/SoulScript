import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Mic, RotateCcw, Trash2 } from 'lucide-react';

export function formatAudioTime(seconds) {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2];

export default function VoiceNotePlayer({
  src,
  durationHint = 0,
  label = 'Author’s voice note',
  authorName = '',
  onRerecord,
  onRemove,
  disabled = false,
  className = '',
}) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationHint || 0);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(durationHint || 0);
    setError('');
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [src, durationHint]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEED_OPTIONS[speedIdx];
    }
  }, [speedIdx]);

  if (!src) return null;

  const totalDuration = duration > 0 && Number.isFinite(duration) ? duration : durationHint || 0;
  const progress = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setError('');
    try {
      if (playing) {
        audio.pause();
      } else {
        await audio.play();
      }
    } catch {
      setError('Unable to play this audio clip.');
      setPlaying(false);
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || totalDuration <= 0) return;
    const nextTime = (Number(e.target.value) / 100) * totalDuration;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const cycleSpeed = () => {
    setSpeedIdx((prev) => (prev + 1) % SPEED_OPTIONS.length);
  };

  return (
    <div
      className={`rounded-2xl border border-line bg-surface p-4 shadow-card ${className}`}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const metaDur = e.currentTarget.duration;
          if (Number.isFinite(metaDur) && metaDur > 0) {
            setDuration(metaDur);
          }
        }}
        onError={() => {
          setPlaying(false);
          setError('Could not load this voice note.');
        }}
      />

      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={togglePlay}
          disabled={disabled}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm hover:bg-accent-hover disabled:opacity-50 transition-colors"
        >
          {playing ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="h-5 w-5 fill-current ml-0.5" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Mic className="h-3.5 w-3.5 text-accent shrink-0" />
              <span className="truncate text-xs font-semibold text-ink">
                {label}
                {authorName ? (
                  <span className="font-normal text-muted"> · {authorName}</span>
                ) : null}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={cycleSpeed}
                title="Change playback speed"
                className="rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] font-semibold text-muted hover:border-accent hover:text-accent transition-colors"
              >
                {SPEED_OPTIONS[speedIdx]}x
              </button>
              <span className="text-[11px] font-medium tabular-nums text-muted">
                {formatAudioTime(currentTime)} / {formatAudioTime(totalDuration)}
              </span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={progress}
            onChange={handleSeek}
            aria-label="Seek voice note"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-elevated accent-[var(--accent)]"
          />
        </div>

        {(onRerecord || onRemove) && (
          <div className="flex items-center gap-1 shrink-0">
            {onRerecord && (
              <button
                type="button"
                onClick={onRerecord}
                disabled={disabled}
                title="Record again"
                aria-label="Record again"
                className="rounded-full p-2 text-muted hover:bg-elevated hover:text-ink disabled:opacity-50 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                title="Remove voice note"
                aria-label="Remove voice note"
                className="rounded-full p-2 text-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 disabled:opacity-50 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}
