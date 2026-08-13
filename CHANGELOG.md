# Changelog

## 0.7.0 (2026-08-13)

**Settings in the Dungeons LAB Hub.** All seven user-facing settings now show up in the Hub's
settings center, grouped as Appearance / Search / Files & upload / Misc, each with EN and RU search
synonyms for Spotlight. `src/hub-integration.mjs` only publishes a _view_: storage, scope and
defaults stay in `game.settings`, the four internal keys (metadata store, tag dictionary, preview
state, recent folders) are not exposed, and with the Hub absent the module behaves exactly as
before.

**Scoped quick jump (Ctrl+I).** Ctrl+P still searches the whole source. Ctrl+I opens the same
palette limited to the folder the active pane has open, plus its subfolders. The palette says which
folder it is confined to (placeholder, result group, empty state). Rebindable in Foundry's Configure
Controls, and switchable off with the client setting **Scoped quick jump**.

**Convert uploads to WebP.** With the world setting **Convert uploads to WebP** on (default), PNG,
JPEG, BMP and AVIF files uploaded through the manager, by button or by drag and drop, are encoded to
WebP in the browser _before_ the request, so the original never reaches the server. Quality comes
from the existing WebP quality setting. GIF, SVG, video and everything else uploads untouched. Name
collisions resolve to `name (2).webp` instead of overwriting, and if encoding fails the original
file is uploaded as is.

## 0.6.0 (2026-08-08)

**Recursive search.** The search bar no longer stops at the current folder: it queries a
background index of the whole source, so typing `goblin` finds `assets/tokens/npc/goblin-01.webp`
from anywhere. Results show the folder path, and the status bar reports `Matches: N` plus an
`Indexing folders...` state while the index is still warming up.

**Spotlight-style matcher** (`src/data/search-ops.mjs`, extracted from the Hub's Spotlight):

- 32-bit character mask prefilter, an exact necessary condition for a subsequence match, so no
  false negatives, and it skips about 96% of entries before any scoring runs
- subsequence fuzzy scoring with bonuses for consecutive letters, word starts and whole
  substrings, penalty for gaps
- name relevance floor, so smeared matches on long filenames are dropped
- match tiers (exact, prefix, name fuzzy, path fuzzy) for ordering
- `fuzzyScore` and `decodePath` moved here out of `browse-ops.mjs`, so the module is free of Foundry
  globals and fully unit-testable

**Setting: Recursive search** (world scope, on by default). Turn it off if index building is heavy
on your server. The search bar then falls back to filtering the current folder only.

**Compatibility with DigDown / fuzzy-foundry** is documented in the README: both modules can stay
installed, DigDown keeps working in the sidebar and chat, its deep search simply does not engage
inside this window.

**Tests:** `test/search-ops.test.mjs` (matcher behaviour) and `test/search-bench.test.mjs`
(mask prefilter vs. full fuzzy benchmark).

---

Earlier releases are published at
[dungeonslab-file-manager/releases](https://github.com/Vladimir-inc/dungeonslab-file-manager/releases).
The last one before this pair was v0.5.7 (Convert to WebP).
