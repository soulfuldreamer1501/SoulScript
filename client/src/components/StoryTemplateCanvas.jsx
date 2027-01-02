import React from 'react';
import { formatDate, getGuestStoryPreview, renderStoryParagraphs } from '../lib/utils';
import { getShapeById } from '../lib/storyTemplates';
import Avatar from './Avatar';
import StoryReadLock from './StoryReadLock';

/**
 * Decorative corner & ambient SVG artwork tailored to each template.
 * Pure lightweight inline SVG so every template looks museum-crafted with zero extra asset fetches.
 */
function TemplateOrnaments({ template }) {
  const { ornament, accentHex } = template;

  if (ornament === 'scroll') {
    return (
      <>
        {/* Top-left & bottom-right antique filigree corners */}
        <svg
          className="pointer-events-none absolute top-4 left-4 h-14 w-14 opacity-45"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <path d="M4 44V16C4 9.373 9.373 4 16 4H44" stroke="#7c3f1c" strokeWidth="1.6" />
          <path d="M10 34V18C10 13.582 13.582 10 18 10H34" stroke="#7c3f1c" strokeWidth="0.9" />
          <circle cx="10" cy="10" r="2.5" fill="#7c3f1c" />
        </svg>
        <svg
          className="pointer-events-none absolute bottom-4 right-4 h-14 w-14 opacity-45 rotate-180"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <path d="M4 44V16C4 9.373 9.373 4 16 4H44" stroke="#7c3f1c" strokeWidth="1.6" />
          <path d="M10 34V18C10 13.582 13.582 10 18 10H34" stroke="#7c3f1c" strokeWidth="0.9" />
          <circle cx="10" cy="10" r="2.5" fill="#7c3f1c" />
        </svg>
        {/* Wax seal emblem bottom-left */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-7 hidden sm:flex h-12 w-12 items-center justify-center rounded-full shadow-md"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #a93f2b 0%, #742214 70%, #52160c 100%)',
            border: '2px solid rgba(255,220,190,0.28)',
          }}
        >
          <span className="font-display text-sm font-bold tracking-wider text-[#f5dfb8]">S</span>
        </div>
      </>
    );
  }

  if (ornament === 'leaf') {
    return (
      <>
        {/* Pressed botanical vein watermark */}
        <svg
          className="pointer-events-none absolute -top-6 -right-6 h-52 w-52 opacity-20"
          viewBox="0 0 200 200"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M170 20C115 35 60 80 32 172C95 162 150 112 170 20Z"
            stroke="#2d6a4f"
            strokeWidth="2"
            fill="rgba(45,106,79,0.08)"
          />
          <path d="M32 172C75 120 118 78 170 20" stroke="#2d6a4f" strokeWidth="1.5" />
          <path d="M68 130C88 122 108 118 128 118" stroke="#2d6a4f" strokeWidth="1" />
          <path d="M92 104C90 86 92 72 98 58" stroke="#2d6a4f" strokeWidth="1" />
          <path d="M114 82C132 76 146 72 156 72" stroke="#2d6a4f" strokeWidth="1" />
        </svg>
        <svg
          className="pointer-events-none absolute -bottom-4 -left-4 h-36 w-36 opacity-20 rotate-180"
          viewBox="0 0 200 200"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M170 20C115 35 60 80 32 172C95 162 150 112 170 20Z"
            stroke="#2d6a4f"
            strokeWidth="2"
            fill="rgba(45,106,79,0.07)"
          />
          <path d="M32 172C75 120 118 78 170 20" stroke="#2d6a4f" strokeWidth="1.5" />
        </svg>
      </>
    );
  }

  if (ornament === 'stars') {
    return (
      <>
        {/* Subtle constellation lines */}
        <svg
          className="pointer-events-none absolute top-4 right-5 h-28 w-44 opacity-50"
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M20 75L58 46L96 58L134 24L162 42"
            stroke="#e9c46a"
            strokeWidth="0.7"
            strokeDasharray="2 3"
          />
          <circle cx="20" cy="75" r="2" fill="#f4e2a8" />
          <circle cx="58" cy="46" r="2.6" fill="#ffffff" />
          <circle cx="96" cy="58" r="1.8" fill="#e9c46a" />
          <circle cx="134" cy="24" r="3" fill="#f4e2a8" />
          <circle cx="162" cy="42" r="2" fill="#dbeafe" />
        </svg>
        {/* Crescent moon top-left */}
        <svg
          className="pointer-events-none absolute top-6 left-7 h-9 w-9 opacity-75"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M24 27A11 11 0 0 1 13 6.2a12 12 0 1 0 15.8 18.6A10.9 10.9 0 0 1 24 27Z"
            fill="#e9c46a"
          />
        </svg>
      </>
    );
  }

  if (ornament === 'sakura') {
    return (
      <>
        {/* Floating cherry blossom petals */}
        <svg
          className="pointer-events-none absolute top-0 right-0 h-44 w-44 opacity-55"
          viewBox="0 0 180 180"
          fill="none"
          aria-hidden="true"
        >
          <path d="M126 32c8-12 24-8 22 6-1 8-12 16-19 21-6-7-10-18-3-27Z" fill="#efb2c2" />
          <path d="M92 18c6-9 17-6 15 4-1 6-8 11-13 15-4-5-7-13-2-19Z" fill="#f5cad6" />
          <path d="M148 78c9-7 19 1 14 11-3 6-13 10-20 11-2-7-1-17 6-22Z" fill="#e9a0b4" />
          <path d="M74 62c7-5 15 1 11 9-2 5-10 8-16 9-1-6-1-14 5-18Z" fill="#f4c5d2" />
        </svg>
        {/* Minimal vermilion hanko stamp bottom-left */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-7 hidden sm:flex h-9 w-9 items-center justify-center rounded-sm border-2 border-[#b84a62]/70 text-[#b84a62]/80 font-display text-xs font-bold"
        >
          詩
        </div>
      </>
    );
  }

  if (ornament === 'typewriter') {
    return (
      <>
        {/* Airmail top border stripe */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-2 rounded-t-2xl opacity-75"
          style={{
            background:
              'repeating-linear-gradient(-45deg, #9b2c2c 0 12px, transparent 12px 20px, #2b4c7e 20px 32px, transparent 32px 40px)',
          }}
        />
        {/* Binder margin dots */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 hidden sm:flex flex-col gap-20"
        >
          <span className="h-3.5 w-3.5 rounded-full bg-black/10 shadow-inner" />
          <span className="h-3.5 w-3.5 rounded-full bg-black/10 shadow-inner" />
          <span className="h-3.5 w-3.5 rounded-full bg-black/10 shadow-inner" />
        </div>
      </>
    );
  }

  if (ornament === 'royal') {
    return (
      <>
        {['top-4 left-4', 'top-4 right-4 rotate-90', 'bottom-4 right-4 rotate-180', 'bottom-4 left-4 -rotate-90'].map(
          (pos) => (
            <svg
              key={pos}
              className={`pointer-events-none absolute ${pos} h-10 w-10 opacity-70`}
              viewBox="0 0 40 40"
              fill="none"
              aria-hidden="true"
            >
              <path d="M4 26V8a4 4 0 0 1 4-4h18" stroke={accentHex} strokeWidth="1.5" />
              <path d="M10 18v-6a2 2 0 0 1 2-2h6" stroke={accentHex} strokeWidth="1" />
              <rect x="6" y="6" width="4" height="4" transform="rotate(45 8 8)" fill={accentHex} />
            </svg>
          )
        )}
      </>
    );
  }

  if (ornament === 'rain') {
    return (
      <>
        {/* Soft glistening glass droplets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-14 left-8 h-3 w-3 rounded-full bg-white/25 blur-[0.4px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-24 left-9 h-1.5 w-1.5 rounded-full bg-white/30"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-20 right-12 h-4 w-2.5 rounded-full bg-cyan-100/20 blur-[0.5px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-16 right-10 h-2.5 w-2.5 rounded-full bg-white/20"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-28 left-14 h-2 w-1.5 rounded-full bg-cyan-100/25"
        />
      </>
    );
  }

  return null;
}

export default function StoryTemplateCanvas({
  story,
  template,
  font,
  fontSizePx = 19,
  lineHeight = 1.85,
  textAlign = 'left',
  dropCap = true,
  shapeId = 'rect',
  compact = false,
  isGuestLocked = false,
  className = '',
}) {
  const fullParagraphs = renderStoryParagraphs(story?.content || '');
  const guestPreview = isGuestLocked ? getGuestStoryPreview(story?.content || '') : null;
  const paragraphs = guestPreview ? guestPreview.visibleParagraphs : fullParagraphs;
  const effectiveLineHeight = +(lineHeight * (font?.lineHeightBoost || 1)).toFixed(2);
  const alignClass =
    textAlign === 'center' ? 'text-center' : textAlign === 'justify' ? 'text-justify' : 'text-left';
  const shape = getShapeById(shapeId);
  const isScroll = shape.id === 'scroll-shape';
  const isBook = shape.id === 'book-shape';

  return (
    <div className="relative">
      {/* Antique wooden scroll rollers for Historical Scroll shape */}
      {isScroll && (
        <div
          aria-hidden="true"
          className="relative z-20 -mb-3 h-5 w-[103%] -ml-[1.5%] rounded-full shadow-lg"
          style={{
            background: 'linear-gradient(180deg, #a67642 0%, #6d4723 52%, #4a2d14 100%)',
            border: '1px solid #3c230f',
          }}
        >
          <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 h-7 w-4 rounded-md bg-gradient-to-b from-[#d1a46a] via-[#8c5d2c] to-[#4e2f14] border border-[#3a200d]" />
          <span className="absolute -right-2.5 top-1/2 -translate-y-1/2 h-7 w-4 rounded-md bg-gradient-to-b from-[#d1a46a] via-[#8c5d2c] to-[#4e2f14] border border-[#3a200d]" />
        </div>
      )}

      <article
        className={`print-template-canvas relative overflow-hidden transition-all duration-500 ${
          template.className
        } ${shape.className} ${
          compact ? 'p-6 sm:p-8' : 'px-7 py-12 sm:px-14 sm:py-16 md:px-16 md:py-20'
        } ${className}`}
        style={{ fontFamily: font.family }}
      >
        {/* Silk bookmark ribbon peeking out top edge for Book Page shape */}
        {isBook && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-10 h-14 w-5 shadow-md"
            style={{
              background: 'linear-gradient(180deg, #9b2c2c 0%, #742020 100%)',
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
            }}
          />
        )}

        <TemplateOrnaments template={template} />

      <div className="relative z-10 mx-auto max-w-[65ch]">
        {/* Top Metadata Eyebrow */}
        <div
          className={`flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] ${
            textAlign === 'center' ? 'justify-center' : 'justify-between'
          } pb-5 mb-7 border-b ${template.dividerClass}`}
        >
          <span className={`inline-flex items-center rounded-full px-3 py-1 ${template.badgeClass}`}>
            {story?.category?.name || 'Story'}
          </span>
          <span className={`${template.mutedTextClass} font-sans tracking-wider`}>
            {story?.readingTime ? `${story.readingTime} min read` : 'SoulScript Edition'}
            {story?.publishedAt ? ` · ${formatDate(story.publishedAt)}` : ''}
          </span>
        </div>

        {/* Title */}
        <h2
          className={`font-semibold tracking-tight leading-[1.18] ${alignClass}`}
          style={{
            fontFamily: font.family,
            fontSize: compact
              ? 'clamp(1.5rem, 3vw, 2rem)'
              : 'clamp(1.9rem, 4.2vw, 3.1rem)',
          }}
        >
          {story?.title || 'Untitled Story'}
        </h2>

        {/* Hook / Description */}
        {story?.description && (
          <p
            className={`mt-4 italic leading-relaxed opacity-80 ${alignClass}`}
            style={{
              fontFamily: font.family,
              fontSize: Math.max(15, Math.round(fontSizePx * 0.94)) + 'px',
            }}
          >
            {story.description}
          </p>
        )}

        {/* Byline */}
        <div
          className={`mt-6 flex items-center gap-2 text-xs font-sans tracking-wide ${
            textAlign === 'center' ? 'justify-center' : ''
          } ${template.mutedTextClass}`}
        >
          <span
            className="inline-block h-[1px] w-6 opacity-60"
            style={{ backgroundColor: template.accentHex }}
          />
          <span>
            By <strong className="font-semibold opacity-95">{story?.author?.displayName || 'Anonymous'}</strong>
            {story?.author?.username ? ` (@${story.author.username})` : ''}
          </span>
        </div>

        {/* Ornament Divider */}
        <div className="my-8 flex items-center justify-center gap-3 opacity-60" aria-hidden="true">
          <span className="h-px w-12" style={{ backgroundColor: template.accentHex }} />
          <span
            className="h-2 w-2 rotate-45"
            style={{ backgroundColor: template.accentHex }}
          />
          <span className="h-px w-12" style={{ backgroundColor: template.accentHex }} />
        </div>

        {/* Story Body */}
        <div
          className={`space-y-6 ${alignClass} ${
            dropCap && textAlign !== 'center' ? 'template-dropcap' : ''
          }`}
          style={{
            fontFamily: font.family,
            fontSize: `${fontSizePx}px`,
            lineHeight: effectiveLineHeight,
          }}
        >
          {paragraphs.length > 0 ? (
            paragraphs.map((para, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {para}
              </p>
            ))
          ) : (
            <p className="italic opacity-65">
              Start typing in Custom Mode or pick a published SoulScript story to watch it come alive on this template.
            </p>
          )}
        </div>

        {guestPreview?.isLocked && (
          <StoryReadLock
            teaserText={guestPreview.teaserBlurText}
            isDarkSurface={template.isDark}
          />
        )}

        {/* Footer Signature with Writer Profile Pic & Italic Name at Bottom-Right */}
        <footer
          className={`mt-12 pt-5 border-t ${template.dividerClass} flex flex-wrap items-center justify-between gap-4`}
        >
          <div className={`text-[10px] font-sans uppercase tracking-[0.14em] ${template.mutedTextClass}`}>
            <span>{template.name}</span>
            <span className="mx-1.5 opacity-50">·</span>
            <span>{font.name}</span>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            <Avatar
              user={story?.author || { displayName: 'Anonymous' }}
              size="sm"
              className="ring-1 ring-current/25 shadow-sm"
            />
            <span
              className="italic text-base sm:text-lg tracking-wide opacity-90"
              style={{ fontFamily: font.family }}
            >
              ~ {story?.author?.displayName || 'Anonymous'}
            </span>
          </div>
        </footer>
      </div>
    </article>

    {isScroll && (
      <div
        aria-hidden="true"
        className="relative z-20 -mt-3 h-5 w-[103%] -ml-[1.5%] rounded-full shadow-lg"
        style={{
          background: 'linear-gradient(180deg, #a67642 0%, #6d4723 52%, #4a2d14 100%)',
          border: '1px solid #3c230f',
        }}
      >
        <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 h-7 w-4 rounded-md bg-gradient-to-b from-[#d1a46a] via-[#8c5d2c] to-[#4e2f14] border border-[#3a200d]" />
        <span className="absolute -right-2.5 top-1/2 -translate-y-1/2 h-7 w-4 rounded-md bg-gradient-to-b from-[#d1a46a] via-[#8c5d2c] to-[#4e2f14] border border-[#3a200d]" />
      </div>
    )}
    </div>
  );
}
