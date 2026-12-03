# Roadready Learn

A browser-local California DMV study app with one comprehensive path, twelve handbook modules, short topic cards, highlighted numeric rules, original illustrations, five-question module checks, six-question checkpoints, and a fifteen-question final review. Includes an unchanged copy of the original quiz under `practice/`.

## Run locally

Use `python -m http.server 8765` from this directory, then open `http://localhost:8765/`. No build or dependencies are required. Service workers require HTTPS or localhost.

## Install on a phone

Open the GitHub Pages site in Safari on iPhone or Chrome on Android. Use **Add to Home Screen** or **Install app**. The app contains installation help.

After a successful first load, topic cards, original topic illustrations, quizzes, and source text are cached offline. Use **Install & offline → Download full handbook** to save all source images and the PDF. The optional handbook download is approximately 24 MB. Browser storage can be evicted. Export backups to preserve progress and move it between devices or origins.

## Learning design

The instructional text from printed pages 1–84 is organized into short topic cards. `coverage.json` records page coverage. Original sign charts and illustrations preserve visual information; the kiosk advertisement is condensed and glossary reformatted. No percentage of future exam questions is asserted. Topic cards and number boards are followed by retrieval practice and explanatory feedback. Every three modules have a checkpoint. Optional test-out checks let an experienced learner move faster. Manual skips are distinguished from successful recall. Study goals are not official DMV passing scores or guarantees of readiness.

## Data and privacy

Progress and notes use browser localStorage; there is no server database, analytics, or account. Export/import supports moving progress and merging notes. Publishing source does not publish personal progress or notes. The original hosted site's storage is separate; export its notes and import them here.

## Sources and license

California Driver’s Handbook, California Department of Motor Vehicles, licensed under CC BY-NC 4.0. Source: https://www.dmv.ca.gov/portal/file/california-driver-handbook-pdf/

Handbook revision: June 2025; checked December 1, 2026. The included PDF matched the current DMV download by SHA-256: `b29cbf3566b0886e208cdea6aa8eb82af96db61ed72a8b965d7ff4843016fefd`.

Handbook, page images, adapted lessons, and practice content are provided for noncommercial educational use with attribution. License: https://creativecommons.org/licenses/by-nc/4.0/. Not affiliated with DMV. Practice questions are original adaptations, not official exam questions. Refer to the official handbook and current DMV guidance for full rules and updates.

The original quiz UI loads fonts from Google Fonts; it falls back to system fonts offline. The original files are preserved without edits.

## Listening, contextual notes, and diagram placement

Each topic card has one read-aloud play/pause control and one note control. Autoplay is opt-in and continues through the currently displayed cards, stopping at the end of the module or on navigation. Speech uses the browser/device voice service; an installed local voice is needed for offline speech.

The fixed notes bubble opens module notes; a card’s note button attaches the note to that card. Notes can be edited in the drawer, drafts persist locally, and existing notes and lesson drafts stay hidden during a quiz. Quiz drafts use separate per-run storage.

`scripts/curate-diagrams.py` applies explicit reviewed placements and crops. `diagram-placement-audit.json` records the matching rule and rationale for every diagram placement. Shared intersection diagrams are intentionally repeated for the relevant numbered turn; combined lane and sign diagrams are split by meaning. Stable topic IDs preserve existing reading progress and note associations.

Validation: `node tests/study-extras.cjs` checks voice choice, autoplay/cancel behavior, stable card IDs, and every diagram placement. `node tests/sw-migration.cjs` checks offline handbook preservation during updates.
