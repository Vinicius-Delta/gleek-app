# Gleek — PRODUCT.md
Version 0.1 · Draft

## 1. One-liner
Gleek is a mobile-first fan site for finding out which episode a Glee song is from, who sang it, and where to listen.

## 2. Problem
Fans hear a Glee song (Spotify, TikTok, stuck in their head) and can't quickly tell which episode, scene, or singer it belongs to. Today that means Googling, then digging through wiki pages or episode lists.

**Core job-to-be-done:** Given a song, tell me the episode (S/E, title, scene context) and who sang it. Secondary: browse songs by character and season.

> Evidence status: the pain point is self-reported (founder's experience). Not yet validated with other fans. See Validation.

## 3. Audience
- Primary: Glee fans (rewatchers and nostalgic listeners) who want a song's origin fast.
- Secondary: recruiters and peers viewing this as a portfolio piece.

## 4. Goals and success criteria
**Product:** a fan finds the episode for any S1 song in under 10 seconds.
**Portfolio:** fast, delightful search plus a strong visual identity, backed by a short case study.

| Metric | Target |
|---|---|
| Time to find a song's episode (10-song test vs. Google) | Prototype clearly faster |
| Data accuracy (20-song hand spot-check) | ≥ 90% correct |
| Search tolerance | Typos, alt titles, singer and episode-title queries return the right song |

## 5. Scope

### v1 (1–2 weeks, part-time)
- Season 1 only (~100 songs).
- Home screen mixes: a search box (primary), browse by season and character tags, and an episode list.
- **Fuzzy search** across song title, alt titles, singer, and episode title.
- **Song page:** title, singers (characters/actors), episode (S/E, title, air date), one-line scene context, cast version only, listen links.
- **Episode page:** details plus a tracklist.
- **Characters:** tags and filters on songs only. No bios.
- **Listen links:** link out to Spotify and YouTube only. No embedded players.
- Disclaimer and source attribution in the footer.

### Out of scope for v1
- Seasons 2–6 (v2, after the pipeline is proven).
- Character bio pages and actor info.
- Lyrics, lyric-fragment search, trivia.
- Accounts, favorites, user data.
- Native apps, i18n (English only), monetization.
- Original-artist versions.

## 6. Key flows
1. **Song to episode:** Home, search, song page, episode (primary).
2. **Browse:** Home, season or character filter, song list, song page.
3. **Episode to songs:** Episode list, episode page, tracklist, song page.

## 7. Data
- **Sources:** Wikipedia (episode pages and music tables, via MediaWiki API) and Fandom Glee wiki (scene context, alt titles).
- **Pipeline:** a script pulls, parses, and normalizes data once into a static JSON file. No live API calls in the app.
- **Schema (draft):** `song`, `alt_titles[]`, `singers[]` (character and actor), `episode` (season, number, title, air_date), `scene_context`, `source_urls[]`, `listen_links`.
- **Known hard cases:** duets, group numbers, mashups, reprises (a song in multiple episodes), name variants ("Believin'" vs. "Believing").
- **Licensing:** the text sources are CC BY-SA, so credit them and link back. Exclude cast photos, lyrics and album art; characters are shown as monograms.
- **Quality gate:** hand-check 20 songs. If more than about 10% are wrong, fix parsing before expanding.

## 8. Tech
- Next.js (React) with static JSON, deployed on Vercel.
- Client-side fuzzy search (e.g., Fuse.js or similar).
- Mobile-first responsive web. No backend, no accounts.

## 9. Design direction
- Tone: playful, bold, McKinley High and stage energy.
- Search is the hero element. Song cards feel like performance cards.
- Distinctive identity matters, since this is a portfolio piece. A generic list UI fails the goal.
- Monogram tiles in Poster Yellow ink frames for cast discovery, paired with vinyl sleeve typography for songs and episodes.

## 10. Legal positioning
Unofficial, non-commercial fan project, not affiliated with the show, studio, or network. Metadata and link-outs only. Attribute sources.

## 11. Risks
| Risk | Mitigation |
|---|---|
| Google and the wiki already answer this in two clicks | Run the 10-song speed test. Differentiate on speed, mobile UX, and design |
| Messy or inconsistent source data | Data spike on S1 first. Normalization rules plus a manual fix file |
| Group songs, mashups, reprises break the model | Song-to-many-singers and song-to-many-episodes relationships from the start |
| Scope creep ("and more") | Hold the v1 line above |
| Content rights (images, lyrics) | Exclude cast photos, lyrics and album art |

## 12. Validation (before and during build)
1. Ask 3–5 fans how they last tried to find a song's episode.
2. Check existing alternatives (Google, Glee wiki, Tunefind).
3. Data spike: S1 into JSON, then the 20-song spot check.
4. Speed test: 10 random songs, Google vs. prototype.

## 13. Milestones
1. **Data spike (days 1–3):** S1 extraction, schema, spot check.
2. **Search and song page (days 4–7):** working prototype and speed test.
3. **Design and polish (days 8–12):** visual identity, episode pages, home screen.
4. **Ship and case study (days 13–14):** deploy, disclaimer, write-up.

## 14. Open questions
- Which listen link per song: Spotify track URL, or search URL fallback? (Needs an API or manual mapping.)
- How to source "scene context" consistently across songs.
- Whether to expand to S2–S3 in v2, or add character bios first.
- Final name check: "Gleek" is also a common fan term, so confirm there are no conflicts with existing apps or domains.
