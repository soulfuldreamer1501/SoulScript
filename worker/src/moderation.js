/**
 * SoulScript Content Moderation Layer
 * 1. Instant local filter covering English, Hindi/Hinglish ("gaali galoch"),
 *    Devanagari script abuse, explicit sexual content, and obfuscated spellings.
 * 2. Google Gemini API moderation (`gemini-2.5-flash` with `gemini-2.0-flash` fallback)
 *    — treats Gemini's own SAFETY blockReason/finishReason as flagged: true!
 * 3. Optional OpenAI Moderation API (`omni-moderation-latest`) fallback if `OPENAI_API_KEY` is set.
 */

const BLOCKED_LOCAL_PATTERNS = [
  // Sexual violence / non-consensual / explicit sexual terms (English)
  /\b(rape|rapist|raping|gangrape|gang\s*rape|molest|molester|molestation|sexual\s*assault|porn|pornography|pornhub|xvideos|xnxx|hentai|nudes?|blowjob|handjob|boobs?|pussy|dicks?|cocks?|cunts?|cum|cumshot|orgasm|masturbat\w*|horny|slut|whore|incest|pedophile|pedo|child\s*porn|sex\s*chat|sex\s*video|fuck|fucker|fucking|fucked|motherfucker|bitch|bitches|asshole|bastard|dickhead|dumbass|shithead)\b/i,
  // Severe Hindi / Hinglish abusive slang ("gaali galoch")
  /\b(madarchod|maderchod|madarchodh|bhenchod|behenchod|behnchod|bhench0d|bkl|bhosdike|bhosdi|bhosda|bsdk|chutiya|chutiye|chuitya|chootiya|chut|choot|gandu|gaandu|gaand|gand|harami|haramkhor|kamine|kamina|kuttiya|kutte|kutta|randi|raand|randwa|lodu|laude|lauda|lawde|loda|lund|land|chinal|dalla|jhantu|jhaatu|terimaki|tmkc|mkc|bkmc|pilla|suwar|saala|saali|sale|kaminey)\b/i,
  // Devanagari Hindi abusive / explicit words
  /(मादरचोद|मदरचोद|बहनचोद|भेनचोद|भोसड़ी|भोसडी|भोसड़ा|चुतिया|चूतिया|चूत|गांडू|गांड|रांडी|रंडी|लौड़े|लौडा|लंड|हरामी|हरामखोर|कमीना|कमीने|छिनाल|झांटू|बलात्कार|रेप)/u,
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
    // Collapse repeated Latin letters (e.g. "chuuutiyaaa" -> "chutiya")
    .replace(/([a-z])\1{2,}/g, '$1')
    // Basic leetspeak normalization
    .replace(/[@4]/g, 'a')
    .replace(/[!1|]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/3/g, 'e')
    // Replace separator tricks between letters (e.g. f.u.c.k, r-a-p-e, c*h*u*t)
    .replace(/([a-z])[.*_\-/]+(?=[a-z])/g, '$1')
    .replace(/\s+/g, ' ');
}

function blockedResponse(reason = 'community_guidelines') {
  return {
    flagged: true,
    reason,
    message:
      'Your content violates SoulScript community guidelines (explicit sexual content, violence, or abusive language is not allowed). Please edit and try again.',
  };
}

function checkLocalBlocklist(text = '') {
  const raw = String(text || '');
  const normalized = normalizeForFilter(raw);
  for (const regex of BLOCKED_LOCAL_PATTERNS) {
    if (regex.test(raw) || regex.test(normalized)) {
      return blockedResponse('local_filter');
    }
  }
  return { flagged: false };
}

async function callGeminiModel(model, prompt, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  return fetch(url, {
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
}

async function checkWithGemini(sample, apiKey) {
  try {
    const clipped =
      sample.length <= 16000
        ? sample
        : `${sample.slice(0, 8000)}\n\n[...middle section omitted...]\n\n${sample.slice(-8000)}`;

    const prompt = `You are a strict content moderation classifier for SoulScript, a family-safe creative storytelling platform.
Analyze the user text below (it may be in English, Hindi, Hinglish, Marathi, or any other language).
Flag it (flagged: true) if it contains ANY of:
1. Explicit sexual content, pornography, erotica, sexually suggestive insults, or sexual violence (rape, gang rape, molestation, sexual assault, non-consensual sex).
2. Any sexual content involving minors.
3. Profanity, slurs, or abusive swearing ("gaali galoch") in English, Hindi, Hinglish, Devanagari, or any language — even if censored, abbreviated, or misspelled.
4. Graphic violence, severe harassment, or threats of real-world harm.

Do NOT flag harmless romance, emotional poetry, mild dramatic fiction, thriller/mystery suspense, or normal everyday words.

Respond ONLY with strict JSON in this exact format:
{"flagged": true/false, "reason": "short reason or empty string"}

USER TEXT:
"""
${clipped}
"""`;

    let res = await callGeminiModel('gemini-2.5-flash', prompt, apiKey);
    if (res.status === 404) {
      res = await callGeminiModel('gemini-2.0-flash', prompt, apiKey);
    }

    if (!res.ok) {
      console.warn('[Gemini Moderation HTTP warning]', res.status);
      return null;
    }

    const data = await res.json();

    // CRITICAL: If Gemini's own safety filter blocked the prompt or response, treat as UNSAFE!
    if (data?.promptFeedback?.blockReason) {
      return blockedResponse(`gemini_block_${data.promptFeedback.blockReason}`);
    }

    const candidate = data?.candidates?.[0];
    if (
      candidate?.finishReason === 'SAFETY' ||
      candidate?.finishReason === 'PROHIBITED_CONTENT' ||
      candidate?.finishReason === 'BLOCKLIST'
    ) {
      return blockedResponse(`gemini_finish_${candidate.finishReason}`);
    }

    const raw = candidate?.content?.parts?.[0]?.text || '';
    if (!raw) return null;

    // Safely extract JSON even if wrapped in markdown fences
    const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(jsonText);

    if (parsed?.flagged === true) {
      return blockedResponse(parsed.reason || 'gemini_moderation');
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
      return blockedResponse(`openai_${triggered.join(',')}`);
    }
    return { flagged: false };
  } catch {
    return { flagged: false };
  }
}

/**
 * Checks EVERY user-generated text input using:
 * 1. Instant local English + Hindi/Hinglish + Devanagari + obfuscation filter
 * 2. Google Gemini API (when GEMINI_API_KEY is set)
 * 3. Optional OpenAI Moderation API (when OPENAI_API_KEY is set)
 */
export async function moderateContent(text, env) {
  const sample = String(text || '').trim();
  if (!sample) return { flagged: false };

  // 1. Instant local blocklist
  const localResult = checkLocalBlocklist(sample);
  if (localResult.flagged) return localResult;

  // 2. Google Gemini moderation (primary AI moderator)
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
