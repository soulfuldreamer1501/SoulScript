import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Pause, Play, X, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import VoiceNotePlayer, { formatAudioTime } from './VoiceNotePlayer';

const MAX_RECORD_SECONDS = 300; // 5 minutes
const WAVE_BARS = 20;

function pickSupportedMimeType() {
  if (typeof window === 'undefined' || !window.MediaRecorder) return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (window.MediaRecorder.isTypeSupported?.(type)) {
      return type;
    }
  }
  return '';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export default function VoiceNoteRecorder({
  voiceNoteUrl,
  voiceNoteDuration,
  onChange,
  onBusyChange,
}) {
  const { showToast } = useToast();

  const [status, setStatus] = useState('idle'); // idle | recording | paused | uploading
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState(() => Array(WAVE_BARS).fill(0.16));

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const elapsedRef = useRef(0);
  const discardRef = useRef(false);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    onBusyChange?.(status === 'recording' || status === 'paused' || status === 'uploading');
  }, [status, onBusyChange]);

  const stopTracksAndMeter = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      discardRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopTracksAndMeter();
    };
  }, []);

  const startWaveform = (stream) => {
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      const ctx = new AudioContextCtor();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      audioCtxRef.current = ctx;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        if (!mountedRef.current || !audioCtxRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        const nextLevels = Array.from({ length: WAVE_BARS }, (_, i) => {
          const idx = Math.floor((i / WAVE_BARS) * dataArray.length);
          const norm = (dataArray[idx] || 0) / 255;
          return Math.max(0.14, Math.min(1, norm * 1.15));
        });
        setLevels(nextLevels);
        rafRef.current = window.requestAnimationFrame(draw);
      };
      draw();
    } catch {
      // Waveform visualization is optional; ignore if unsupported
    }
  };

  const startTimer = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
      if (elapsedRef.current >= MAX_RECORD_SECONDS) {
        stopRecording();
      }
    }, 1000);
  };

  const startRecording = async () => {
    if (!window.isSecureContext) {
      showToast('Microphone recording requires HTTPS (or localhost).', 'error');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      showToast('Voice recording is not supported in this browser.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      discardRef.current = false;
      elapsedRef.current = 0;
      setElapsed(0);
      setLevels(Array(WAVE_BARS).fill(0.16));

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalDuration = Math.max(1, elapsedRef.current);
        const finalMime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];
        stopTracksAndMeter();

        if (discardRef.current || !mountedRef.current) {
          if (mountedRef.current) {
            setStatus('idle');
            setElapsed(0);
          }
          return;
        }

        if (blob.size < 200) {
          showToast('Recording was too short. Please try again.', 'info');
          setStatus('idle');
          return;
        }

        setStatus('uploading');
        try {
          const dataUrl = await blobToDataUrl(blob);
          const res = await api.uploadVoiceNote({ dataUrl, duration: finalDuration });
          if (!mountedRef.current) return;
          onChange?.({
            voiceNoteUrl: res.voiceNoteUrl,
            voiceNoteDuration: res.duration || finalDuration,
          });
          showToast('Voice note attached to your story!', 'success');
        } catch (err) {
          if (!mountedRef.current) return;
          showToast(err.message || 'Could not upload voice note.', 'error');
        } finally {
          if (mountedRef.current) {
            setStatus('idle');
            setElapsed(0);
          }
        }
      };

      recorder.start(250);
      setStatus('recording');
      startTimer();
      startWaveform(stream);
    } catch (err) {
      stopTracksAndMeter();
      setStatus('idle');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        showToast(
          'Microphone blocked. Click the lock/mic icon in your browser address bar to allow it.',
          'error'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        showToast('No microphone detected on this device.', 'error');
      } else if (err?.name === 'NotReadableError' || err?.name === 'TrackStartError') {
        showToast('Microphone is in use by another app. Close it and try again.', 'error');
      } else if (err?.name === 'SecurityError') {
        showToast('Microphone permission requires a secure HTTPS connection.', 'error');
      } else {
        showToast('Could not access microphone. Please check your device settings.', 'error');
      }
    }
  };

  const togglePause = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (recorder.state === 'recording') {
      recorder.pause();
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setStatus('paused');
    } else if (recorder.state === 'paused') {
      recorder.resume();
      startTimer();
      setStatus('recording');
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    discardRef.current = false;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorder.stop();
  };

  const cancelRecording = () => {
    discardRef.current = true;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopTracksAndMeter();
      setStatus('idle');
      setElapsed(0);
    }
  };

  const handleRemove = () => {
    onChange?.({ voiceNoteUrl: '', voiceNoteDuration: 0 });
    showToast('Voice note removed.', 'info');
  };

  // Uploading state
  if (status === 'uploading') {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" />
        <span className="text-xs font-medium text-ink">
          Saving your voice note…
        </span>
      </div>
    );
  }

  // Live recording / paused state
  if (status === 'recording' || status === 'paused') {
    const isPaused = status === 'paused';
    return (
      <div className="rounded-2xl border border-accent/40 bg-accent-soft/45 px-4 py-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                isPaused ? 'bg-amber-500' : 'bg-rose-500 animate-pulse'
              }`}
            />
            <span className="text-xs font-semibold tabular-nums text-ink shrink-0">
              {formatAudioTime(elapsed)}{' '}
              <span className="font-normal text-muted">/ {formatAudioTime(MAX_RECORD_SECONDS)}</span>
            </span>

            {/* Subtle live waveform */}
            <div className="hidden sm:flex items-center gap-[3px] h-7 flex-1 max-w-[200px]" aria-hidden="true">
              {levels.map((level, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.round((isPaused ? 0.16 : level) * 100)}%` }}
                  className="w-[3px] rounded-full bg-accent/80 transition-[height] duration-75"
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={togglePause}
              aria-label={isPaused ? 'Resume recording' : 'Pause recording'}
              title={isPaused ? 'Resume' : 'Pause'}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Attach</span>
            </button>

            <button
              type="button"
              onClick={cancelRecording}
              aria-label="Discard recording"
              title="Discard recording"
              className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-rose-600 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Attached voice note state
  if (voiceNoteUrl) {
    return (
      <VoiceNotePlayer
        src={voiceNoteUrl}
        durationHint={voiceNoteDuration}
        label="Voice note attached"
        onRerecord={startRecording}
        onRemove={handleRemove}
      />
    );
  }

  // Idle state — clean Mic button bar
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-surface/80 px-4 py-3">
      <div className="flex items-center gap-2.5 text-xs text-muted">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent shrink-0">
          <Mic className="h-4 w-4" />
        </div>
        <div>
          <p className="font-semibold text-ink">Voice Note</p>
          <p className="text-[11px] text-muted">
            Record a quick spoken intro or read your story aloud (up to 5 min).
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={startRecording}
        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm"
      >
        <Mic className="h-3.5 w-3.5" />
        <span>Record Voice Note</span>
      </button>
    </div>
  );
}
