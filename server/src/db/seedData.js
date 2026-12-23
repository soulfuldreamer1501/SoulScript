import bcrypt from 'bcryptjs';

export const SEED_CATEGORIES = [
  { slug: 'romance', name: 'Romance', description: 'Love stories, quiet longing, and unforgettable connections.', color: '#B84A62' },
  { slug: 'horror', name: 'Horror', description: 'Eerie whispers, dark corners, and tales that linger after midnight.', color: '#5C374C' },
  { slug: 'mystery', name: 'Mystery', description: 'Puzzles, hidden motives, and truths buried beneath the surface.', color: '#355070' },
  { slug: 'thriller', name: 'Thriller', description: 'High-stakes tension, sharp twists, and relentless pacing.', color: '#9E2A2B' },
  { slug: 'science-fiction', name: 'Science Fiction', description: 'Speculative futures, distant worlds, and human questions.', color: '#2B6777' },
  { slug: 'fantasy', name: 'Fantasy', description: 'Mythic realms, quiet magic, and journeys beyond the map.', color: '#5B4B8A' },
  { slug: 'adventure', name: 'Adventure', description: 'Wild horizons, daring quests, and stories from the road.', color: '#C26D2E' },
  { slug: 'comedy', name: 'Comedy', description: 'Witty observations, absurd moments, and warm laughter.', color: '#B8860B' },
  { slug: 'personal-experiences', name: 'Personal Experiences', description: 'True reflections, turning points, and honest memories.', color: '#4A7C59' },
  { slug: 'motivation', name: 'Motivation', description: 'Resilience, courage, and words that lift the spirit.', color: '#C25E3A' },
  { slug: 'poetry', name: 'Poetry', description: 'Verse, rhythm, and distillations of feeling.', color: '#6D597A' },
  { slug: 'life-stories', name: 'Life Stories', description: 'Slices of everyday humanity, family, and growth.', color: '#2F5249' },
  { slug: 'others', name: 'Others', description: 'Experimental writing, essays, and stories that defy labels.', color: '#68615B' },
];

