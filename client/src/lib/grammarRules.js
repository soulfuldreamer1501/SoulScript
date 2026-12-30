/**
 * Instant, zero-latency, 100% offline rule-based grammar, spelling,
 * punctuation, and capitalization checker for SoulScript writers.
 * Runs locally in <5ms with no API calls, no network delay, and no quota limits.
 */

const WORD_FIXES = new Map([
  // Common contractions missing apostrophes
  ['dont', "don't"],
  ['cant', "can't"],
  ['wont', "won't"],
  ['didnt', "didn't"],
  ['doesnt', "doesn't"],
  ['isnt', "isn't"],
  ['arent', "aren't"],
  ['wasnt', "wasn't"],
  ['werent', "weren't"],
  ['havent', "haven't"],
  ['hasnt', "hasn't"],
  ['hadnt', "hadn't"],
  ['wouldnt', "wouldn't"],
  ['couldnt', "couldn't"],
  ['shouldnt', "shouldn't"],
  ['mightnt', "mightn't"],
  ['mustnt', "mustn't"],
  ['youre', "you're"],
  ['youve', "you've"],
  ['youll', "you'll"],
  ['theyre', "they're"],
  ['theyve', "they've"],
  ['theyll', "they'll"],
  ['weve', "we've"],
  ['im', "I'm"],
  ['ive', "I've"],
  ['thats', "that's"],
  ['whats', "what's"],
  ['wheres', "where's"],
  ['theres', "there's"],
  ['heres', "here's"],
  ['aint', "ain't"],

  // High-frequency spelling mistakes
  ['teh', 'the'],
  ['hte', 'the'],
  ['adn', 'and'],
  ['nad', 'and'],
  ['taht', 'that'],
  ['wiht', 'with'],
  ['wtih', 'with'],
  ['waht', 'what'],
  ['wen', 'when'],
  ['wich', 'which'],
  ['whcih', 'which'],
  ['becuase', 'because'],
  ['beacuse', 'because'],
  ['recieve', 'receive'],
  ['recieved', 'received'],
  ['beleive', 'believe'],
  ['beleived', 'believed'],
  ['seperate', 'separate'],
  ['definately', 'definitely'],
  ['definatly', 'definitely'],
  ['definitly', 'definitely'],
  ['occured', 'occurred'],
  ['occurrance', 'occurrence'],
  ['untill', 'until'],
  ['thier', 'their'],
  ['freind', 'friend'],
  ['freinds', 'friends'],
  ['tommorow', 'tomorrow'],
  ['tommorrow', 'tomorrow'],
  ['accomodate', 'accommodate'],
  ['goverment', 'government'],
  ['buisness', 'business'],
  ['enviroment', 'environment'],
  ['adress', 'address'],
  ['realy', 'really'],
  ['realise', 'realize'],
  ['beautifull', 'beautiful'],
  ['beatiful', 'beautiful'],
  ['alot', 'a lot'],
  ['wierd', 'weird'],
  ['truely', 'truly'],
  ['arguement', 'argument'],
  ['begining', 'beginning'],
  ['calender', 'calendar'],
  ['commited', 'committed'],
  ['existance', 'existence'],
  ['foriegn', 'foreign'],
  ['grammer', 'grammar'],
  ['happend', 'happened'],
  ['happned', 'happened'],
  ['knowlege', 'knowledge'],
  ['neccessary', 'necessary'],
  ['necesary', 'necessary'],
  ['noticable', 'noticeable'],
  ['ocasion', 'occasion'],
  ['posession', 'possession'],
  ['privilage', 'privilege'],
  ['publically', 'publicly'],
  ['recomend', 'recommend'],
  ['reccomend', 'recommend'],
  ['refered', 'referred'],
  ['rythm', 'rhythm'],
  ['sucess', 'success'],
  ['succesful', 'successful'],
  ['suprise', 'surprise'],
  ['suprised', 'surprised'],
  ['writting', 'writing'],
  ['writting', 'writing'],
  ['diffrent', 'different'],
  ['differnt', 'different'],
  ['importnat', 'important'],
  ['imporant', 'important'],
  ['intresting', 'interesting'],
  ['remeber', 'remember'],
  ['rember', 'remember'],
  ['toghether', 'together'],
  ['togehter', 'together'],
  ['thru', 'through'],
  ['throgh', 'through'],
  ['tho', 'though'],
  ['alway', 'always'],
  ['awlays', 'always'],
  ['somthing', 'something'],
  ['smething', 'something'],
  ['everyting', 'everything'],
  ['anyting', 'anything'],
  ['nothng', 'nothing'],
  ['peopel', 'people'],
  ['poeple', 'people'],
  ['stroy', 'story'],
  ['stoires', 'stories'],
  ['langauge', 'language'],
  ['sentance', 'sentence'],
  ['pargraph', 'paragraph'],
  ['capitilization', 'capitalization'],
  ['puncutation', 'punctuation'],
  ['experiance', 'experience'],
  ['memmory', 'memory'],
  ['silance', 'silence'],
  ['mornig', 'morning'],
  ['evning', 'evening'],
  ['becuz', 'because'],
  ['cuz', 'because'],
]);

