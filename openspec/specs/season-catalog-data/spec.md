# season-catalog-data Specification

## Purpose

Defines the static Season 1 catalog dataset, build-time ingestion and override workflow, support for complex musical performances (duets, group numbers, mashups, and reprises), listen link generation, and data accuracy verification.

## Requirements

### Requirement: Complete static Season 1 catalog with zero runtime API calls
The application SHALL serve all Season 1 episodes, songs, and character singer metadata from a committed static dataset bundled at build time, without making runtime requests to external wikis or music APIs.

#### Scenario: Full Season 1 catalog availability
- **WHEN** the application loads Season 1 catalog data
- **THEN** all 22 Season 1 episodes and the full Season 1 song catalog (~100 songs) are available offline and at build time without external API calls

### Requirement: Build-time extraction with manual override merging
A build-time data pipeline SHALL extract and normalize Season 1 episode and song tables from Wikipedia's MediaWiki API and merge them with a version-controlled manual overrides file to produce the static dataset.

#### Scenario: Manual override takes precedence over extracted fields
- **WHEN** the build-time pipeline runs and a song has an entry in the manual overrides file for `altTitles`, `sceneContext`, `singers`, or `listen` links
- **THEN** the generated static dataset incorporates the manual override values without modifying the raw source extraction logic

#### Scenario: Re-running the pipeline is deterministic
- **WHEN** the pipeline is run with the same upstream source data and manual overrides
- **THEN** song slugs, episode ordering, and normalized fields remain stable

### Requirement: Multi-performance songs, mashups, and multi-singer credits
The catalog data model SHALL represent songs with one or more `performances` (each tied to an episode, track order, and one or more credited singers/groups) and SHALL support mashup metadata listing constituent songs.

#### Scenario: Reprise performed in multiple episodes
- **WHEN** a song is performed in more than one Season 1 episode (for example, "Don't Stop Believin'" in Pilot and Journey to Regionals)
- **THEN** the song entry retains all Season 1 performances with their distinct episode references and singer lists

#### Scenario: Mashup entry
- **WHEN** a performance combines multiple songs as a mashup (for example, "Halo / Walking on Sunshine")
- **THEN** the song entry flags itself as a mashup and stores its constituent titles so fans can find it by either part

#### Scenario: Duet and group singer credits
- **WHEN** a song is sung by multiple characters or an ensemble (such as New Directions or Vocal Adrenaline)
- **THEN** each credited individual character links to their character/actor identity and ensemble labels are preserved

### Requirement: Default listen links with exact-URL overrides
Every song performance SHALL provide external link-outs for both Spotify and YouTube, defaulting to pre-filled search URLs targeting the Glee cast version and allowing exact track or video URLs via manual overrides.

#### Scenario: Default search link-out generation
- **WHEN** a song has no exact Spotify or YouTube override
- **THEN** its Spotify and YouTube URLs point to pre-filled search queries for the Glee cast performance of that song

#### Scenario: Exact link-out override
- **WHEN** a song has an explicit Spotify or YouTube URL in the manual overrides file
- **THEN** the catalog exposes that exact URL instead of the search fallback

### Requirement: Optional scene context and CC BY-SA source attribution
Each song performance MAY include a concise `sceneContext` string and SHALL include source attribution metadata pointing back to the CC BY-SA wiki source(s) used.

#### Scenario: Missing scene context does not block inclusion
- **WHEN** a Season 1 song has no curated `sceneContext`
- **THEN** the dataset omits or leaves `sceneContext` empty rather than inserting placeholder filler text

### Requirement: Dataset accuracy spot-check gate
Before finalizing the Season 1 dataset, a 20-song hand spot-check against canonical episode listings SHALL achieve at least 90% accuracy across episode number, song title, and primary singer(s).

#### Scenario: Spot-check fails accuracy threshold
- **WHEN** more than 2 out of 20 spot-checked songs have incorrect episode or primary singer attribution
- **THEN** parsing rules or manual overrides MUST be corrected and the dataset rebuilt before shipping
