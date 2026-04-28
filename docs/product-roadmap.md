# Music Player Product Roadmap

Date: 2026-04-21
Stage: Web MVP polishing
Owner perspective: Product management

## 1. Product Positioning

This project should stay focused on one clear goal for now:

- Build a polished, reliable, Web-first local music player

At the current stage, the product should not expand into online music, cloud sync, desktop packaging, or account systems yet. Those are valid long-term directions, but they are not the highest-value next steps for this version.

## 2. Current Assessment

The product already has a valid MVP core:

- Local file upload
- Metadata parsing
- Local library management
- Playlist creation and maintenance
- Playback controls
- IndexedDB persistence

This means the core product loop is already real:

1. Import music
2. Browse library
3. Play tracks
4. Manage playlists
5. Return later and keep local data

However, the product is still closer to a functional prototype than a mature user-facing product.

## 3. Main Gaps

The biggest gaps are not "missing big features". The biggest gaps are product completion and user experience quality.

### 3.1 Playback Experience Is Not Productized Enough

The player can play music, but it still lacks the feeling of a finished music product.

Missing or weak areas:

- Strong "Now Playing" presentation
- Clear queue context
- Rich playback state feedback
- Session continuity after refresh

### 3.2 Feedback and Reliability Need Work

Users need clearer system responses during key actions.

Examples:

- Upload in progress
- Unsupported format
- Audio load failure
- Empty states
- No-result search states
- Better non-blocking error messaging

### 3.3 Retention Features Are Still Thin

Right now, the product is useful, but it does not yet create much habit or attachment.

Examples of missing retention hooks:

- Recently played
- Favorites
- Resume where I left off
- Better queue control

### 3.4 Visual Identity Is Not Strong Enough Yet

The interface is clean, but it still feels closer to an engineering-first MVP than a memorable music product.

Areas to improve:

- Cover art usage
- Stronger visual hierarchy
- Better now-playing emphasis
- More distinct layout and interaction polish

## 4. Product Priorities

The recommended sequence is:

1. Finish the Web local player experience
2. Improve quality and retention
3. Add enhancement features
4. Evaluate expansion features later

## 5. Roadmap

### Phase P0: Finish the Core Web MVP

Suggested timeline:

- 1 to 2 weeks

Goal:

- Make the local music player feel reliable, understandable, and continuous

Scope:

- Persist playback session state
- Improve user feedback and error handling
- Make playback context clearer
- Add basic quality safeguards

Key items:

1. Playback state persistence
- Restore current track after refresh
- Restore current playback position
- Restore volume
- Restore repeat and shuffle mode

2. Feedback and system states
- Replace blocking `alert`-style feedback with in-app status messaging
- Add upload progress/loading states
- Add empty and no-result states
- Add clear playback failure messages

3. Playback context
- Show clearer current track state
- Add visible current queue or upcoming track area
- Clarify what is currently being played from library vs playlist

4. Quality baseline
- Add test coverage for upload, playback state, playlist flow, and persistence
- Add CI for build and lint verification

Success criteria:

- A user can import tracks, play music, refresh the page, and continue using the player without losing the playback session
- Failure states are visible and understandable
- The product no longer relies on console output for important user feedback

### Phase P1: Make It Feel Like a Real Product

Suggested timeline:

- 2 to 3 weeks

Goal:

- Improve product perception, usability, and day-to-day comfort

Scope:

- Better now-playing presentation
- Better device and browser integration
- Responsive experience
- Better import and library handling

Key items:

1. Now Playing redesign
- Show cover art prominently
- Improve title / artist / album hierarchy
- Make playback status more visually obvious

2. Media Session integration
- Support browser/system media controls
- Set track title, artist, and artwork metadata
- Support hardware media keys where available

3. Responsive layout
- Make the player usable on narrow screens
- Rework sidebar and player layout for mobile and tablet

4. Import quality
- Handle duplicate uploads with a clear policy
- Improve metadata fallbacks
- Better handling for incomplete or malformed files

Success criteria:

- The product feels intentionally designed, not just functionally assembled
- It works comfortably on both desktop and smaller screens
- It integrates better with browser and device media behaviors

### Phase P2: Add Retention and Delight

Suggested timeline:

- 2 to 3 weeks

Goal:

- Give users reasons to keep using this player instead of treating it as a one-off demo

Scope:

- Playback memory
- Favorites
- Queue control
- Lyrics

Key items:

1. Recently played
- Track recent listening history
- Add a simple recent list or quick return entry point

2. Favorites
- Let users mark tracks as favorites
- Add a favorites filter or smart list

3. Queue control
- Editable queue
- Clear next-up behavior
- Simple queue reorder/remove interactions

4. Lyrics
- Start with local/manual lyrics support
- Build the panel and synchronization structure before exploring remote sources

Success criteria:

- The product has clear retention hooks
- Users can build routine behaviors around it
- The player starts to feel personal

## 6. Deferred Items

These should stay out of the immediate roadmap:

- Online music search and playback
- Cloud sync
- Accounts and authentication
- Electron desktop app
- Mobile native app
- Advanced visualizer work

Reason:

- They increase complexity sharply
- They introduce backend and rights issues
- They risk diluting the current product focus

## 7. Recommended Immediate Sprint

The next sprint should be a short P0 execution sprint focused only on the essentials.

Recommended sprint items:

1. Playback session persistence
2. In-app feedback and error states
3. Queue visibility
4. Basic tests and CI

Why this sprint first:

- It increases product quality without changing scope
- It improves trust and usability
- It creates a better base for later design and feature work

## 8. Summary

The project is on the right track.

What already exists is enough to justify continuing:

- The local player loop works
- The Web-first scope is reasonable
- The architecture is already good enough for iteration

What matters next is not adding more ambitious features.

What matters next is turning the current MVP into a product that feels:

- reliable
- continuous
- polished
- worth returning to