function matchCase(original, replacement) {
  if (!original) return replacement;
  if (replacement.startsWith("I'")) return replacement;
  if (original === original.toUpperCase() && original.length > 1) {
    return replacement.toUpperCase();
  }
  if (original[0] === original[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

/**
 * Applies fast offline grammar, spelling, spacing, and capitalization rules.
 * Preserves all paragraph breaks and line structure.
 *
 * @param {string} input
 * @returns {{ corrected: string, changesCount: number }}
 */
export function runOfflineGrammarCheck(input = '') {
  if (!input || !input.trim()) return { corrected: input, changesCount: 0 };

  let changesCount = 0;

  const corrected = input
    .split('\n')
    .map((line) => {
      if (!line.trim()) return line;
      let s = line;

      // 1. Collapse repeated spaces (preserve intentional leading indentation)
      const leading = s.match(/^\s*/)?.[0] || '';
      const rest = s.slice(leading.length).replace(/[ \t]{2,}/g, () => {
        changesCount++;
        return ' ';
      });
      s = leading + rest;

      // 2. Remove space before punctuation: "hello ," -> "hello,"
      s = s.replace(/\s+([,.;:!?])/g, (_m, p) => {
        changesCount++;
        return p;
      });

      // 3. Ensure single space after sentence punctuation before a letter
      s = s.replace(/([,;:])([A-Za-z])/g, (_m, p, ch) => {
        changesCount++;
        return `${p} ${ch}`;
      });
      s = s.replace(/([.!?])([A-Za-z])/g, (_m, p, ch) => {
        changesCount++;
        return `${p} ${ch}`;
      });

      // 4. Remove immediate duplicate words: "the the" -> "the"
      s = s.replace(/\b([A-Za-z]{1,12})\s+\1\b/gi, (_m, w) => {
        changesCount++;
        return w;
      });

      // 5. Fix standalone lowercase "i" and "i'm / i've / i'll / i'd"
      s = s.replace(/\bi\b/g, (m) => {
        if (m === 'i') {
          changesCount++;
          return 'I';
        }
        return m;
      });
      s = s.replace(/\bi('m|'ve|'ll|'d)\b/g, (_m, suffix) => {
        changesCount++;
        return `I${suffix}`;
      });

      // 6. Common spelling & contraction dictionary fixes
      s = s.replace(/\b([A-Za-z]+)\b/g, (word) => {
        const fix = WORD_FIXES.get(word.toLowerCase());
        if (!fix) return word;
        const cased = matchCase(word, fix);
        if (cased !== word) {
          changesCount++;
          return cased;
        }
        return word;
      });

      // 7. Capitalize first letter of the line & after sentence endings (. ! ?)
      s = s.replace(/^(\s*["'“‘]?)([a-z])/, (_m, prefix, ch) => {
        changesCount++;
        return `${prefix}${ch.toUpperCase()}`;
      });
      s = s.replace(/([.!?]\s+["'“‘]?)([a-z])/g, (_m, prefix, ch) => {
        changesCount++;
        return `${prefix}${ch.toUpperCase()}`;
      });

      return s.replace(/[ \t]+$/, '');
    })
    .join('\n');

  return { corrected, changesCount };
}
