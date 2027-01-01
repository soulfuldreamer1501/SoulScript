export const DAILY_WRITING_PROMPTS = [
  {
    title: 'Morning Spark',
    body: 'A single honest sentence is a great start. What’s on your mind today?',
  },
  {
    title: 'Capture a Moment',
    body: 'Write about a small detail you noticed today that almost slipped away.',
  },
  {
    title: 'Your Voice Matters',
    body: 'No one else sees the world quite like you. Share a quick story or voice note.',
  },
  {
    title: 'Evening Reflection',
    body: 'Before the day ends, put one memory or feeling into words on SoulScript.',
  },
  {
    title: 'Just Two Minutes',
    body: 'Start with a messy paragraph—you can polish it later. Open your notebook.',
  },
  {
    title: 'Story Seed',
    body: 'Think of a place that still makes you smile. Describe it in three lines.',
  },
  {
    title: 'Unspoken Words',
    body: 'Write a letter you never sent. Some of the best stories begin there.',
  },
  {
    title: 'Keep the Streak Alive',
    body: 'Great writers show up even for a few lines. Drop a thought before bed.',
  },
  {
    title: 'Try a Voice Note',
    body: 'Too tired to type? Record a quick spoken idea and attach it to a draft.',
  },
  {
    title: 'A Quiet Memory',
    body: 'What song, smell, or rainy afternoon still takes you back in time?',
  },
  {
    title: 'Tiny Fiction',
    body: 'Begin a story with: “I didn’t expect to find it waiting by the door…”',
  },
  {
    title: 'Share Your Lesson',
    body: 'Write down one truth you learned the hard way—someone else needs to read it.',
  },
  {
    title: 'Pause & Reflect',
    body: 'Take a breath and ask yourself: what surprised me most this week?',
  },
  {
    title: 'Golden Hour Prompt',
    body: 'If today were a chapter title, what would you call it?',
  },
  {
    title: 'Honest & Simple',
    body: 'You don’t need fancy words. Just write what feels real right now.',
  },
  {
    title: 'A Character in Mind',
    body: 'Describe someone you met briefly who left a lasting impression.',
  },
  {
    title: 'Mid-Week Check-In',
    body: 'Your future self will love reading how you felt right now. Write it down.',
  },
  {
    title: 'From Draft to Done',
    body: 'Have a half-finished draft waiting? Spend five minutes giving it a voice.',
  },
  {
    title: 'Unexpected Joy',
    body: 'Write about a tiny moment that made your day unexpectedly lighter.',
  },
  {
    title: 'Night Owl Thoughts',
    body: 'Late thoughts make unforgettable stories. Capture one before it fades.',
  },
  {
    title: 'One True Thing',
    body: 'Start a poem or story with the truest sentence you know today.',
  },
  {
    title: 'Behind the Scenes',
    body: 'What’s a quiet dream you haven’t told anyone about yet? Write about it.',
  },
  {
    title: 'A Fresh Page',
    body: 'Every blank page is an invitation, not a test. Come write something short.',
  },
  {
    title: 'Speak It, Save It',
    body: 'Capture a fleeting thought with the mic button while it’s still fresh.',
  },
];

// Deterministic-per-day picker for the in-app bell prompt banner
export function getDailyPrompt(date = new Date()) {
  const dayIndex = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
  return DAILY_WRITING_PROMPTS[dayIndex % DAILY_WRITING_PROMPTS.length];
}

// Shuffle helper for scheduling varied daily notifications
export function pickShuffledPrompts(count) {
  const pool = [...DAILY_WRITING_PROMPTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(pool[i % pool.length]);
  }
  return result;
}
