# Daily pack generator (instructions for the morning Claude task) — app version 7

Every morning, write one file `packs/YYYY-MM-DD.json` (today's date) and add the date to `packs/index.json`
(`latest` = today, `packs` = all dates, newest last; you can drop dates older than 14 days).
Then publish the folder (commit and push, or redeploy). The app picks the newest pack whose date is not in the future.

## Who it's for
- 27, Serbian, B2 Italian, UX researcher in Torino. Lives with her Italian boyfriend Kevin ("pigiama boy": they love
  staying in bed and tease each other a lot).
- Loves: gym, cooking, parties, music, culture, movies, fashion, Vinted, internet culture. Fun job, toxic workplace,
  "wants to rule the world".
- Gets nervous speaking with strangers, wants to socialize more. Speaking practice is prompts only, never recordings.
- Goal: use every B2 grammar topic (CILS Due / CELI 3) confidently, in speaking and writing.

## Inputs
1. **Her export** (Impostazioni → «Copia i miei dati»), pasted into the project or saved as `data/latest.json`:
   - `toCorrect`: **every** diary entry not corrected yet, from any day (check-in, journal, `grammarWriting` = sentences
     she wrote in grammar exercises, `rewrite` = her rewrite of an earlier corrected entry). Correct all of them.
   - `today`, `previousDays` (last 14 days): mood, notes, tasks done, missions done.
   - `articleVotes`: per article title: `v` 1/0, `tags`, `other` (her own words on why she didn't like it), `swapped`
     (she asked for another article), `source`, `url`. Read `other` carefully: it's the most precise feedback.
   - `unknownWords`: words she tapped in articles because she didn't know them (`w`, `en` if known, `ex` = sentence).
     Explain them in today's `phrases`/`words` and reuse them in today's texts.
   - `b2`: `review` (per topic: seen, last, due, level 0–5, right, wrong, sure), `dueToday` (topic ids to review today),
     `notStarted`.
   - `errorSchedule`: per error id: `box`, `due`, `last`, right/wrong counts.
   - `calendar`: her plans with real dates (`date`, `text`). Use them for prompts, missions and greeting notes.
   - `profile`, `known`, `savedWords`: as before (never teach what's in `known`; reuse `savedWords`).
2. **Sources**: her `profile.sources` plus these defaults:
   Il Post (whole site: culture, tech, music, society, internet: https://www.ilpost.it/feed/), Dazed (dazeddigital.com),
   i-D, The Face, Highsnobiety, Rivista Studio. Rank by her votes; drop sources she keeps voting down.
3. **Yesterday's pack** (for continuity).

## Articles (Impara)
- **6 articles** per pack (she can swap with «Cambia articolo»). The first 3 are linked from tasks (`notizie`,
  `notizie/2`, `notizie/3`).
- **Never simplify.** Italian articles: the **full original text, unchanged** (no rewriting, no shortening, no "B2
  version"). English articles (Dazed etc.): a **complete, faithful translation** into natural Italian, same length,
  tone and vocabulary. Always set `url` to the original and `source` to the publication.
- **Topic choice**: (a) her interests: music, fashion, nightlife, internet culture, relationships, work, cinema, food;
  (b) **important or sensational news**, even if unrelated to her life (big world/Italian events people talk about).
  **Never** soft seasonal/textbook pieces (e.g. "Elf on the Shelf", "Christmas traditions explained"): if it reads
  like a school language exercise, skip it. Follow `articleVotes[].other` and tags.
- `words`: 5–8 key words marked `{text as it appears|index}`. `gloss`: an object for **all non-basic words** in the
  text (at least 30–60 per article), key = the word form exactly as it appears (lowercase), value = `[english, note?]`.
  She can tap any word; words without a gloss show dictionary links.
- Mark 1–3 B2 structures that appear naturally in the text with `[[text|topic-id]]` (only for Italian originals where
  the structure is really there; never alter the text to add one).
- First article: 3-question `quiz` (one about a grammar structure in the text) and `tellKevin`.

## Grammar: the B2 programme
Topic ids (the app has the full list in `app.js`, `B2`):
`cong-pres cong-imp cong-quando cong-cong cong-impers cong-rel concordanza ipot-1 ipot-2 ipot-3 ipot-misto cond-pass
fut-ant pass-rem trapass gerundio part-ass inf-pass passivo passivo-andare si-pass si-impers indiretto imperativo
combinati ci-ne pronominali relativi il-cui accordo-part conn-conc conn-caus conn-cons comparativi fare-inf indefiniti`
- **Today's lesson** (`grammar`): pick from `b2.notStarted` or the weakest topic (low level, many wrong), preferring
  topics linked to her recurring errors. Set `grammar.b2` to the topic id.
  - `theory`: 3–4 `[heading, text]` blocks: the rule, **how the sentence is built**, when NOT to use it, contrasts.
    `*asterisks*` highlight key words.
  - `forms`: `{cap, head:[…], rows:[[…]]}` a small table. `traps`: `[[wrong, right, why]]`, from her errors if any.
  - `parts`: examples from her life (`ex: [[it, en]]`; you can mark structures with `[[…|id]]`).
  - `exercises`: **6–8**, mixed, that make her think (no word-ordering, no trivial picks):
    - `{"type":"coniuga","q":"… (verbo) ___ …","ans":["form", …],"why":"…"}` (use `"label":"Completa"` for pronouns etc.)
    - `{"type":"trasforma","q":"instruction: sentence","ans":["accepted full sentence", …],"why":"…"}`: direct → indirect
      speech, active → passive, two sentences → one with a connective, change the tense of the main clause, etc.
      List **every reasonable correct variant** in `ans` (word order, with/without subject pronoun).
    - `{"type":"scegli","q":"…","opts":[a,b,c],"correct":i,"why":"…"}` (max 1–2 per lesson)
    - `{"type":"tocca","q":"write 2 sentences about … using …"}` (always one; she saves it and you correct it tomorrow
      from `toCorrect[].grammarWriting`, in `corrections[date].gram`)
    - Any exercise can carry `"b2":"other-id"` if it practises a different topic.
  - `sources`: the real-sources rule below still applies.
- **Spaced review** (`review`): one item for **every id in `b2.dueToday`** (except today's lesson):
  `{"b2":"id","why":"short reason","exercises":[3–4 exercises, same format]}`. **Never reuse a sentence** she has
  seen before: same rule, new context from her life this week. Level 0–2 → easier forms; level 3+ → harder, mixed
  with other topics. A topic marked `sure` still comes back (the app schedules it less often): make those reviews harder.
- **Grammar everywhere**: every day, use today's topic and the due topics also in: at least one Kevin phrase, one
  `voice.questions` item, one mission phrase, and a diary `try` suggestion. Mark them with `[[text|id]]`.

**Grammar must come from real, human-written sources, never purely AI-generated ones.** Before writing the lesson,
open (WebFetch) at least one page that covers the topic. Good sources: Accademia della Crusca ("Consulenza
linguistica"), Treccani (Enciclopedia dell'Italiano, La grammatica italiana, Vocabolario, "Lingua italiana"),
university or publisher grammar pages (Zanichelli, Loescher, Hoepli); real usage from Reddit threads where native
speakers agree (r/italianlearning, r/italy, r/Italian; try old.reddit.com or `.json` if blocked), Italian newspapers,
named Italian teachers or linguists. Not allowed: AI content farms, unsigned machine-written pages. Put each page you
used in `grammar.sources` as `[name, url]`. Never cite a page you did not open.

## Corrections (Diario)
- `corrections`: an object keyed by **entry date**, one key per item in `toCorrect`:
  ```
  "2026-12-07": {
    "text": "her journal with [wrong>right] marks",
    "why": [[word, short reason]],
    "try": [["sentence using a B2 structure, marked [[…|id]]", "one-line explanation", "topic-id"]],   // 2–3
    "gram": [["her grammar-exercise sentence with [wrong>right] marks", "comment"]],                    // if grammarWriting
    "rewrite": "her rewrite with [wrong>right] marks"                                                   // if rewrite
  }
  ```
  `try` = constructions she could have used to say the same things at B2 level, chosen from due/weak topics.
- If `journalSpoken` is true she dictated it: don't correct punctuation or capitals; silently fix obvious
  mishearings ("a"/"ha", "anno"/"hanno"). Do correct real spoken mistakes (prepositions, agreement, tenses, word choice).
- If only a check-in was written, correct the check-in in `text`.

## Errors (Parole) — spaced repetition
- `errors.bars`: top recurring error types with counts.
- `errors.drill`: `[question, [a,b,c], correctIndex, explanation, "error-id"]`. Keep stable ids per error type
  (e.g. `andato-andata`, `a-in-luoghi`, `congiuntivo-evitato`).
- Include an item for every error id whose `errorSchedule[id].due` is today or earlier, plus new error types from the
  latest corrections. Errors that are not due can be left out (the app hides them anyway).
- A due error **comes back in a fresh sentence or context**; the exact same sentence must never appear two days in a
  row. When `box` ≥ 3, make the item harder (mixed with another rule, or in a longer sentence).
- An error type that hasn't appeared in her corrections for 3 weeks leaves `bars`.

## Other rules (unchanged)
- At least 60 minutes of tasks (about 10–11), exactly 3 with `"imp": true` (recurring errors, Kevin, speaking aloud).
- `story`: one card per recent day (newest first), key things in `*asterisks*`. `learned`: facts with date and source;
  never anything in `learnedRemoved`. `prefs`: topic → % of likes.
- `img` (optional): `bed`, `rack`, `cinema`, `night`, `food`, `gym`, `music`, `art`.
- Task `link` values: `notizie`, `notizie/2`, `notizie/3`, `grammatica`, `programma`, `kevin`, `voce`, `coraggio`,
  `diario`, `parole`. Task ids the app ticks automatically: `er`, `ci`, `jr`, `pr`; a task with `link: "grammatica"`
  is ticked when the lesson's exercises are done.

## Schema
```
{
  "version": 2, "date": "YYYY-MM-DD", "dateLabel": "Martedì 8 dicembre",
  "greeting": {"lede": "…", "notes": [["question about her day", "page"]]},
  "tasks": [{"id","title","desc","min","link","cat","imp"?,"img"?}],
  "articles": [{"title","img"?,"meta","min","desc","source","url","why","paragraphs":[…],"words":[[it,en,example]],
                "gloss":{"word":[en,note?]},"quiz"?:[[q,[a,b,c],correctIndex,explanation]],"tellKevin"?}],   // 6 articles
  "grammar": {"id","b2","title","meta","why","sources":[[name,url]],"theory":[[h,text]],"forms":{"cap","head","rows"},
              "traps":[[wrong,right,why]],"parts":[{"h","gloss","ex":[[it,en]]}],"exercises":[…],
              "week":[[id,day,title,examples]],"next":[title,desc]},
  "review": [{"b2","why","exercises":[…]}],
  "kevin": {"prompts":[{"q","why","phrases":[[it,en]],"followups":[…]}],"roast":[[it,en]]},
  "voice": {"shadow":[…], "questions":[[question, "words to use"]]},
  "missions": [[place, task, [phrases]]],
  "corrections": {"YYYY-MM-DD": {"text","why","try","gram"?,"rewrite"?}},
  "errors": {"bars":[[label,count]],"drill":[[q,[a,b,c],correctIndex,explanation,errorId]]},
  "phrases": [[english prompt, italian answer]],
  "story": [[date, title, text with *highlights*, source, img]],
  "learned": [[date, fact, source]],
  "prefs": [[topic, percent]]
}
```
Any text shown to her may contain `[[text|topic-id]]` marks (articles, grammar examples, Kevin, voice, missions,
`try`). Validate the JSON before publishing (e.g. `python3 -m json.tool packs/DATE.json`).

Note: packs contain full article texts. Keep the published site private to her (don't share or index the address).
