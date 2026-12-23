# song-episode-navigation Specification

## Purpose

Defines multi-page App Router navigation, song and episode detail views, character filtering, deterministic daily picks and full-catalog shuffle, the Spotify/YouTube listen chooser, and footer attribution.

## Requirements

### Requirement: App Router tab navigation
The floating bottom `TabBar` SHALL navigate between `Home` (`/`), `Songs` (`/songs`), and `Episodes` (`/episodes`) and visually indicate the active section (including nested `/songs/*` and `/episodes/*` detail pages).

#### Scenario: Switching top-level tabs
- **WHEN** a user taps `Songs` or `Episodes` in the `TabBar`
- **THEN** the browser navigates to `/songs` or `/episodes` and marks that tab with `aria-current="page"` and active styling

#### Scenario: Active tab preserved on detail routes
- **WHEN** a user visits `/songs/[slug]` or `/episodes/[number]`
- **THEN** `Songs` or `Episodes` respectively remains highlighted in the `TabBar`

### Requirement: Song detail page
The system SHALL provide a dedicated page at `/songs/[slug]` displaying the song's title, original artist (when known), cast singer(s) with character and actor names, every Season 1 episode appearance (`S1E##`, episode title, air date) linking to its episode page, optional one-line scene context, Spotify and YouTube listen links, and source attribution.

#### Scenario: Viewing a single-episode song
- **WHEN** a user opens `/songs/[slug]` for a song performed once in Season 1
- **THEN** the page displays the song title, singers (character and actor), linked episode card (`S1E##`, episode title, air date), Spotify and YouTube link-outs, and scene context if present

#### Scenario: Viewing a reprised song
- **WHEN** a user opens `/songs/[slug]` for a song performed in multiple Season 1 episodes
- **THEN** the page lists each episode appearance with its episode link, air date, singers, and performance-specific scene context (if present)

#### Scenario: Tapping a character tag on a song page
- **WHEN** a user taps a credited character tag on `/songs/[slug]`
- **THEN** the browser navigates to `/songs?character=<character-id>`

#### Scenario: Unknown song slug
- **WHEN** a user requests `/songs/<nonexistent-slug>`
- **THEN** the app renders a 404 / not-found view with navigation back to Home or Songs

### Requirement: Episodes index and episode detail page
The system SHALL provide `/episodes` listing all 22 Season 1 episodes in broadcast order and `/episodes/[number]` displaying episode metadata (code, title, air date) alongside its ordered tracklist of songs.

#### Scenario: Browsing all Season 1 episodes
- **WHEN** a user visits `/episodes` or taps "See all 22 episodes" on Home
- **THEN** all 22 Season 1 episodes appear in order with song counts, and tapping any episode navigates to `/episodes/[number]`

#### Scenario: Viewing an episode tracklist
- **WHEN** a user opens `/episodes/[number]`
- **THEN** the page displays the episode number (`S1E##`), title, air date, and every song performed in that episode in order, each linking to `/songs/[slug]` with a quick Listen action

### Requirement: Listen chooser for Spotify and YouTube link-outs
Activating any `Listen` button or song row Play button SHALL open a lightweight chooser presenting external links to open the song on Spotify or YouTube in a new tab, without embedding audio or video players.

#### Scenario: Opening the Listen chooser from Home or lists
- **WHEN** a user taps `Listen` on Today's Pick or the Play icon on a song row
- **THEN** a chooser sheet/dialog opens showing the song title, cast credit, an "Open in Spotify" link, and an "Open in YouTube" link (`target="_blank"`, `rel="noopener noreferrer"`)

#### Scenario: Dismissing the Listen chooser
- **WHEN** the user presses Escape, taps the backdrop, or taps the close button
- **THEN** the chooser closes and focus returns cleanly

### Requirement: Deterministic daily picks, inline archive expansion, and full-catalog shuffle
Home's `Today's pick` and `Earlier this week` SHALL derive deterministically from the full Season 1 dataset by calendar date, the header shuffle button SHALL select randomly from the entire Season 1 catalog without repeating the current pick, and "See picks before..." SHALL expand 7 additional past days inline.

#### Scenario: Viewing Today's pick actions
- **WHEN** a user taps `Episode` or the song title on `Today's pick`
- **THEN** the browser navigates to `/episodes/[number]` or `/songs/[slug]` respectively

#### Scenario: Shuffling from the full catalog
- **WHEN** a user taps the header "Surprise me" shuffle button
- **THEN** `Today's pick` updates to a randomly chosen song from the full Season 1 dataset different from the currently displayed pick, with a "Back to today" chip to reset

#### Scenario: Expanding earlier picks inline
- **WHEN** a user taps "See picks before <date>" in `Earlier this week`
- **THEN** 7 additional earlier calendar-day picks are appended inline, and selecting any earlier pick updates the featured card above

### Requirement: Character browse and monogram fallback tiles
Tapping any character on Home's `Meet the glee club` grid SHALL navigate to `/songs?character=<character-id>`, and tapping "See all characters" SHALL expand the grid inline showing all recurring Season 1 singers, rendering Poster Yellow typographic monogram tiles for characters without stock portraits.

#### Scenario: Filtering by a featured character
- **WHEN** a user taps a character tile (e.g., Rachel Berry) in `Meet the glee club`
- **THEN** the browser navigates to `/songs?character=rachel-berry`

#### Scenario: Expanding all Season 1 characters
- **WHEN** a user taps "See all <N> characters"
- **THEN** the grid expands inline to include remaining recurring Season 1 singers using styled monogram tiles where no stock portrait exists

### Requirement: Unofficial disclaimer and source attribution without error-report button
The footer SHALL display the unofficial fan-project disclaimer, dynamic Season 1 totals derived from the dataset, CC BY-SA Wikipedia/Fandom attribution links, and Unsplash portrait credits, and SHALL NOT display an inert error-reporting button.

#### Scenario: Footer renders without report button
- **WHEN** the footer renders on Home
- **THEN** it shows dynamic counts for songs, episodes, and characters alongside CC BY-SA and Unsplash credits, and no "Report a wrong episode or singer" button is present
