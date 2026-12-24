import React, { useEffect, useRef, useState, useCallback } from 'react';
import { checkServerHealth } from '../lib/api';

const WAKE_RETRY_MS = 3000;
const EXTENDED_WAIT_ATTEMPTS = 12; // ~36–60s before showing the friendly retry note

const STATUS_MESSAGES = [
  'Initializing application...',
  'Connecting to server...',
  'Waking up server...',
  'Establishing connection...',
];

/**
 * Hand-tuned continuous cubic-bezier cursive strokes for "SoulScript"
 * inside viewBox="0 0 760 220".
 *
 * Every stroke is drawn dynamically via stroke-dashoffset while the fountain
 * pen nib is locked to the EXACT SVG coordinate returned by getPointAtLength().
 */
const STROKES = [
  // 1. "S" (Soul) — sweeping Copperplate capital S
  {
    id: 'soul-S',
    d: 'M 142 62 C 138 38, 102 30, 82 48 C 60 68, 76 92, 108 100 C 138 108, 146 132, 122 150 C 98 168, 62 160, 56 136',
    duration: 460,
    width: 3.9,
    color: 'ink',
  },
  // 2. "oul" — fluid joined cursive ribbon
  {
    id: 'soul-oul',
    d: 'M 156 138 C 148 124, 152 104, 168 104 C 184 104, 186 124, 178 138 C 170 150, 156 150, 156 138 C 158 126, 174 114, 186 116 C 194 118, 198 132, 196 142 C 194 152, 212 152, 224 134 C 232 122, 236 106, 238 104 C 236 118, 234 136, 236 146 C 238 152, 254 148, 270 124 C 292 92, 304 56, 298 42 C 292 30, 278 44, 276 74 C 274 106, 274 136, 282 146 C 290 154, 308 148, 322 132',
    duration: 780,
    width: 3.2,
    color: 'ink',
  },
  // 3. "S" (Script) — slightly taller terracotta capital S
  {
    id: 'script-S',
    d: 'M 412 58 C 408 32, 370 24, 348 44 C 326 64, 344 90, 378 98 C 408 106, 418 132, 392 152 C 366 170, 330 160, 324 136',
    duration: 460,
    width: 4.0,
    color: 'accent',
  },
  // 4. "cript" — crisp continuous cursive join
  {
    id: 'script-cript',
    d: 'M 454 112 C 446 102, 428 104, 422 122 C 416 140, 428 152, 444 148 C 456 144, 466 130, 474 114 C 480 104, 488 104, 490 112 C 492 120, 488 140, 488 146 C 488 152, 502 148, 514 132 C 522 120, 528 106, 530 104 C 528 118, 526 136, 528 146 C 530 152, 544 148, 558 130 C 566 118, 574 104, 576 104 C 574 132, 566 168, 558 190 C 566 162, 574 128, 586 112 C 598 98, 616 106, 614 126 C 612 146, 592 154, 580 144 C 590 150, 616 150, 636 126 C 656 102, 668 68, 666 56 C 660 88, 650 126, 652 144 C 654 154, 672 152, 692 134',
    duration: 1120,
    width: 3.3,
    color: 'accent',
  },
  // 5. Dot on "i"
  {
    id: 'script-i-dot',
    d: 'M 532 82 C 534 80, 537 82, 535 85 C 533 87, 530 85, 532 82',
    duration: 110,
    width: 4.4,
    color: 'accent',
  },
  // 6. Crossbar on "t"
  {
    id: 'script-t-bar',
    d: 'M 636 86 C 654 83, 672 82, 688 83',
    duration: 180,
    width: 2.7,
    color: 'accent',
  },
  // 7. Delicate sweeping flourish underline
  {
    id: 'flourish',
    d: 'M 64 182 C 210 166, 420 164, 694 176',
    duration: 460,
    width: 1.7,
    color: 'gold',
  },
];

