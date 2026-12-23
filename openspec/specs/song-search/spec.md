# song-search Specification

## Purpose

Provides fast, typo-tolerant client-side fuzzy search across Season 1 songs, alternate titles, original artists, singers (characters and actors), and episodes so fans can identify a song's episode in under 10 seconds.

## Requirements

### Requirement: Fuzzy matching across song, singer, and episode metadata
The search engine SHALL perform client-side fuzzy matching across song titles, alternate titles (including spelling variants and mashup parts), original artists, character names, actor names, ensemble names, episode titles, and episode codes (such as `S1E01`).

#### Scenario: Typo-tolerant song title search
- **WHEN** a user enters a misspelled song title such as `"defying gravty"` or `"dont stop believing"`
- **THEN** the matching song ("Defying Gravity" or "Don't Stop Believin'") appears in the top search results

#### Scenario: Search by singer character or actor name
- **WHEN** a user searches for `"Rachel"`, `"Kurt Hummel"`, or `"Amber Riley"`
- **THEN** songs performed by that character appear in the results

#### Scenario: Search by episode title or code
- **WHEN** a user searches for `"Sectionals"`, `"Pilot"`, or `"S1E09"`
- **THEN** songs from the matching episode appear in the results

#### Scenario: Search by mashup component or original artist
- **WHEN** a user searches for `"Walking on Sunshine"` or `"Journey"`
- **THEN** the corresponding mashup or cover song appears in the results

### Requirement: Live inline search results on Home
Typing into the Home search input SHALL immediately display matching results directly beneath the search bar without requiring a form submission or page navigation.

#### Scenario: Instant results while typing
- **WHEN** a user types at least 2 characters into the Home search box and matches exist
- **THEN** a results list appears inline beneath the search bar showing each song's title, singer(s), and episode badge (e.g., `S1E01 · Pilot`), and tapping a result navigates to that song's detail page

#### Scenario: Suggestion chip populates and runs search
- **WHEN** a user taps a search suggestion chip (such as `"Defying Gravity"`, `"Rachel Berry"`, or `"Sectionals"`)
- **THEN** the search input updates to that term and immediately displays matching inline results

#### Scenario: Overflow link to full catalog search
- **WHEN** more results match than the inline preview cap
- **THEN** an action links to `/songs?q=<query>` to view all matches

#### Scenario: No results feedback
- **WHEN** a user enters a query of at least 2 characters with no fuzzy matches
- **THEN** an accessible status message explains that no Season 1 songs matched and suggests trying a singer or part of a title

### Requirement: Combined search and character filtering on Songs catalog
The `/songs` catalog view SHALL support synchronizing search queries (`?q=`) and character filters (`?character=`) in the URL and filtering the full Season 1 song list live.

#### Scenario: Navigating with a character filter
- **WHEN** a user navigates to `/songs?character=<character-id>`
- **THEN** the catalog shows the active character filter chip and lists only songs performed by that character

#### Scenario: Combining character filter and text query
- **WHEN** a user has an active character filter and types a search query on `/songs`
- **THEN** the list narrows to songs matching both the character filter and the fuzzy query, and clearing either filter restores the broader list
