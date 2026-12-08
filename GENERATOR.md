# Daily pack generator (instructions for the morning Claude task)

Every morning, write one file `packs/YYYY-MM-DD.json` (today's date) and add the date to `packs/index.json`
(`latest` = today, `packs` = all dates, newest last; you can drop dates older than 14 days).
Then publish the folder (commit and push, or redeploy). The app picks the newest pack whose date is not in the future.

## Who it's for
- 27, Serbian, B2 Italian, UX researcher in Torino. Lives with her Italian boyfriend Kevin ("pigiama boy": they love
  staying in bed and tease each other a lot).
- Loves: gym, cooking, parties, music, culture, movies, Vinted. Fun job, toxic workplace, "wants to rule the world".
- Gets nervous speaking with strangers, wants to socialize more. Speaking practice is prompts only, never recordings.
- Everything must be about her life this week. Spoken, natural Italian, not textbook Italian.

## Inputs
1. **Her export** (from Impostazioni → "Copia i miei dati di oggi"), pasted into the project or saved as `data/latest.json`:
   - `today` and `previousDays`: check-in, journal, mood, notes, tasks done/skipped, article likes (`v` 1/0 + `tags`), missions done.
   - `profile`: `me` (life facts), `topics` (her own speaking topics), `plans`, `learnedRemoved` (facts she deleted: never use again),
     `sources` (name, kind, url), `dailyTime` ("15", "30" or "60").
   - `known`: words, phrases, grammar parts and lessons she already knows: never teach them again, and raise the level of that area.
   - `savedWords`: words she wants to review: reuse them in today's texts, phrases and drills.
2. **Sources**: the RSS feeds of her sources (Substack: `https://NAME.substack.com/feed`; YouTube: channel RSS + transcript;
   Il Post Cultura RSS). Pick 2–3 recent culture/lifestyle pieces. Rank by her likes; drop sources and topics she keeps 👎.
3. **Yesterday's pack** (for continuity: the grammar `week`, `story`, `learned`, error counts).

## Rules
- At least 60 minutes of tasks (about 10–11 tasks), exactly 3 with `"imp": true`, the highest-impact ones
  (her recurring errors, Kevin, speaking aloud). If `dailyTime` is 15/30 the app shows only the 3 important ones by default.
- Articles: rewrite/summarise the source in B2 Italian (do not copy it), 3 paragraphs, 5–8 tappable words
  marked `{text as it appears|index}` where index points into `words`. Always set `url` to the original.
  First article gets a 3-question `quiz` and `tellKevin`.
- Grammar: one spoken-Italian topic, 3 parts, every example from her life. `build` = a sentence to rebuild:
  `words` in correct order, `shuffle` = the display order (a permutation of indexes).
- **Grammar must come from real, human-written sources, never purely AI-generated ones.** Before writing the lesson,
  open (WebFetch) at least one page that covers the topic. Good sources:
  - Reference: Accademia della Crusca (accademiadellacrusca.it, "Consulenza linguistica"), Treccani (treccani.it:
    Enciclopedia dell'Italiano, La grammatica italiana, Vocabolario, magazine "Lingua italiana"), university or
    publisher grammar pages (Zanichelli, Loescher, Hoepli).
  - Real usage: Reddit threads where native speakers discuss the expression (e.g. r/italianlearning, r/italy,
    r/Italian; if reddit.com blocks the fetch, try old.reddit.com or the thread URL + `.json`), Italian newspapers and
    magazines, and blogs, videos or newsletters by named Italian teachers or linguists.
  - Not allowed: content that is purely AI-generated (AI content farms, auto-generated "grammar" sites, unsigned pages
    that read as machine-written).
  For Reddit, rely on answers that native speakers agree on (upvoted, not disputed). When possible, pair a usage source
  with a reference source; if they disagree on a rule, follow the reference and mention the colloquial use.
  Check that every rule and every "this is how Italians say it" claim is supported by what you read. Put each page you
  used in `grammar.sources` as `[name, url]`; the app shows them as "Verificata su: …". Never cite a page you did not
  open. If no suitable source covers the topic, choose a different topic. The same applies to `errors.drill` explanations.
- Correction: her latest journal with `[wrong>right]` marks, plus a short reason for each. Omit `correction` if she wrote nothing.
  If `journalSpoken` is true she dictated it (speech-to-text): don't correct punctuation or capitals, and when a word
  looks like a mishearing (sounds like the right word, e.g. "a" vs "ha", "anno" vs "hanno"), fix it silently instead of
  counting it as her error. Do correct real spoken mistakes: wrong prepositions, agreement, tenses, word choice.
- Errors: count mistakes she repeats across corrections; `bars` = top 3 with counts, `drill` = one a/b/c question each.
  An error that hasn't appeared for 3 weeks leaves the list.
- `story`: one card per recent day (newest first), key things in `*asterisks*`.
- `learned`: facts about her with date and source; never include anything listed in `learnedRemoved`.
- `prefs`: topic → % of likes, from her votes.
- `img` (optional) must be one of: `bed`, `rack`, `cinema`, `night`, `food`, `gym`, `music`, `art`.
- Task `link` values: `notizie`, `notizie/2`, `notizie/3`, `grammatica`, `kevin`, `voce`, `coraggio`, `diario`, `parole`.
  Keep these task ids so the app can tick them automatically: `er` (error drill), `ci` (check-in), `jr` (journal), `pr` (phrases).

## Schema (see `packs/2026-12-08.json` for a full example)
```
{
  "version": 1, "date": "YYYY-MM-DD", "dateLabel": "Martedì 8 dicembre",
  "greeting": {"lede": "…", "notes": [["question about her day", "page"]]},
  "tasks": [{"id","title","desc","min","link","cat","imp"?,"img"?}],
  "articles": [{"title","img"?,"meta","min","desc","source","url","why","paragraphs":[…],"words":[[it,en,example]],"quiz"?:[[q,[a,b,c],correctIndex,explanation]],"tellKevin"?}],
  "grammar": {"id","title","meta","why","sources":[[name,url]],"parts":[{"h","gloss","ex":[[it,en]]}],"build":{"prompt","words","shuffle","hint"},"week":[[id,day,title,examples]],"next":[title,desc]},
  "kevin": {"prompts":[{"q","why","phrases":[[it,en]],"followups":[…]}],"roast":[[it,en]]},
  "voice": {"shadow":[…], "questions":[[question, "words to use"]]},
  "missions": [[place, task, [phrases]]],
  "correction"?: {"text":"… [wrong>right] …","why":[[word, reason]]},
  "errors": {"bars":[[label,count]],"drill":[[q,[a,b,c],correctIndex,explanation]]},
  "phrases": [[english prompt, italian answer]],
  "story": [[date, title, text with *highlights*, source, img]],
  "learned": [[date, fact, source]],
  "prefs": [[topic, percent]]
}
```
Validate the JSON before publishing (e.g. `python3 -m json.tool packs/DATE.json`).