// Gentle ease-in-out tuned for natural hand rhythm
function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export default function SplashScreen({ onFinish }) {
  const pathRefs = useRef([]);
  const penGroupRef = useRef(null);
  const shadowRef = useRef(null);
  const [phase, setPhase] = useState('playing'); // playing | settle | exit | done
  const [serverReady, setServerReady] = useState(false);
  const [animReady, setAnimReady] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [statusMessage, setStatusMessage] = useState(STATUS_MESSAGES[0]);
  const [showExtendedNotice, setShowExtendedNotice] = useState(false);

  const doneRef = useRef(false);
  const exitedRef = useRef(false);
  const retryTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const runHealthCheck = useCallback(async (attemptIndex) => {
    if (!mountedRef.current || doneRef.current) return;

    if (attemptIndex === 0) {
      setStatusMessage('Initializing application...');
    } else if (attemptIndex === 1) {
      setStatusMessage('Connecting to server...');
    } else if (attemptIndex % 2 === 0) {
      setStatusMessage('Waking up server...');
    } else {
      setStatusMessage('Establishing connection...');
    }

    const online = await checkServerHealth({ timeoutMs: 8000 });
    if (!mountedRef.current || doneRef.current) return;

    if (online) {
      setStatusMessage('Server connected!');
      setShowExtendedNotice(false);
      setServerReady(true);
      return;
    }

    const nextAttempt = attemptIndex + 1;
    setAttempts(nextAttempt);
    if (nextAttempt >= EXTENDED_WAIT_ATTEMPTS) {
      setShowExtendedNotice(true);
    }

    retryTimerRef.current = window.setTimeout(() => {
      runHealthCheck(nextAttempt);
    }, WAKE_RETRY_MS);
  }, []);

  // Automatically wake up the backend as soon as the splash screen mounts
  useEffect(() => {
    mountedRef.current = true;
    runHealthCheck(0);

    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [runHealthCheck]);

  const handleManualRetry = () => {
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setShowExtendedNotice(false);
    setStatusMessage('Connecting to server...');
    runHealthCheck(attempts + 1);
  };

  // Exit smoothly only after BOTH the pen animation and server wake-up finish
  useEffect(() => {
    if (!animReady || !serverReady || exitedRef.current) return;
    exitedRef.current = true;

    const tExit = window.setTimeout(() => {
      if (!doneRef.current) setPhase('exit');
    }, 360);

    const tDone = window.setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        setPhase('done');
        onFinish?.();
      }
    }, 1060);

    return () => {
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, [animReady, serverReady, onFinish]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const paths = pathRefs.current.filter(Boolean);
    const lengths = paths.map((p) => p.getTotalLength());

    // Initialize every stroke hidden
    paths.forEach((p, i) => {
      p.style.strokeDasharray = `${lengths[i]}`;
      p.style.strokeDashoffset = `${lengths[i]}`;
    });

    if (prefersReduced) {
      paths.forEach((p) => {
        p.style.strokeDashoffset = '0';
      });
      setPhase('settle');
      const tAnim = window.setTimeout(() => setAnimReady(true), 600);
      return () => window.clearTimeout(tAnim);
    }

    let rafId = null;
    let startTime = null;
    let currentAngle = 0;

    // Build exact timeline with short graceful pen-lift hops between disconnected strokes
    const timeline = [];
    let cursor = 240; // brief calm pause before pen touches paper
    STROKES.forEach((stroke, idx) => {
      const start = cursor;
      const end = start + stroke.duration;
      const nextStroke = STROKES[idx + 1];
      const liftDuration = nextStroke
        ? idx === 1
          ? 170 // lift between Soul & Script
          : idx === 3
          ? 130 // lift to dot i
          : idx === 4
          ? 110 // lift to cross t
          : idx === 5
          ? 180 // drop to flourish
          : 120
        : 0;
      timeline.push({ idx, start, end, liftEnd: end + liftDuration });
      cursor = end + liftDuration;
    });
    const totalDrawEnd = cursor;

    const setPen = (x, y, angleDeg, lift = 0, opacity = 1) => {
      const pen = penGroupRef.current;
      const shadow = shadowRef.current;
      if (!pen) return;
      // Lift raises the pen slightly upward-right off the parchment
      const lx = x + lift * 10;
      const ly = y - lift * 16;
      pen.setAttribute(
        'transform',
        `translate(${lx.toFixed(2)}, ${ly.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`
      );
      pen.style.opacity = `${opacity}`;
      if (shadow) {
        shadow.setAttribute('cx', (x + 8 + lift * 14).toFixed(2));
        shadow.setAttribute('cy', (y + 4 + lift * 4).toFixed(2));
        shadow.setAttribute('rx', (7 + lift * 8).toFixed(2));
        shadow.setAttribute('ry', (2.6 + lift * 2.5).toFixed(2));
        shadow.style.opacity = `${(opacity * (0.18 - lift * 0.1)).toFixed(3)}`;
      }
    };

    const firstStartPt = paths[0]?.getPointAtLength(0);
    if (firstStartPt) {
      setPen(firstStartPt.x, firstStartPt.y, 0, 1, 0);
    }

    const tick = (now) => {
      if (doneRef.current) return;
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;

      // Smooth touchdown onto first stroke
      if (elapsed < timeline[0].start) {
        const t = Math.min(1, elapsed / timeline[0].start);
        const eased = easeInOutSine(t);
        const pt = paths[0].getPointAtLength(0);
        setPen(pt.x, pt.y, -4 * (1 - eased), 1 - eased, Math.min(1, t * 1.6));
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Draw strokes & lift arcs with locked coordinates
      let handled = false;
      for (let i = 0; i < timeline.length; i++) {
        const seg = timeline[i];
        const path = paths[i];
        const len = lengths[i];

        if (elapsed >= seg.start && elapsed <= seg.end) {
          const rawT = (elapsed - seg.start) / (seg.end - seg.start);
          const t = easeInOutSine(Math.min(1, Math.max(0, rawT)));
          const drawLen = len * t;
          path.style.strokeDashoffset = `${len - drawLen}`;

          const pt = path.getPointAtLength(drawLen);
          const prev = path.getPointAtLength(Math.max(0, drawLen - 3));
          const dx = pt.x - prev.x;
          const targetAngle = Math.max(-7, Math.min(7, dx * 1.35));
          currentAngle += (targetAngle - currentAngle) * 0.22;

          setPen(pt.x, pt.y, currentAngle, 0, 1);
          handled = true;
          break;
        }

        if (elapsed > seg.end) {
          path.style.strokeDashoffset = '0';
        }

        if (elapsed > seg.end && elapsed < seg.liftEnd && i < timeline.length - 1) {
          const t = (elapsed - seg.end) / (seg.liftEnd - seg.end);
          const eased = easeInOutSine(t);
          const fromPt = path.getPointAtLength(len);
          const toPt = paths[i + 1].getPointAtLength(0);
          const x = fromPt.x + (toPt.x - fromPt.x) * eased;
          const y = fromPt.y + (toPt.y - fromPt.y) * eased;
          const lift = Math.sin(Math.PI * t); // smooth parabolic lift arc
          currentAngle += (0 - currentAngle) * 0.15;
          setPen(x, y, currentAngle, lift, 1);
          handled = true;
          break;
        }
      }

      if (!handled && elapsed >= totalDrawEnd) {
        // Gracefully lift pen off the page after the flourish
        const afterT = Math.min(1, (elapsed - totalDrawEnd) / 380);
        const eased = easeInOutSine(afterT);
        const lastIdx = paths.length - 1;
        const endPt = paths[lastIdx].getPointAtLength(lengths[lastIdx]);
        setPen(endPt.x + eased * 18, endPt.y - eased * 24, eased * 6, eased * 1.6, 1 - eased);

        if (afterT < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setPhase('settle');
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const tAnimDone = window.setTimeout(() => {
      setAnimReady(true);
    }, totalDrawEnd + 420);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(tAnimDone);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      role="presentation"
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-paper transition-opacity duration-700 ease-out select-none ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Quiet parchment vignette */}
      <div className="splash-vignette pointer-events-none absolute inset-0" />

      {/* Minimal architectural corner hairlines */}
      <div className="pointer-events-none absolute inset-5 sm:inset-10">
        <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-ink/20" />
        <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-ink/20" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-ink/20" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-ink/20" />
      </div>

      {/* Coordinate-Locked SVG Stage */}
      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center px-6">
        <svg
          viewBox="0 0 760 220"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="SoulScript"
        >
          <defs>
            <linearGradient id="ss-gold-line" x1="64" y1="182" x2="694" y2="176" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C25E3A" stopOpacity="0.1" />
              <stop offset="30%" stopColor="#C25E3A" stopOpacity="0.85" />
              <stop offset="78%" stopColor="#C89B5E" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#C25E3A" stopOpacity="0.2" />
            </linearGradient>

            <linearGradient id="ss-nib-metal" x1="0" y1="0" x2="28" y2="-28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F3DCBA" />
              <stop offset="48%" stopColor="#C89A5B" />
              <stop offset="100%" stopColor="#855E2E" />
            </linearGradient>

            <linearGradient id="ss-barrel" x1="22" y1="-22" x2="108" y2="-108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2E2926" />
              <stop offset="38%" stopColor="#171412" />
              <stop offset="100%" stopColor="#0E0C0B" />
            </linearGradient>
          </defs>

          {/* Soft contact shadow moving directly under the nib */}
          <ellipse
            ref={shadowRef}
            cx="142"
            cy="66"
            rx="8"
            ry="2.8"
            fill="#1A1817"
            opacity="0"
          />

          {/* Exact Calligraphy Strokes */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {STROKES.map((stroke, idx) => (
              <path
                key={stroke.id}
                ref={(el) => {
                  pathRefs.current[idx] = el;
                }}
                d={stroke.d}
                stroke={
                  stroke.color === 'accent'
                    ? 'var(--accent)'
                    : stroke.color === 'gold'
                    ? 'url(#ss-gold-line)'
                    : 'var(--text-ink)'
                }
                strokeWidth={stroke.width}
              />
            ))}
          </g>

          {/* Refined Architectural Fountain Pen — nib tip locked at exact origin (0, 0) */}
          <g ref={penGroupRef} style={{ opacity: 0, willChange: 'transform, opacity' }}>
            {/* Precision nib tip sits precisely at (0, 0) */}
            <path
              d="M 0 0 L 8.5 -19.5 L 15.5 -22.5 L 22.5 -15.5 L 19.5 -8.5 Z"
              fill="url(#ss-nib-metal)"
              stroke="#6E4C24"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
            {/* Hairline ink slit */}
            <line
              x1="0"
              y1="0"
              x2="11.5"
              y2="-11.5"
              stroke="#241910"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            {/* Breather hole */}
            <circle cx="12.5" cy="-12.5" r="1.3" fill="#241910" />

            {/* Grip section */}
            <path
              d="M 15.5 -22.5 L 26 -33 L 33 -26 L 22.5 -15.5 Z"
              fill="#1E1A18"
            />
            {/* Fine brushed gold collar ring */}
            <path
              d="M 24.8 -31.8 L 31.8 -24.8 L 34.4 -27.4 L 27.4 -34.4 Z"
              fill="url(#ss-nib-metal)"
            />

            {/* Slender matte-obsidian lacquer barrel */}
            <path
              d="M 27.4 -34.4 L 92 -99 C 96 -103, 102 -103, 104 -101 C 106 -99, 106 -93, 102 -89 L 34.4 -27.4 Z"
              fill="url(#ss-barrel)"
            />
            {/* Subtle specular edge highlight */}
            <line
              x1="31"
              y1="-33.5"
              x2="94"
              y2="-96.5"
              stroke="#FFFFFF"
              strokeOpacity="0.22"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Fine terracotta accent ring */}
            <line
              x1="78"
              y1="-85"
              x2="86"
              y2="-77"
              stroke="#C25E3A"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Minimal gold pocket clip */}
            <line
              x1="91"
              y1="-92"
              x2="62"
              y2="-63"
              stroke="url(#ss-nib-metal)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Refined literary tagline fading in gently as the ink settles */}
        <p
          className={`mt-2 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.42em] text-muted transition-all duration-700 ease-out ${
            phase === 'settle' || phase === 'exit'
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2'
          }`}
        >
          Where stories find their readers
        </p>

        {/* Automatic Server Wake-Up Status & Loading Indicator */}
        <div
          className="mt-8 flex flex-col items-center gap-3 min-h-[56px]"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5 text-xs font-medium tracking-wide text-muted">
            {!serverReady ? (
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                <span className="h-1.5 w-1.5 rounded-full bg-accent/70 animate-pulse [animation-delay:180ms]" />
                <span className="h-1.5 w-1.5 rounded-full bg-accent/40 animate-pulse [animation-delay:360ms]" />
              </span>
            ) : (
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            )}
            <span className={serverReady ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'}>
              {statusMessage}
            </span>
          </div>

          {showExtendedNotice && !serverReady && (
            <div className="animate-fade-up flex flex-col items-center gap-2 text-center max-w-xs">
              <p className="text-[11px] text-muted/90 leading-relaxed">
                The server is taking a little longer than usual to wake up. We’re still trying automatically.
              </p>
              <button
                type="button"
                onClick={handleManualRetry}
                className="rounded-full border border-line bg-surface px-4 py-1.5 text-[11px] font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
              >
                Retry now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
