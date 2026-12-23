import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { buildSeedDatabase } from './seedData.js';

if (!env.supabaseUrl || !env.supabaseServiceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env');
  process.exit(1);
}

const supabase = createClient(env.supabaseUrl, env.supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Valid deterministic UUIDs so re-running this script is safe & idempotent
const USER_IDS = {
  'u-elena': '11111111-1111-4111-8111-111111111101',
  'u-marcus': '11111111-1111-4111-8111-111111111102',
  'u-aria': '11111111-1111-4111-8111-111111111103',
  'u-julian': '11111111-1111-4111-8111-111111111104',
};

const SELECTED_STORIES = new Map([
  ['s-1', '22222222-2222-4222-8222-222222222201'], // Fantasy
  ['s-2', '22222222-2222-4222-8222-222222222202'], // Sci-Fi
  ['s-3', '22222222-2222-4222-8222-222222222203'], // Poetry
  ['s-5', '22222222-2222-4222-8222-222222222204'], // Romance
  ['s-8', '22222222-2222-4222-8222-222222222205'], // Motivation
  ['s-10', '22222222-2222-4222-8222-222222222206'], // Life Stories
]);

async function run() {
  const seed = buildSeedDatabase();

  // 1. Insert showcase authors with password_hash = null (cannot log in!)
  const users = seed.users
    .filter((u) => USER_IDS[u.id])
    .map((u) => ({
      id: USER_IDS[u.id],
      username: u.username,
      email: `${u.username}@editorial.soulscript.local`,
      password_hash: null, // strictly non-loginable showcase profile
      display_name: u.display_name,
      avatar_url: u.avatar_url || '',
      bio: u.bio || '',
      provider: 'local',
      likes_public: false,
      bookmarks_public: false,
      created_at: u.created_at,
      updated_at: u.updated_at,
    }));

  const { error: userErr } = await supabase.from('users').upsert(users, { onConflict: 'id' });
  if (userErr) throw new Error(`Users seed failed: ${userErr.message}`);

  // 2. Insert 6 curated homepage stories
  const stories = seed.stories
    .filter((s) => SELECTED_STORIES.has(s.id) && USER_IDS[s.author_id])
    .map((s) => ({
      id: SELECTED_STORIES.get(s.id),
      slug: s.slug,
      author_id: USER_IDS[s.author_id],
      title: s.title,
      description: s.description,
      content: s.content,
      category_slug: s.category_slug,
      status: 'published',
      reading_time: s.reading_time,
      views_count: s.views_count,
      cover_tone: s.cover_tone,
      published_at: s.published_at,
      created_at: s.created_at,
      updated_at: s.updated_at,
    }));

  const { error: storyErr } = await supabase.from('stories').upsert(stories, { onConflict: 'id' });
  if (storyErr) throw new Error(`Stories seed failed: ${storyErr.message}`);

  // 3. Insert tags for those stories
  const tags = seed.storyTags
    .filter((t) => SELECTED_STORIES.has(t.story_id))
    .map((t) => ({
      story_id: SELECTED_STORIES.get(t.story_id),
      tag: t.tag,
    }));

  const { error: tagErr } = await supabase
    .from('story_tags')
    .upsert(tags, { onConflict: 'story_id,tag' });
  if (tagErr) throw new Error(`Tags seed failed: ${tagErr.message}`);

  // 4. Insert light engagement (likes) among showcase authors so counts look natural
  const likes = seed.likes
    .filter((l) => USER_IDS[l.user_id] && SELECTED_STORIES.has(l.story_id))
    .map((l) => ({
      user_id: USER_IDS[l.user_id],
      story_id: SELECTED_STORIES.get(l.story_id),
      created_at: l.created_at,
    }));

  if (likes.length > 0) {
    const { error: likeErr } = await supabase
      .from('likes')
      .upsert(likes, { onConflict: 'user_id,story_id' });
    if (likeErr) throw new Error(`Likes seed failed: ${likeErr.message}`);
  }

  console.log(
    `Seeded Supabase showcase: ${users.length} non-login authors, ${stories.length} stories, ${tags.length} tags, ${likes.length} likes.`
  );
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
