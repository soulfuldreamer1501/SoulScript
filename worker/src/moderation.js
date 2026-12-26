/**
 * SoulScript Content Moderation Layer
 * 1. Fast local filter covering English + common Hindi/Hinglish severe abuse ("gaali galoch")
 *    and explicit sexual violence terms.
 * 2. Google Gemini API moderation (FREE via Google AI Studio — understands Hindi, Hinglish,
 *    Marathi, English, slang, and creative fiction context!) when `GEMINI_API_KEY` is set.
 * 3. Optional OpenAI Moderation API (`omni-moderation-latest`) fallback if `OPENAI_API_KEY` is set.
 */

const BLOCKED_LOCAL_PATTERNS = [
  // Sexual violence / non-consensual explicit terms (English)
  /\b(rape|rapist|raping|gangrape|gang\s+rape|molest|molester|molestation|sexual\s+assault)\b/i,
  // Severe Hindi / Hinglish abusive slang ("gaali galoch")
  /\b(madarchod|maderchod|mc|bhenchod|behenchod|behnchod|bc|bkl|bhosdike|bhosdi|bsdk|chutiya|chutiye|chuitya|gandu|gaandu|harami|haramkhor|kamine|kamina|kutta|kuttiya|kutte|randi|raand|lodu|laude|lauda|lawde|loda|chinal|dalla|jhantu|jhaatu|terimaki|tmkc|mkc)\b/i,
  // Severe English explicit sexual/abusive slurs
  /\b(motherfucker|cocksucker|cumslut|gangbang|child\s+porn|cp\s+link|incest\s+sex)\b/i,
];

const BLOCKED_OPENAI_CATEGORIES = [
  'sexual',
  'sexual/minors',
  'violence/graphic',
  'harassment/threatening',
  'hate/threatening',
];

function normalizeForFilter(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/[@4]/g, 'a')
    .replace(/[!1]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/\s+/g, ' ');
}

function checkLocalBlocklist(text = '') {
  const normalized = normalizeForFilter(text);
  for (const regex of BLOCKED_LOCAL_PATTERNS) {
    if (regex.test(normalized)) {
      return {
        flagged: true,
        reason: 'local_filter',
        message:
          'Your content violates SoulScript community guidelines (explicit sexual content, violence, or abusive language is not allowed). Please edit and try again.',
      };
    }
  }
  return { flagged: false };
}

async function checkWithGemini(sample, apiKey) {
  try {
    // Check full text up to 16k chars; for long chapters/novels inspect beginning + end
    const clipped =
      sample.length <= 16000
        ? sample
        : `${sample.slice(0, 8000)}\n\n[...middle section omitted...]\n\n${sample.slice(-8000)}`;
    const prompt = `You are a strict content moderation classifier for SoulScript, a creative storytelling platform.
Analyze the user text below (it may be in English, Hindi, Hinglish, or regional Indian languages).
Flag it (flagged: true) if it contains ANY of:
1. Explicit sexual content, pornography, erotica, or sexual violence (rape, gang rape, molestation, sexual assault, non-consensual sex).
2. Any sexual content involving minors.
3. Profanity, slurs, or abusive swearing ("gaali galoch") in English, Hindi, Hinglish, or any other language (even if censored or misspelled).
4. Graphic violence, severe harassment, or threats of real-world harm.

Do NOT flag harmless romance, emotional poetry, mild dramatic fiction, thriller/mystery suspense, or normal everyday words.

Respond ONLY with strict JSON in this exact format:
{"flagged": true/false, "reason": "short reason or empty string"}

USER TEXT:
"""
${clipped}
"""`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      console.warn('[Gemini Moderation warning]', res.status);
      return null;
    }

    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(raw);

    if (parsed?.flagged === true) {
      return {
        flagged: true,
        reason: parsed.reason || 'gemini_moderation',
        message:
          'Your content could not be posted because it violates SoulScript community guidelines (explicit sexual content, violence, or abusive language is not allowed). Please edit and try again.',
      };
    }
    return { flagged: false };
  } catch (err) {
    console.warn('[Gemini Moderation error]', err?.message || err);
    return null;
  }
}

async function checkWithOpenAI(sample, apiKey) {
  try {
    const res = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'omni-moderation-latest',
        input: sample.slice(0, 16000),
      }),
    });
    if (!res.ok) return { flagged: false };

    const data = await res.json();
    const result = data?.results?.[0];
    if (!result) return { flagged: false };

    const categories = result.categories || {};
    const scores = result.category_scores || {};
    const triggered = BLOCKED_OPENAI_CATEGORIES.filter((cat) => {
      if (categories[cat] === true) return true;
      if (cat === 'sexual/minors' && (scores[cat] || 0) > 0.15) return true;
      return false;
    });
    if ((scores.harassment || 0) >= 0.78 && !triggered.includes('harassment')) {
      triggered.push('harassment');
    }

    if (triggered.length > 0) {
      return {
        flagged: true,
        categories: triggered,
        message:
          'Your content could not be posted because it violates SoulScript community guidelines (explicit sexual content, violence, or abusive language is not allowed). Please edit and try again.',
      };
    }
    return { flagged: false };
  } catch {
    return { flagged: false };
  }
}

/**
 * Checks user-generated text using:
 * 1. Instant local Hindi/Hinglish/English safety filter
 * 2. Google Gemini API (when GEMINI_API_KEY is set)
 * 3. Optional OpenAI Moderation API (when OPENAI_API_KEY is set)
 */
export async function moderateContent(text, env) {
  const sample = String(text || '').trim();
  if (!sample) return { flagged: false };

  // 1. Instant local blocklist
  const localResult = checkLocalBlocklist(sample);
  if (localResult.flagged) return localResult;

  // 2. Google Gemini moderation (preferred — understands Hindi/Hinglish slang & creative context)
  if (env?.GEMINI_API_KEY) {
    const geminiResult = await checkWithGemini(sample, env.GEMINI_API_KEY);
    if (geminiResult) return geminiResult;
  }

  // 3. Optional OpenAI fallback
  if (env?.OPENAI_API_KEY) {
    return checkWithOpenAI(sample, env.OPENAI_API_KEY);
  }

  return { flagged: false };
}
