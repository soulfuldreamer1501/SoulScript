import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const correctionSchema = z.object({
  text: z.string().trim().min(1, 'Write something before checking grammar.').max(12000, 'Story text is too long for a grammar check.'),
});

async function callGemini(model, text) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
  const prompt = `Correct grammar, spelling, punctuation, capitalization, and sentence flow in the story text below.

Preserve the author's meaning, voice, tone, paragraph breaks, names, and any intentionally poetic or fictional language.
Do not add comments, explanations, headings, or markdown.
Return only the corrected story text.

STORY TEXT:
"""
${text}
"""`;

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 16000,
      },
    }),
  });
}

router.post('/correct', requireAuth, async (req, res, next) => {
  if (!env.geminiApiKey) {
    return res.status(503).json({
      error: 'Gemini grammar correction is not configured. Please set GEMINI_API_KEY on the server.',
    });
  }

  const parsed = correctionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  try {
    let response = await callGemini(env.geminiModel, parsed.data.text);
    if (response.status === 404) {
      response = await callGemini('gemini-2.0-flash', parsed.data.text);
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('[Gemini grammar correction failed]', response.status, detail.slice(0, 500));
      return res.status(502).json({ error: 'Gemini could not correct the text right now. Please try again.' });
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason === 'SAFETY' || !candidate?.content?.parts) {
      return res.status(422).json({ error: 'Gemini could not process this text safely. Please revise it and try again.' });
    }

    let correctedText = candidate.content.parts
      .map((part) => part.text || '')
      .join('')
      .trim();

    if (correctedText.startsWith('```')) {
      correctedText = correctedText
        .replace(/^```(?:text|markdown)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();
    }

    if (!correctedText) {
      return res.status(502).json({ error: 'Gemini returned an empty correction. Please try again.' });
    }

    return res.json({ correctedText });
  } catch (err) {
    return next(err);
  }
});

export default router;