export function buildSeedDatabase() {
  const demoPasswordHash = bcrypt.hashSync('StoryPass123!', 10);
  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();

  const users = [
    {
      id: 'u-elena',
      username: 'elena_vance',
      email: 'elena@soulscript.demo',
      password_hash: demoPasswordHash,
      display_name: 'Elena Vance',
      avatar_url: '',
      bio: 'Short fiction writer chasing quiet coastal towns, unanswered letters, and the magic hidden in ordinary afternoons.',
      provider: 'local',
      likes_public: true,
      bookmarks_public: false,
      created_at: daysAgo(120),
      updated_at: daysAgo(10),
    },
    {
      id: 'u-marcus',
      username: 'marcus_chen',
      email: 'marcus@soulscript.demo',
      password_hash: demoPasswordHash,
      display_name: 'Marcus Chen',
      avatar_url: '',
      bio: 'Software engineer by day, speculative fiction and late-night mystery storyteller by candle-lit keyboard.',
      provider: 'local',
      likes_public: false,
      bookmarks_public: false,
      created_at: daysAgo(98),
      updated_at: daysAgo(5),
    },
    {
      id: 'u-aria',
      username: 'aria_solis',
      email: 'aria@soulscript.demo',
      password_hash: demoPasswordHash,
      display_name: 'Aria Solis',
      avatar_url: '',
      bio: 'Poet, tea enthusiast, and collector of small kindnesses. Writing verses about rain, memory, and starting over.',
      provider: 'local',
      likes_public: true,
      bookmarks_public: true,
      created_at: daysAgo(85),
      updated_at: daysAgo(2),
    },
    {
      id: 'u-devon',
      username: 'devon_brooks',
      email: 'devon@soulscript.demo',
      password_hash: demoPasswordHash,
      display_name: 'Devon Brooks',
      avatar_url: '',
      bio: 'Former backpacker turning missed trains, weird roommates, and mountain sunrises into essays and comedy.',
      provider: 'local',
      likes_public: false,
      bookmarks_public: false,
      created_at: daysAgo(70),
      updated_at: daysAgo(12),
    },
    {
      id: 'u-priya',
      username: 'priya_nair',
      email: 'priya@soulscript.demo',
      password_hash: demoPasswordHash,
      display_name: 'Priya Nair',
      avatar_url: '',
      bio: 'Psychological thrillers, folklore horror, and stories about families with one too many locked drawers.',
      provider: 'local',
      likes_public: false,
      bookmarks_public: false,
      created_at: daysAgo(54),
      updated_at: daysAgo(3),
    },
    {
      id: 'u-julian',
      username: 'julian_mercer',
      email: 'julian@soulscript.demo',
      password_hash: demoPasswordHash,
      display_name: 'Julian Mercer',
      avatar_url: '',
      bio: 'Writing honest pieces about grief, ambition, slow mornings, and learning to listen to your own voice.',
      provider: 'local',
      likes_public: true,
      bookmarks_public: false,
      created_at: daysAgo(40),
      updated_at: daysAgo(1),
    },
  ];

  const stories = [
    {
      id: 's-1',
      slug: 'the-bookstore-that-only-opened-when-it-rained',
      author_id: 'u-elena',
      title: 'The Bookstore That Only Opened When It Rained',
      description: 'Every time a thunderstorm rolled into Harborview, a green door appeared between the bakery and the tailor. Inside waited a book for whoever was brave enough to ask.',
      content: `On dry Tuesdays, there was only an ivy-choked brick wall between Miller’s Bakery and the old tailor’s shop. I had walked past it four hundred times without noticing the iron hinges tucked beneath the vines.

Then came the October squall that turned the harbor slate gray and forced me to abandon my umbrella inside out in a gutter. Drenched and out of breath, I ducked under a sudden green awning I didn’t remember existing.

A bell chimed softly as I pushed open the door.

The smell hit me first—cedarwood, damp wool, and the vanilla sweetness of aging paper. Floor-to-ceiling shelves spiraled upward into a warm amber haze, connected by brass ladders that hummed faintly whenever the wind struck the glass skylight.

Behind the counter stood a woman with silver braids and reading glasses perched halfway down her nose. She did not look surprised to see me dripping on her rug.

"Looking for something you forgot, or something you haven’t lost yet?" she asked.

"Just shelter," I laughed, wiping rain from my eyes. "I’m Clara."

"Then take a towel from the radiator and walk the third aisle. The rain usually brings people here for a reason."

I wandered past hand-bound travel journals and novels whose spines bore no titles—only dates and weather reports. On a low oak table in the third aisle sat a single blue clothbound volume. When I lifted it, a folded postcard slipped onto my palm.

It was addressed to my grandfather, written in my grandmother’s unmistakable slanted script, dated six months before they had supposedly met.

My breath caught. "How could this be here?"

The woman appeared quietly beside me, resting her hands on the back of a wooden chair. "Some stories get dropped between seasons. My shop keeps them dry until their rightful readers finally slow down enough to step out of the storm."

"Can I buy it?" I whispered.

"You can’t buy what already belongs to your family," she said with a gentle smile. "Bring it back when you’ve written the final page."

When I stepped outside, the rain had thinned to a silver mist. I turned around to thank her, to ask her name, to promise I’d return.

Between the bakery and the tailor, wet ivy glistened softly against solid red brick.

Only the warm blue weight of the book in my coat pocket convinced me I hadn’t dreamed it—and when I finally opened to the last page that night, someone had left a blank line at the bottom, waiting patiently for my handwriting.`,
      category_slug: 'fantasy',
      status: 'published',
      reading_time: 3,
      views_count: 1420,
      cover_tone: 'violet',
      published_at: daysAgo(2),
      created_at: daysAgo(3),
      updated_at: daysAgo(2),
    },
    {
      id: 's-2',
      slug: 'last-message-from-orbit-station-nine',
      author_id: 'u-marcus',
      title: 'Last Message From Orbit Station Nine',
      description: 'Three months after the crew evacuated, the automated relay above Europa sent down a four-second voice memo—and it sounded like my own voice.',
      content: `Telemetry logs don’t usually keep me awake. For eleven years I’ve watched signal waves curl across dark monitors at Mission Control, sorting solar static from genuine distress calls.

At 02:14 UTC, Station Nine pinged on a decommissioned emergency band.

I assumed it was a capacitor discharge, maybe a stray reflection off Jupiter’s magnetic field. Then the packet resolved into a clean audio file: four seconds long, stamped with my personal authorization hash.

I leaned forward, adjusted my headset, and pressed play.

"Don’t send the salvage crew," my own voice murmured through the hiss. "Leave the airlock sealed. It remembers our names."

The room felt suddenly too cold. I checked the spectrum analyzer twice, waiting for signs of a spoofed signal or an intern’s tasteless prank. Nothing. The Doppler shift matched Station Nine’s decaying orbit to six decimal places.

Worse, the voice sounded older—roughened by recycled air and the quiet panic of someone who had stopped expecting to be believed.

My thumb hovered over the escalation key. Standard protocol demanded I notify the flight director within ninety seconds. Instead, I opened the archived crew manifest and scrolled down to the names of the six engineers who had evacuated ninety-two days ago.

Every single one had returned healthy.

Every single one except a duplicate biometric log buried three layers deep in the station’s diagnostic cache—a shadow entry timestamped for a mission launch scheduled four years in the future.

I played the message one last time. Beneath my warning, almost drowned by the static, came a soft rhythmic knocking against brushed aluminum. Three slow taps. A pause. Three slow taps.

The exact signal my brother and I used to tap through our bedroom wall whenever we couldn’t sleep.

I reached for the microphone, my hand trembling slightly, and began to record a reply.`,
      category_slug: 'science-fiction',
      status: 'published',
      reading_time: 2,
      views_count: 1890,
      cover_tone: 'teal',
      published_at: daysAgo(4),
      created_at: daysAgo(5),
      updated_at: daysAgo(4),
    },
    {
      id: 's-3',
      slug: 'things-i-never-mailed-you',
      author_id: 'u-aria',
      title: 'Things I Never Mailed You',
      description: 'A quiet sequence of poems written on the backs of train tickets, coffee sleeves, and rain-speckled napkins during a winter apart.',
      content: `I.

The kettle still whistles
in the key of your laugh,
three sharp notes
before the kitchen goes quiet.

II.

You taught me to save
the corners of postcards—
where the ink smudges slightly
from a hand moving faster than time.

III.

At Platform Seven,
everyone leans forward toward a city.
I only leaned toward the memory
of your scarf catching the October wind.

IV.

People say distance is measured in miles.
I measure it in songs I pause halfway through
because I don’t want to hear the chorus
without your voice humming slightly off-key.

V.

Spring arrived without asking permission.
It painted the alley behind my window
in stubborn pale yellow.
I bought two mugs anyway.
Some hopes are just good habits.`,
      category_slug: 'poetry',
      status: 'published',
      reading_time: 1,
      views_count: 2340,
      cover_tone: 'lavender',
      published_at: daysAgo(1),
      created_at: daysAgo(2),
      updated_at: daysAgo(1),
    },
    {
      id: 's-4',
      slug: 'the-woman-on-the-third-stair',
      author_id: 'u-priya',
      title: 'The Woman on the Third Stair',
      description: 'When we bought the Victorian townhouse on Elm Street, the inspector said the creaking staircase was just old oak. He never mentioned it only creaked upward.',
      content: `Every old house has a voice. My grandmother taught me that when I was little: listen long enough and you’ll know whether the walls are settling or remembering.

In the house on Elm Street, the third stair from the landing creaked every night at precisely 11:47 PM.

Never downward. Only up.

For the first week, my husband Sam joked about drafts and thermal expansion. He even placed a level on the riser and declared the timber honest. Then came the Friday night he worked late at the hospital and I stayed downstairs reading by the fireplace.

At 11:45, the house went completely still. Even the refrigerator stopped humming.

At 11:47, the third stair groaned under something light, careful, and deliberate.

I froze, watching the empty wooden banister from the edge of the sofa. Dust motes hung motionless in the hall light. There was no second step. Just a long, patient breath of silence—as though whatever stood there had paused to listen to my heartbeat.

When I finally climbed the stairs an hour later with a kitchen knife tucked awkwardly behind my phone, I stepped carefully over the third plank.

Only then did I notice the faint dusting of dry river silt pressed into the corner beside the molding. Two small bare footprints, pointing straight toward the guest room door.

I didn’t sleep in the house that night. I drove to Sam’s hospital parking lot and waited for sunrise.

The next afternoon, out of a foolish need to prove myself wrong, I peeled back the loose baseboard along the third stair. Inside sat a rusted biscuit tin tied with faded red twine, holding a single brass key and a Polaroid of a young woman standing on our porch—holding the exact same knife I’d carried up the stairs.`,
      category_slug: 'horror',
      status: 'published',
      reading_time: 2,
      views_count: 1620,
      cover_tone: 'plum',
      published_at: daysAgo(5),
      created_at: daysAgo(6),
      updated_at: daysAgo(5),
    },
    {
      id: 's-5',
      slug: 'two-umbrellas-one-bus-stop',
      author_id: 'u-elena',
      title: 'Two Umbrellas, One Bus Stop',
      description: 'They had shared the same 7:42 AM commute for nine months without saying more than "Morning"—until the day neither of them got on the bus.',
      content: `By month six, Daniel knew three immutable facts about the woman in the mustard raincoat: she always carried a paperback folded to the exact halfway mark, she drank black coffee only on Mondays, and she smiled at stray dogs with the seriousness of a diplomat.

She knew two things about him: he hummed Debussy when the bus was late, and he always gave up the dry corner of the shelter whenever the wind blew sideways.

On the first Thursday of April, the 7:42 arrived splashed in mud and completely packed.

Daniel glanced at the jammed doors, then at the woman beside him. "I think the universe is voting for coffee instead."

She blinked, surprised by the sound of his full sentence, and a bright laugh slipped out before she could catch it. "There’s a bakery on Fourth that opens early. Terrible lighting, incredible cinnamon rolls."

"Terrible lighting builds character," Daniel said.

They walked four blocks under one ridiculously small black umbrella while her yellow one stayed tucked neatly beneath her arm. Neither of them mentioned it.

Over chipped ceramic mugs and warm sugar frosting, they traded the small, unpolished truths people usually save for third or fourth dinners: his failed attempt at learning pottery, her secret fear of revolving doors, the book she’d reread every winter since college.

When the rain finally cleared at nine, the bus stop across the street looked almost unrecognizable—just a slab of damp concrete and a timetable flapping in the breeze.

"Same time tomorrow?" she asked, slipping her hands into her pockets.

"I might miss the bus on purpose," Daniel admitted.

"Good," she smiled. "I’ll bring a bigger umbrella."`,
      category_slug: 'romance',
      status: 'published',
      reading_time: 2,
      views_count: 2150,
      cover_tone: 'rose',
      published_at: daysAgo(3),
      created_at: daysAgo(4),
      updated_at: daysAgo(3),
    },
    {
      id: 's-6',
      slug: 'how-i-accidentally-became-a-wedding-dj',
      author_id: 'u-devon',
      title: 'How I Accidentally Became a Wedding DJ in Lisbon',
      description: 'All I wanted was a quiet pastel de nata and a cheap hostel bed. Two hours later I was cueing ABBA in front of eighty ecstatic strangers.',
      content: `My travel rule has always been simple: never nod enthusiastically when you only understand forty percent of the question.

Naturally, I broke it in Alfama.

I was sitting at a tiny outdoor café trying to decode a bus schedule when a man in a burgundy velvet jacket sprinted up, wiped his brow, and asked if I knew "how to connect Bluetooth and keep people happy." Thinking he was a confused tourist asking about a speaker, I smiled, gave him a confident thumbs-up, and said, "Sure, man!"

He kissed both my cheeks, handed me a glass of sparkling wine, and pulled me into a courtyard strung with fairy lights.

Five minutes later I realized two crucial details. First, this was not a café. Second, the actual DJ had gotten trapped in a broken elevator across the river, and the bride’s uncle had just introduced me as "our cousin from London who spins classics."

I am from Ohio. My musical experience consists entirely of arguing about road-trip playlists.

Still, eighty expectant faces turned toward a folding table holding one trembling laptop and a Spotify queue that ended on a German ambient techno track.

So I did the only honorable thing: I played Dancing Queen at full volume, yelled "For the happy couple!" in terrible Portuguese, and prayed.

The courtyard erupted. Grandmothers formed a conga line. A waiter handed me a plate of grilled sardines like I was royalty. For three glorious hours, I read the room, transitioned shamelessly between disco and 90s pop, and never once let the dance floor cool down.

When the real DJ finally arrived covered in sweat at midnight, the bride hugged me so hard my glasses bent, slipped fifty euros into my shirt pocket, and invited me to her sister’s baptism.

I never did find the bus to Sintra. Best detour of my life.`,
      category_slug: 'comedy',
      status: 'published',
      reading_time: 2,
      views_count: 1340,
      cover_tone: 'gold',
      published_at: daysAgo(6),
      created_at: daysAgo(7),
      updated_at: daysAgo(6),
    },
    {
      id: 's-7',
      slug: 'the-clockmakers-missing-thursday',
      author_id: 'u-marcus',
      title: 'The Clockmaker’s Missing Thursday',
      description: 'Arthur Bell left a sealed envelope for Detective Lin before disappearing from a locked workshop where every clock had stopped at a different minute.',
      content: `Detective Maya Lin hated locked-room cases. Not because they were impossible, but because people always wasted an hour marveling at the trick instead of asking who wanted the door closed.

Arthur Bell’s repair shop smelled of brass oil and lemon polish. Forty-two antique clocks lined the walls—not one of them ticking.

"Look at the faces," her partner murmured. "Every single one stopped at a different hour."

Maya pulled on her gloves and stepped closer to the workbench. Between a magnifying loupe and a tiny saucer of gears lay a cream envelope addressed neatly in fountain pen: *For the detective who checks the calendar first.*

She slit the wax seal carefully.

Inside was a single page torn from Arthur’s ledger—Wednesday’s entries, Friday’s entries, and a razor-clean gap where Thursday should have been.

"The neighbors say they saw him locking up at six," her partner said. "Nobody heard a struggle."

"Of course they didn’t," Maya replied, pointing toward the tall grandfather clock in the corner. Its pendulum was pinned behind the wood with a sliver of blue silk. "That clock wasn’t broken. Someone borrowed its chime."

She opened the ledger again and held the edge beneath the desk lamp. Faint indentations pressed through the paper from the missing Thursday sheet—a phone number, a train platform, and a single word underlined twice: *Harbor.*

Arthur Bell hadn’t been taken. He had staged a silence loud enough to buy himself twelve hours—and left a trail that only someone patient enough to look closely would ever follow.`,
      category_slug: 'mystery',
      status: 'published',
      reading_time: 2,
      views_count: 980,
      cover_tone: 'indigo',
      published_at: daysAgo(7),
      created_at: daysAgo(8),
      updated_at: daysAgo(7),
    },
    {
      id: 's-8',
      slug: 'learning-to-start-before-you-feel-ready',
      author_id: 'u-julian',
      title: 'Learning to Start Before You Feel Ready',
      description: 'Waiting for confidence kept me quiet for five years. Here is what shifted the afternoon I finally hit publish on an imperfect draft.',
      content: `For years, I treated readiness like a permission slip that would eventually slide under my door.

Once I read enough craft books. Once my outline had no weak joints. Once I stopped sounding like someone still figuring things out.

Then one rainy Sunday I opened a folder named "Someday" and counted thirty-eight unfinished beginnings. Good ideas, honest memories, sharp opening paragraphs—all frozen in amber because I was terrified of letting them exist imperfectly.

Readiness, I realized, isn’t a feeling that arrives before the work. It’s a quiet side effect of doing the work anyway.

So I picked the smallest, most vulnerable piece in that folder, fixed only the typos, and hit publish before my inner critic could draft a counterargument.

Nothing exploded. No tribunal convened. Instead, a stranger from half a world away left a three-sentence comment saying my story reminded them of their late father.

That single note taught me more than five years of polishing in secret ever could.

If you’re sitting on a draft tonight wondering whether it’s good enough—write one more honest sentence, take a breath, and share it. The world doesn’t need perfection from you. It just needs your voice.`,
      category_slug: 'motivation',
      status: 'published',
      reading_time: 2,
      views_count: 1510,
      cover_tone: 'amber',
      published_at: hoursAgo(14),
      created_at: hoursAgo(18),
      updated_at: hoursAgo(14),
    },
    {
      id: 's-9',
      slug: 'the-night-ferry-to-kuroshima',
      author_id: 'u-devon',
      title: 'The Night Ferry to Kuroshima',
      description: 'Two fishermen, a thermos of roasted green tea, and a lantern-lit crossing through thick sea fog taught me how small hurry really is.',
      content: `By the time I reached the dock, the last passenger boat had already vanished into a wall of white fog. Only a weathered wooden ferry remained, its yellow deck bulb swinging slowly above coils of wet rope.

The captain looked at my muddy boots and oversized pack, then gestured aboard without a word.

Out on the water, the city disappeared behind us in less than two minutes. No skyline, no traffic hum—only the gentle throb of the diesel engine and the soft slap of dark tide against the hull.

Halfway across, the captain’s son poured steaming roasted tea into three tin cups. It tasted earthy and smoky, warming my fingers straight through.

"You always travel this fast?" the captain asked gently.

"I thought I was being slow," I admitted.

He laughed softly, pointing off the bow where a faint lighthouse beam rotated through the mist. "Your shoulders are still at the airport."

When the timber pier finally emerged through the haze, my chest felt lighter than it had in months. I walked into the island village slowly, letting the smell of cedar and salt air catch up with me.`,
      category_slug: 'adventure',
      status: 'published',
      reading_time: 2,
      views_count: 740,
      cover_tone: 'ochre',
      published_at: daysAgo(9),
      created_at: daysAgo(10),
      updated_at: daysAgo(9),
    },
    {
      id: 's-10',
      slug: 'my-fathers-yellow-notebook',
      author_id: 'u-julian',
      title: 'My Father’s Yellow Notebook',
      description: 'After clearing out the garage, I found a spiral notebook filled with every recipe I loved as a kid—and tiny notes about who was laughing at the table.',
      content: `My father never wrote letters, kept a diary, or said much when emotions ran heavy. If he cared about you, he sharpened your pencils, checked your tire pressure, and put extra cardamom in the Sunday chai.

Two months after his funeral, while sorting dusty paint cans in the garage, I found a bent yellow spiral notebook wedged inside his toolbox.

I expected plumbing measurements or grocery lists.

Instead, every page held a recipe written in tight, neat block letters: *Lemon rice. Dal tadka. Cinnamon toast for rainy exams.*

Beside each ingredient list, tucked in the narrow right margin, were tiny dated observations:

*Oct 14 — Julian asked for seconds before taking his shoes off.*
*Jan 3 — Burned the edges slightly. Still told me it was the best batch.*
*May 22 — Last dinner before he moved to the dorms. Kept the leftovers in the fridge for a week just in case.*

I sat on the cold garage floor for nearly an hour, hugging that battered notebook to my chest, finally realizing my father had been writing love letters our entire lives—I just hadn’t recognized the language until now.`,
      category_slug: 'life-stories',
      status: 'published',
      reading_time: 2,
      views_count: 1980,
      cover_tone: 'forest',
      published_at: daysAgo(8),
      created_at: daysAgo(9),
      updated_at: daysAgo(8),
    },
    {
      id: 's-11',
      slug: 'sixty-seconds-before-the-safe-opened',
      author_id: 'u-priya',
      title: 'Sixty Seconds Before the Safe Opened',
      description: 'The heist was clean, silent, and timed to the heartbeat—until Nadia noticed the security guard was wearing her brother’s watch.',
      content: `Nadia counted breaths instead of seconds. One inhale, four clicks of the dial. One exhale, steady the wrist.

The penthouse vault was supposed to be empty of guards between 1:00 and 1:12 AM. Her earpiece crackled once with Marcus’s calm confirmation: *Hallway clear. You have three minutes.*

The brass tumbler gave a soft, satisfying clunk.

Just as Nadia swung the steel door open two inches, a beam of warm flashlight bounced off the polished marble behind her.

She froze—hand still braced on the cold iron edge.

"Don’t turn around," a tired voice said. "Just tell me why you broke into an empty room."

Nadia slowly lifted her chin, catching the man’s reflection in the brushed steel wall of the safe. Broad shoulders, graying hair, and on his left wrist: a scratched silver chronograph with a tiny cracked bezel—the exact watch she had pawned six years ago to pay for her brother’s hospital bill.

Her pulse roared in her ears.

"Where did you get that?" she whispered.

Silence stretched thick across the penthouse. The flashlight dipped an inch.

"Turn around slowly, Nadia," the guard breathed. "I’ve been waiting two years for you to take this job."`,
      category_slug: 'thriller',
      status: 'published',
      reading_time: 2,
      views_count: 1120,
      cover_tone: 'crimson',
      published_at: daysAgo(11),
      created_at: daysAgo(12),
      updated_at: daysAgo(11),
    },
    {
      id: 's-12',
      slug: 'the-year-i-stopped-saying-maybe',
      author_id: 'u-aria',
      title: 'The Year I Stopped Saying Maybe',
      description: 'One tiny word had quietly turned my twenties into a waiting room. Replacing it with clear yeses and honest nos changed everything.',
      content: `I used to think "maybe" was the polite cushion that protected everyone’s feelings.

"Maybe I’ll come to the dinner."
"Maybe I’ll apply next spring."
"Maybe I’ll finish that novel once work calms down."

In truth, "maybe" wasn’t kindness. It was fear wearing a velvet coat—keeping every door cracked an inch so I never had to step boldly through any of them.

On New Year’s morning, I wrote one rule on a sticky note above my desk: *No more maybes.*

The first month felt terrifyingly sharp. I turned down three invitations I had no energy for, and felt guilty for twelve minutes before realizing how deeply my friends appreciated honesty over last-minute cancellations. I said an unmistakable *yes* to a Thursday writing circle, even though my hands shook during the first critique.

By October, my calendar had fewer appointments—and every single one meant something.

Clarity didn’t shrink my world. It handed it back to me.`,
      category_slug: 'personal-experiences',
      status: 'published',
      reading_time: 2,
      views_count: 890,
      cover_tone: 'sage',
      published_at: daysAgo(13),
      created_at: daysAgo(14),
      updated_at: daysAgo(13),
    },
    {
      id: 's-13',
      slug: 'notes-on-collecting-forgotten-postcards',
      author_id: 'u-elena',
      title: 'Notes on Collecting Forgotten Postcards',
      description: 'An essay on flea markets, faded ink, and the strange intimacy of reading a stranger’s five-word wish from fifty years ago.',
      content: `Every flea market has a cardboard shoebox tucked near the back of someone’s booth—filled with vintage postcards sold for a dollar a piece.

I always end up kneeling beside that box.

Most carry predictable lines about sunny weather and crowded beaches. Every so often, though, a single card stops your breath: *Saw the blue coat you wanted. Wish you had come.*

There is no return address, no postscript, no neat resolution. Just a tiny slice of human tenderness that outlived the ink and the paper it rested on.

Perhaps that is why we write stories at all—to slip a postcard into the hands of a stranger and say: *I was here, I felt this too, and you aren’t alone in the quiet.*`,
      category_slug: 'others',
      status: 'published',
      reading_time: 1,
      views_count: 520,
      cover_tone: 'stone',
      published_at: daysAgo(15),
      created_at: daysAgo(16),
      updated_at: daysAgo(15),
    },
  ];

  const storyTags = [
    { story_id: 's-1', tag: 'magic-realism' },
    { story_id: 's-1', tag: 'bookstore' },
    { story_id: 's-1', tag: 'rain' },
    { story_id: 's-2', tag: 'space' },
    { story_id: 's-2', tag: 'time-loop' },
    { story_id: 's-2', tag: 'suspense' },
    { story_id: 's-3', tag: 'verse' },
    { story_id: 's-3', tag: 'longing' },
    { story_id: 's-3', tag: 'winter' },
    { story_id: 's-4', tag: 'haunted-house' },
    { story_id: 's-4', tag: 'ghost-story' },
    { story_id: 's-4', tag: 'midnight' },
    { story_id: 's-5', tag: 'meet-cute' },
    { story_id: 's-5', tag: 'slow-burn' },
    { story_id: 's-5', tag: 'rain' },
    { story_id: 's-6', tag: 'travel' },
    { story_id: 's-6', tag: 'lisbon' },
    { story_id: 's-6', tag: 'misadventure' },
    { story_id: 's-7', tag: 'detective' },
    { story_id: 's-7', tag: 'locked-room' },
    { story_id: 's-8', tag: 'creativity' },
    { story_id: 's-8', tag: 'writing' },
    { story_id: 's-9', tag: 'japan' },
    { story_id: 's-9', tag: 'slow-travel' },
    { story_id: 's-10', tag: 'family' },
    { story_id: 's-10', tag: 'memory' },
    { story_id: 's-11', tag: 'heist' },
    { story_id: 's-11', tag: 'twist' },
    { story_id: 's-12', tag: 'growth' },
    { story_id: 's-12', tag: 'honesty' },
    { story_id: 's-13', tag: 'essay' },
    { story_id: 's-13', tag: 'nostalgia' },
  ];

  const comments = [
    {
      id: 'c-1',
      story_id: 's-1',
      author_id: 'u-aria',
      parent_id: null,
      body: 'The image of brass ladders humming in the wind gave me chills. I would happily live inside this bookstore.',
      created_at: daysAgo(1),
      updated_at: daysAgo(1),
    },
    {
      id: 'c-2',
      story_id: 's-1',
      author_id: 'u-elena',
      parent_id: 'c-1',
      body: 'Thank you so much, Aria! I wrote the first draft during a thunderstorm and just let the rain decide where the door opened.',
      created_at: hoursAgo(20),
      updated_at: hoursAgo(20),
    },
    {
      id: 'c-3',
      story_id: 's-2',
      author_id: 'u-priya',
      parent_id: null,
      body: 'That tapping callback at the end was brutal in the best way. Please tell me there is a part two!',
      created_at: daysAgo(3),
      updated_at: daysAgo(3),
    },
    {
      id: 'c-4',
      story_id: 's-3',
      author_id: 'u-julian',
      parent_id: null,
      body: '"Some hopes are just good habits." Keeping that line tucked in my notebook all week.',
      created_at: hoursAgo(12),
      updated_at: hoursAgo(12),
    },
    {
      id: 'c-5',
      story_id: 's-5',
      author_id: 'u-devon',
      parent_id: null,
      body: 'I’m grinning like an idiot over a fictional cinnamon roll. Lovely pacing.',
      created_at: daysAgo(2),
      updated_at: daysAgo(2),
    },
    {
      id: 'c-6',
      story_id: 's-10',
      author_id: 'u-elena',
      parent_id: null,
      body: 'I actually teared up at the margin note about the leftovers. Such a tender piece of writing.',
      created_at: daysAgo(6),
      updated_at: daysAgo(6),
    },
  ];

  const likes = [
    { user_id: 'u-marcus', story_id: 's-1', created_at: daysAgo(1) },
    { user_id: 'u-aria', story_id: 's-1', created_at: daysAgo(1) },
    { user_id: 'u-devon', story_id: 's-1', created_at: daysAgo(1) },
    { user_id: 'u-julian', story_id: 's-1', created_at: hoursAgo(15) },
    { user_id: 'u-elena', story_id: 's-2', created_at: daysAgo(3) },
    { user_id: 'u-priya', story_id: 's-2', created_at: daysAgo(3) },
    { user_id: 'u-julian', story_id: 's-2', created_at: daysAgo(2) },
    { user_id: 'u-elena', story_id: 's-3', created_at: hoursAgo(18) },
    { user_id: 'u-marcus', story_id: 's-3', created_at: hoursAgo(16) },
    { user_id: 'u-priya', story_id: 's-3', created_at: hoursAgo(10) },
    { user_id: 'u-devon', story_id: 's-3', created_at: hoursAgo(8) },
    { user_id: 'u-julian', story_id: 's-3', created_at: hoursAgo(6) },
    { user_id: 'u-marcus', story_id: 's-4', created_at: daysAgo(4) },
    { user_id: 'u-devon', story_id: 's-4', created_at: daysAgo(3) },
    { user_id: 'u-aria', story_id: 's-5', created_at: daysAgo(2) },
    { user_id: 'u-devon', story_id: 's-5', created_at: daysAgo(2) },
    { user_id: 'u-julian', story_id: 's-5', created_at: daysAgo(1) },
    { user_id: 'u-elena', story_id: 's-6', created_at: daysAgo(5) },
    { user_id: 'u-marcus', story_id: 's-6', created_at: daysAgo(4) },
    { user_id: 'u-elena', story_id: 's-8', created_at: hoursAgo(10) },
    { user_id: 'u-aria', story_id: 's-8', created_at: hoursAgo(8) },
    { user_id: 'u-elena', story_id: 's-10', created_at: daysAgo(7) },
    { user_id: 'u-aria', story_id: 's-10', created_at: daysAgo(6) },
    { user_id: 'u-priya', story_id: 's-10', created_at: daysAgo(5) },
    { user_id: 'u-marcus', story_id: 's-11', created_at: daysAgo(9) },
  ];

  const followers = [
    { follower_id: 'u-marcus', following_id: 'u-elena', created_at: daysAgo(50) },
    { follower_id: 'u-aria', following_id: 'u-elena', created_at: daysAgo(45) },
    { follower_id: 'u-devon', following_id: 'u-elena', created_at: daysAgo(30) },
    { follower_id: 'u-julian', following_id: 'u-elena', created_at: daysAgo(20) },
    { follower_id: 'u-elena', following_id: 'u-aria', created_at: daysAgo(40) },
    { follower_id: 'u-julian', following_id: 'u-aria', created_at: daysAgo(25) },
    { follower_id: 'u-priya', following_id: 'u-aria', created_at: daysAgo(15) },
    { follower_id: 'u-elena', following_id: 'u-marcus', created_at: daysAgo(38) },
    { follower_id: 'u-priya', following_id: 'u-marcus', created_at: daysAgo(22) },
    { follower_id: 'u-aria', following_id: 'u-julian', created_at: daysAgo(18) },
    { follower_id: 'u-devon', following_id: 'u-priya', created_at: daysAgo(12) },
    { follower_id: 'u-marcus', following_id: 'u-devon', created_at: daysAgo(10) },
  ];

  const bookmarks = [
    { user_id: 'u-aria', story_id: 's-1', created_at: daysAgo(1) },
    { user_id: 'u-aria', story_id: 's-10', created_at: daysAgo(5) },
    { user_id: 'u-elena', story_id: 's-3', created_at: hoursAgo(14) },
    { user_id: 'u-julian', story_id: 's-2', created_at: daysAgo(2) },
  ];

  return {
    users,
    categories: SEED_CATEGORIES,
    stories,
    storyTags,
    comments,
    likes,
    followers,
    bookmarks,
  };
}
