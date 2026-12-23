# AGENTS.md

This file provides guidance to AI coding agents and human contributors when working on this repository. It is intentionally public so contributors and AI tools can share a common operating manual.

## What this repo is

PocketResume is a **Chrome Extension (Manifest V3)** built with **vanilla HTML/CSS/JS**. No bundler / build pipeline for app code; the only build step is `esbuild` for the Clerk bundle (sign-in, optional sync and the Supporter plan). Edit source files, reload the unpacked extension in Chrome.

Key runtime entrypoints (declared in `manifest.json`):

- **Background service worker**: `background.js` — deterministic pipeline + generation gate
- **Content script**: `content.js` — extracts page text from the active tab
- **Side panel UI**: `sidebar.html` + `sidebar.js` — user actions + PDF generation for PocketResume layouts
- **Feature tour video**: `feature-video.js` / `feature-video.css` (player) + `scripts/capture-tour.mjs` / `assets/tour/` (frames) — scripted cursor-follow walkthrough, panel-only
- **Options page**: `options.html` + `options.js` — resume form + cover letter + account + toggles
- **Resume renderers**: `resume-renderers.js` — Double Sided and Academic CV PDF layouts
- **Generated PDF store**: `pdf-store.js` — the side panel's file shelf (local storage, eviction rules)
- **Remembered job details**: `jd-corrections.js` — the corrections typed in the review dialog, found again by URL, path or raw title+company
- **Job cards**: `job-cards.js` (pure engine) + `collectJobCards()` in `content.js` (reads every job card on a listing page with its viewport position) + `background.js` (`refreshJobCards`, `applyListingCard`) + the typeahead in `sidebar.js` (`createTypeahead`) — the title/company/location suggestions that follow the screen on job boards
- **Company directory**: `company-directory.js` (pure engine) + `company-directory-store.js` (local storage, daily refresh) + `libs/company-directory-global.js` (the bundled official list) — employer resolution and learning from corrections
- **Job title / location directories**: `job-title-directory.js` + `job-location-directory.js` (pure engines) + their `-store.js` modules + `libs/title-directory-global.js` (O*NET) and `libs/location-directory-global.js` (GeoNames) — title/location resolution, multi-city selection and learning from corrections. `directory-core.js` and `directory-store.js` hold the shared matching and storage primitives.
- **Optional cloud (Clerk + Convex)**: `src/cloud-sync.js` (source) → `cloud-sync.js` (options page, with Clerk UI) + `cloud-sync-core.js` (panel / tracker / worker, no UI) — both bundles gitignored — auth, access state, the Supporter tip jar, resume sync. Nothing in the app depends on it
- **Convex backend (optional)**: `convex/` — auth config + resume schema/functions

## Common commands

### Install JS deps

The extension runs without Node at runtime, but the repo uses npm to manage dependencies (and to bundle `cloud-sync.js` + update the vendored jsPDF build).

```sh
npm ci
# or
npm install
```

### Build the Clerk bundle

`src/cloud-sync.js` (sign-in, access state, Supporter plan, resume sync) is bundled by esbuild into **two** outputs at the repo root (both gitignored). Required env vars (`CLERK_PUBLISHABLE_KEY`, `CONVEX_URL`) are injected at build time, and a `__CLERK_UI__` define decides whether Clerk's UI (≈1.9 MB of React) is bundled at all:

| output                 | `__CLERK_UI__` | loaded by                        | size   |
| ---------------------- | -------------- | -------------------------------- | ------ |
| `cloud-sync.js`        | `true`         | `options.html`                   | ~2.8 MB |
| `cloud-sync-core.js`   | `false`        | `sidebar.html`, `tracker.html`, `background.js` | ~0.9 MB |

The UI build is the only place `@clerk/ui` is imported. **Keep that import inside `if (__CLERK_UI__)`** — a `HAS_CLERK_UI`-style const does not help, because esbuild resolves dynamic imports before its minifier folds the constant, so the whole UI ends up in both bundles. See `.env.example` and `package.json` → `scripts/build-clerk.mjs`.

```sh
cp .env.example .env.local
# fill in your own Clerk + Convex values
npm run build:clerk
```

### Update vendored jsPDF

`sidebar.html` loads jsPDF from `libs/jspdf.umd.min.js` (vendored). If you bump `jspdf`, copy the built artifact into `libs/`.

```sh
npm install jspdf@latest
cp node_modules/jspdf/dist/jspdf.umd.min.js libs/jspdf.umd.min.js
```

### Rebuild the skill lexicon / run the engine tests

```sh
npm run build:lexicon   # downloads O*NET 31.0 CSVs -> libs/skills-lexicon.js
npm run build:titles    # downloads O*NET job titles -> libs/title-directory-global.js
npm run build:locations # downloads GeoNames cities15000 -> libs/location-directory-global.js
npm run test:access   # free-access guard: no session/plan gate, sync needs a session only
npm run test:align      # determinism + no-invented-numbers checks (no network)
npm run test:render     # PDF layout: one-page fit, margins, pagination, duplication
npm run test:directories # title/location matching, selection, learning (no network)
npm run test:titles     # job-title extraction: ATS wrappers, candidates, iframes, fallback (no network)
npm run test:jobcards   # job cards: cleaning, on-screen ranking, listing guard, typeahead order (no network)
npm run test:jobcards-dom # job cards: the collector against a saved Indeed page in Chromium
npm run test:jdreview-dom # the job-details dialog in Chromium: chips, Tab, field independence
npm run test:timeline   # tracker daily buckets: applied-date precedence, local days, DST (no network)
```

### Update vendored LDRS loader

`tracker.html` loads the Newton's Cradle loader from `libs/ldrs-newtons-cradle.js` (vendored esbuild bundle of the `ldrs` web component, used as the plan-check loader in the Job Tracker header). If you bump `ldrs`, rebuild the bundle:

```sh
npm install ldrs@latest
npm run build:ldrs
```

### Run / debug in Chrome

No dev server.

- Load as unpacked extension: `chrome://extensions` → Developer mode → **Load unpacked** → select repo root
- After edits, click **Reload** on the extension card

Debugging:

- **Service Worker**: extension card → **Service worker** (Inspect)
- **Side panel**: right-click inside the panel → Inspect (the panel keeps running while you edit)
- **Content Script**: target page's DevTools console

### Convex backend (optional)

```sh
npx convex dev
```

Requires `CONVEX_DEPLOYMENT` in `.env.local`. Generated code goes to `convex/_generated/` (gitignored).

### Tests / lint

`npm run test:access` (free-access guard: no `signin_required` / `plan_required` gate, the worker always allows, sync needs a session only, no access window or trial plumbing, the tracker has no lock, the docs say sign-in is optional), `npm run test:align` (determinism, no-invented-numbers, parser fixtures, normalization), `npm run test:render` (Double Sided one-page fit, no text below the page margin, Academic CV pagination + footer, no duplicated projects), `npm run test:formfill` (form filler matchers and the resume → profile map), `npm run test:formfill-dom` (form filler detection and filling against BambooHR/Ashby/Lever markup in Chromium), `npm run test:pdfstore` (file shelf URL keys and eviction rules), `npm run test:jdcorrections` (remembered job details: exact/path/signature lookup, legacy entries, dedupe), `npm run test:companydir` (company sanitization, matching, learning, persistence, failure fallbacks), `npm run test:directories` (title/location sanitization, abbreviation matching, multi-location selection, conservative rewrites, learning, bundled datasets), `npm run test:titles` (job-title extraction: ATS wrappers, separator handling, candidate arbitration, frame-only pages, resume-subtitle fallback), `npm run test:jobcards` (job-card cleaning, on-screen ranking, listing guard, typeahead order), `npm run test:jobcards-dom` (the card collector against a saved Indeed page and a generic openings list in Chromium), `npm run test:jdreview-dom` (the dialog: listing note, chips, Tab completion, field independence, Escape, the picked card URL), `npm run test:timeline` (tracker timeline: applied-date precedence, local-day keys, 30-day window, month rollover, DST), `npm run test:resumehtml` (the paper sheet: every populated section, escaping, empty sections, no invented values) and `npm run test:feedback` (feedback validation, payload, error mapping) are the automated checks. No linter. Otherwise: load unpacked, generate signed out, inspect the PDF + the service worker console.

### Versioning & changelog

**On every `manifest.json` version bump, you MUST also update `CHANGELOG.md`** and the side panel "What's New" announcement:

1. Bump `manifest.json` → `version`.
2. Add a new top entry to `CHANGELOG.md` (`## [X.Y] — YYYY-MM-DD`) summarizing the change under Added / Changed / Fixed / Removed. Newest first.
3. Update the side panel "What's New" modal: `ANNOUNCEMENT_VERSION` + `ANNOUNCEMENT_SEEN_VALUE` in `sidebar.js` and the modal copy in `sidebar.html` (`#whatsNewModal`). The modal shows once per version.
4. Build the store zip: `npm run build:clerk` first (if `src/cloud-sync.js` changed), then `npm run build:zip` to write `dist/pocketresume-vX.Y.zip` from the runtime file list — see "Store build" below.

### Store build (zip)

Chrome Web Store upload = a zip with `manifest.json` at the root and **only runtime files**. Include:

`manifest.json`, `background.js`, `content.js`, `form-filler.js`, `form-profile.js`, `feedback.js`, `sidebar.html`, `sidebar.js`, `pdf-store.js`, `options.html`, `options.js`, `tracker.html`, `tracker.js`, `tracker-timeline.js`, `resume-renderers.js`, `resume-emphasis.js`, `resume-pdf.js`, `resume-html.js`, `swarm.html`, `swarm.js`, `resume-align.js`, `resume-parse.js`, `resume-health.js`, `resume-letter.js`, `skill-lexicon.js`, `company-directory.js`, `company-directory-store.js`, `directory-core.js`, `directory-store.js`, `job-title-directory.js`, `job-title-directory-store.js`, `job-location-directory.js`, `job-location-directory-store.js`, `feature-video.js`, `feature-video.css`, `cloud-sync.js`, `cloud-sync-core.js`, `icon.png`, `libs/` (theme.css, fonts, agent-build, logo-mark, jsPDF, ldrs loader, animations, skills lexicon, global company/title/location directories), `assets/tour/`.

Exclude: `node_modules/`, `dist/`, `.git`, `.github/`, `convex/`, `scripts/`, `src/`, `store-assets/`, `redesign/`, `models/`, `*.md`, `package*.json`, `.env*`. Output to `dist/pocketresume-vX.Y.zip`.

`scripts/build-zip.mjs` (`npm run build:zip`) owns that list, reads the version from `manifest.json`, fails loudly if a runtime file is missing (e.g. you forgot `npm run build:clerk`), and prints the archive contents. Prefer it over zipping by hand — the file list has to match the `manifest.json` script graph, and a zip missing `cloud-sync-core.js` kills the service worker on boot.

`store-assets/permissions.md` holds the Chrome Web Store permission justifications for `sidePanel` and `unlimitedStorage`: a short paste-ready block per permission plus the code evidence (file:line) a reviewer can check. **Update it when the manifest permissions, the shelf or the storage limits change** — the line references are the point of it. The privacy policy's *Permissions* section carries the same wording in user-facing form.

### Store listing assets

`store-assets/` holds everything the store listing needs. Regenerate it with **`npm run build:store-assets`** (`capture.mjs` → `render.mjs` → `render-tiles.mjs`):

- `capture.mjs` loads the **real** `sidebar.html` / `options.html` / `tracker.html` from `file://` behind a stubbed `chrome.*` + `CloudSync`, seeds `sample-data.mjs`, generates the actual PDFs, and writes `captures/*.png` at 2–3× DPR. The stub answers as a **signed-out free user** (`FREE_ACCESS`), so the shots show what a first launch looks like; keep it that way — a capture that requires a plan would advertise a gate the app no longer has.
- `render.mjs` composites the 5 `templates/*.html` into `screenshots/*.png` at 1280×800; `render-tiles.mjs` renders the 440×280 and 1400×560 promo tiles.
- The templates are **paper and ink** and link `libs/theme.css` directly, so the marketing frames and the app share one palette. Do not reintroduce the old dark-glass frames: the screenshots must look like the product.
- Seeded UI state that keeps the shots clean: `jdReviewDisabled: true` (otherwise the job-details dialog holds the run for 30 s), `growthRatingPrompt` / `growthSharePrompt` converted (otherwise a prompt covers the panel), `lastSeenAnnouncement` at the current version, `animationsEnabled: false`.
- `listing.md` is the paste-ready store copy: short description, detailed description, What's new, asset table, and the claims to avoid.

## High-level architecture

### Resume form + local parser (v10.0)

1. **Settings page** (`options.js`, loaded as `type="module"`) imports `resume-parse.js`.
2. **Paste flow**: `#rfParseBtn` → `parseResumeText(text)` → `normalizeResumeProfile(...)` → `resume._draft`, `resume.legacyContent = text`, `resume.parseReview = { warnings, parsedAt }`. The form re-renders from the draft.
3. **Form editor** (`renderTabContent`): header (name, headline, email, phone, location, links), summary, skills, repeatable experience / projects / education, certifications. Inputs mutate `resume._draft` through `data-rf-*` attributes handled by delegated `input`/`click` listeners.
4. **Save Settings**: `saveCurrentTabToState()` serializes each `_draft` with `serializeProfile()` (normalizes, recomposes `contact` from email/phone/location/links) into `resumes[].jsonContent`, then `getSettingsPayload()` persists.
5. **Migration**: on load, any resume with `content` but no `jsonContent` is parsed, stored, and flagged `parseReview`. The form shows a review banner with a **Looks right — confirm** button; confirming clears `parseReview` and sets `parseConfirmedAt`.
6. **JSON is hidden** from the main UI. Advanced → JSON shows the serialized profile plus Copy / Apply / Refresh.
7. **The parser card is conditional** (v10.9). `renderTabContent` only emits the paste card (`#rfPasteInput` / `#rfParseBtn`) when the draft is empty — `draftHasContent(profile)` in `options.js` treats name, subtitle, email, phone, location, summary, links, skills, experience, projects, education or certifications as content. With content present, the card is replaced by a `#rfShowPaste` link ("Paste / import an existing resume") that sets the module-level `pasteRevealed` flag and re-renders. Parsing resets the flag, so the card hides again once the form is filled. Switching or adding a resume tab resets it too. The setup tour targets `#rfPasteInput` / `#rfParseBtn`, so `renderTourStep` force-reveals the card when those steps are reached (`PASTE_TOUR_TARGETS`) — otherwise the step is silently skipped.
8. **Duplicate (v10.19.0).** The label row carries a `#duplicateTabBtn` next to `#deleteTabBtn`. It flushes the cover letter, serializes the active draft, then `duplicateResumeEntry(source)` clones the entry: `jsonContent` / `content` / `legacyContent` / `icon` / `parseReview` / `parseConfirmedAt` / `coverLetter` are copied, `healthReport` → null, `healthCooldownUntil` / `coverLetterCooldownUntil` / `fitNoticeDismissed*` → 0, `id` and `updatedAt` are new, and `_draft` is a **deep clone** so editing the copy cannot touch the master. The copy is appended, becomes the active Settings tab and is never auto-selected for the panel (`selectedResumeId` is untouched). `copyLabelFor` gives it a unique `X (copy)` / `X (copy 2)` label, capped at the 40-char input limit. `MAX_RESUMES` (3) caps the slots: at the cap the button renders `disabled` and the `+` tab button disappears.

### Generation pipeline (main user flow, v10.0 — deterministic)

1. **User clicks Generate** in the side panel (`sidebar.js` → `runGeneration('resume' | 'cover-letter')`).
2. `refreshGate()` resolves `{ state: 'setup' | 'review' | 'ready' }` from the stored resumes — there is **no session or plan gate**: `#setupCard` (no resume yet) and `#reviewCard` (unconfirmed parse) stop the run, nothing else. `currentAccess()` is read only for the account button and the supporter nudge.
3. Panel sends `chrome.runtime.sendMessage({ type: 'GENERATE', payload: { tabId, resumeStyle, resumeId, output } })`.
4. **Background** (`background.js`, no provider layer):
   - `getGenerationAccess()` always returns `{ allowed: true, signedIn, isSupporter }`; it reads the page-published `proAccessCache` snapshot for the session/supporter flags only.
   - Requires `resumes[].jsonContent`; blocks with `review_required` while `parseReview && !parseConfirmedAt`.
   - Requests page content from the content script (`GET_PAGE_CONTENT`), injecting `content.js` if needed.
   - `parseJobPosting(...)` → `alignResumeJson(profile, jd, { lexicon, styleConfig })`.
   - When `output !== 'resume'`, builds the letter from the selected resume's `coverLetter` (legacy fallback: `universalCoverLetter`) via `buildCoverLetterFromTemplate(...)`.
   - Replies `{ status: 'success', data, coverLetterData, coverLetterStatus, report, jobMeta, pageUrl }`. `pageUrl` comes from the content script (`GET_PAGE_CONTENT` / `GET_PAGE_URL`), not from `tab.url` — the panel does not hold the `tabs` permission, so the URL is read from the page itself.
5. Panel parses `data`, then opens the **job details review** (below), then calls `saveApplicationToTracker(...)`, then renders the PDF (`resume-pdf.js` / `resume-renderers.js`) unless `output === 'cover-letter'`, and the letter when requested. Both are stored in the **file shelf** (see below); they are only written to disk when the *Download too* toggle is on.
6. Statuses (`review_required`, `needs_resume`, `needs_json`) re-render the gate cards; everything else goes through `setError` → `#errorModal`. `signin_required` / `plan_required` no longer exist — `npm run test:access` fails if they come back.

### Job details review (v10.10)

After the align finishes and **before** anything is written to disk, the side panel opens `#jdReviewModal` with the JD fields it extracted: job title, company, location, recipient (`sidebar.js` → `showJdReview(jobMeta, report)`). The dialog is editable, so a wrong company can be fixed on the fly.

- **Four editable inputs**: `#jdTitleInput`, `#jdCompanyInput`, `#jdLocationInput`, `#jdRecipientInput`. `#jdKeywordChips` shows the keywords matched from the posting read-only (`report.matched`), with the skills added to the resume marked `+` (`report.skillsAdded`, `report.skillsAddedUnverified`).
- **Suggestion chips for all three fields (v11.3.0)**: `#jdTitleCandidates`, `#jdCompanyCandidates` and `#jdLocationCandidates` share one renderer in `showJdReview` — the current value first, case-insensitive dedupe, active state on the current value, the row hidden unless there are 2+ entries. Title and location chips come from the page candidates; company chips come from `parseJobPosting` → `companyCandidates` (`JSON-LD hiringOrganization`, labeled `Company:` lines, ATS/page-title suffixes, `og:site_name` when it is not a job-board brand), attached as `companyMeta.candidates`. A dashed `.jd-location-candidate.directory` chip adds the directory's canonical pick from `companyMeta.suggestion` / `locationMeta.suggestion`; clicking it fills the field, stops the auto-save timer and marks the field edited, so saving learns the posting's own wording as an alias.
- **Listing pages (v11.4.0)**: on a job board the suggestions are the page's own job cards, in on-screen order. `content.js` → `collectJobCards()` finds every card (title selectors such as `[class*="job-title"]`, `[id^="jobTitle-"]`, `a[id^="job_"]`; the card is the smallest ancestor holding one title), reads title / company / location from the card's own elements with a reading-order fallback (`completeCardFromLines`), and records each card's `top` / `bottom` against `window.innerHeight`. Every frame answers `COLLECT_JOB_CARDS`; `background.js` merges them top frame first (`mergeFrameJobCards`) and ranks them by visible area, then distance, then DOM order. `job-cards.js` cleans the values (`cleanJobTitleCandidate`, `sanitizeCompanyName`, `sanitizeLocation`), drops the rating and the "(River North area)" tail, and decides with `isListingPage`: 2+ cards, **no declared JobPosting**, and either 5+ cards or no extracted page title. On a listing `applyListingCard` makes the most visible card the default title/company/location, `pickPreferredLocation` gets an empty master location (the resume's city must not pick another card), and `jobMeta.jobCards` carries the ranked list to the panel. The typeahead (`createTypeahead`) filters by prefix → every word → substring, ↑/↓ moves, Tab fills and moves on, Enter fills without saving, Esc closes only the list. Picking a card fills only its own field (a location pick never rewrites the company) and is a **choice, not a correction** (`analyzer.pick`): only typed edits are learned, measured against the value the edit started from. Listing pages skip `jdCorrections` and never write them, and the tracker entry uses the picked card's URL.
- **30-second auto-save**: the countdown starts when the dialog opens. The first keystroke in any field **stops the timer completely** (`stopTimerOnEdit`), so an edit is never overwritten. On timeout the dialog saves with whatever is in the fields. Cancel / Esc / backdrop resolves `null` → the run aborts: no PDF, no tracker entry.
- **Edits flow downstream**: `applyJdOverrides(resumeData, values, previousMeta)` patches `position` + `subtitle` (title), `company`, `location` (+ the contact line, via `swapContactLocation`), and `recruiterName` on the aligned resume, so the PDF header, the contact line and the tracker entry all use the corrected values. An emptied field only clears the resume when it still holds the previously extracted value, so the user's own headline is never wiped.
- **Cover letter re-render**: the letter is rebuilt through the existing `BUILD_COVER_LETTER` background message with `{ company, role, recipientName, applicantName, applicantContact }` — the template logic stays in `resume-align.js` (`buildCoverLetterFromTemplate`), never duplicated in the side panel. If the rebuild fails, the original letter is kept.
- **Order inside the loops**: the review runs inside the `playResumeLoop` / `playCoverLetterLoop` callback, before `renderResumePdf` / `generateCoverLetterPDF`. The status channel stays `generating` while the dialog is open and flips to `success` only after the file is saved.
- **Opt out**: `jdReviewDisabled` (boolean, default false). The dialog's *Don't ask again* checkbox sets it; Settings → Interface → *Review extracted job details* writes `jdReviewDisabled: !checked` and brings it back.
- **Remembered corrections (v10.18.0)**: `jd-corrections.js` owns the memory (`window.PocketResumeJdCorrections`, same pattern as `pdf-store.js`; `sidebar.js` is a classic script). An entry is `{ fields: { title?, company?, location?, recruiterName? }, updatedAt, urlKey, looseKey, signature }` — only the edited fields — and legacy flat entries (`{ title, updatedAt }`) still read. Lookup order: **exact `urlKey`** (`origin + path + query`, tracking params stripped, hash dropped) → **`looseKey`** (`origin + path`, so a session param or a changed query cannot lose the fix) → **`signature`** (`raw title + raw company` of the extraction, unique match, younger than 12 h, so `/jobs/123` → `/jobs/123/apply` still matches). `sidebar.js` also keeps the last resolved correction in memory and reuses it when the fresh extraction's raw signature matches, which covers a URL change inside one panel session. `saveJdCorrections(url, extracted, values)` measures the delta against the **fresh extraction**, so a carried-over correction is never dropped as "unchanged"; an empty delta deletes the entry. Capped at the 10 most recent postings. `maybeShowJdReview(jobMeta, report, url)` merges the corrections over the extraction (`mergeJdCorrections`) and pre-fills the dialog; the `changed` flag still compares against the fresh extraction, so a carried-over fix re-renders the letter and patches the resume. `coverLetterPayload` patches company/recipient/paragraphs into the letter when `BUILD_COVER_LETTER` cannot rebuild it. With the dialog disabled the merged values are still returned and applied.

### Side panel + file shelf (v10.12)

The popup became a **Chrome side panel** (`chrome.sidePanel`). `manifest.json` declares `"sidePanel"` + `"side_panel": { "default_path": "sidebar.html" }` and **no** `action.default_popup`; `background.js` calls `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` on install/startup so the toolbar button opens the panel. `popup.html` / `popup.js` were renamed to `sidebar.html` / `sidebar.js` (git history keeps the rename). `minimum_chrome_version` is **114**.

Layout: `.shell` is a flex column — sticky header, `.main-scroll` (the only scrolling region), pinned `.app-footer` with the ready-made upload control. The panel width is user-controlled (roughly 320–600 px), so no fixed pixel width may come back; the `@media (max-width: 370px)` block floats the NEW badges and shrinks the row labels so nothing truncates at the narrowest width.

The header is compact: an 18px `libs/logo-mark.svg` (still links to pocket-resume.xyz), the `PocketResume` wordmark in Fraunces at ~0.82rem, then the status stamp, the theme toggle and the error button. **There is no tagline** — the `.tagline` element and its `#websiteLink` handler were removed in v10.20.0. The header sits on a hairline rule, not a card.

Panel order (top → bottom): style picker → Generate Resume → Generate Cover Letter → JD match line → **Settings / Track** → **Tracker / Fill Form** → Form Filler cards → **Files** (the shelf, under the four buttons) → pinned upload row. Keep the shelf under the nav rows: it sits directly above the upload control.

**Generated PDFs live in the panel, not in Downloads.**

- `pdf-store.js` (ESM module, also exposes `window.PocketResumePdfStore`) owns the shelf. Storage key `generatedPdfs` = `{ version, urlKey, url, title, company, items: [{ id, kind: 'resume' | 'cover-letter', filename, mime, size, dataUrl, pinned, origin: 'generated' | 'upload', createdAt }] }` in `chrome.storage.local` (base64 data URL; the manifest carries `unlimitedStorage`).
- `savePdfDocument(doc, filename, meta)` in `sidebar.js` is the single write path (also `window.PocketResumeSavePdf`, used by `resume-renderers.js`). It stores the blob, optionally downloads it (see below) and re-renders the shelf. `downloadPdfDocument(doc, filename)` is the old `chrome.downloads` path, used by the *Download too* toggle and the per-card download button.
- **Pinned ready-made uploads** (`addPinnedPdf` / `setPinned`): the footer upload control keeps a PDF the user already has, for applying without tailoring. `pinned: true` means it survives a posting change, a generated file never replaces it (kind dedupe ignores pinned items), and `clearStore()` keeps it. Unpin makes it an ordinary posting file again; delete removes it. Pinned cards sort first and carry `.file-card.pinned`.
- **Eviction rule** (`planStore` in `pdf-store.js`): the shelf holds **one posting at a time**. Same posting URL → only the same kind is replaced (a new resume replaces the old resume, the letter stays). Different posting URL → the previous posting's files are dropped and the new file is stored. Pinned uploads are never dropped. The URL key is `origin + path + query` with tracking params stripped (`normalizeUrlKey`), the same rule as `jdUrlKey`.
- **A new posting never inherits the old label** (`savePdf` in `pdf-store.js`): when the posting changes, `url` / `title` / `company` come from the new file only. An empty title or company means *unknown*, never *the company from the last posting* — otherwise the shelf keeps naming the previous job.
- **The shelf title** (`#filesTitle` in `sidebar.html`) shows `company · title` for the posting the files belong to, or *Ready-made resume* when only pinned uploads are stored. `setFilesTitle()` in `sidebar.js` **typewrites** it whenever it changes, with a blinking caret (`#filesCaret`); `filesTitleValue` guards against re-animating on every render. `#filesHint` carries the status line under it ("Drag it onto the page — or tap Attach." / "Not this page — these files belong to the posting above." / "Ready-made resume — tap Attach on any application.").
- **Swap feedback**: when the posting changes, `renderFiles()` sets `.replaced` on `#filesList` (the cards animate in with `fileCardIn`, staggered), the title flashes (`filesTitleSwap`), and the hint shows "Replaced the files from the previous posting." for 4 s. `filesSeen` keeps the first paint of a panel session from counting as a swap.
- **Drag out**: each card is `draggable`; `dragstart` puts a real `File` on the data transfer (`dataTransfer.items.add(file)`), the file name as `text/plain` and a private `application/x-pocketresume-file` id, in that order — some engines refuse more text once a file item is in the list. **Chromium throws away the bytes of a page-built `File` once the drag crosses renderers** (panel → page), so the drop arrives with a name and no content.
- **The drop bridge (v10.17.0)**: `content.js` listens for `dragover`/`drop` in the capture phase. A drag that carries `application/x-pocketresume-file` is **taken over**: `preventDefault` + `stopPropagation` (so the page never sees the empty file), then `GET_STORED_PDF` with the id (falling back to the `text/plain` name) asks the worker for the stored bytes and its `kind`, and the frame puts them on the upload field with `__PocketResumeForm.attachFile(...)`. A page with no upload field gets a toast instead. Normal page drags are untouched — the listener returns unless the private type is present. That is why the drag works on every Chrome build instead of only the recent ones.
- **Attach to the page (v10.17.0)**: every card also has an *Attach* button (first in the actions row). The panel sends `ATTACH_FILE_TO_PAGE` (`{ tabId, filename, kind, mime, dataUrl }`) to the worker, the worker broadcasts `ATTACH_FILE` to the tab, `content.js` hands it to `__PocketResumeForm.attachFile(...)` in every frame, and each frame replies with its own `ATTACH_FRAME_ATTACHED` runtime message. The frame picks the upload field by kind (resume / cover letter), label, visibility and `accept`, skips honeypots, sets the file through the native `HTMLInputElement.prototype.files` setter and fires `input` + `change`. The panel shows the outcome in `#filesHint`. Nothing is uploaded anywhere — the bytes go from `chrome.storage.local` straight into the page.
- **A form with two upload fields keeps them apart.** The shelf item's `kind` travels with both attach paths (the *Attach* button's message and the `GET_STORED_PDF` reply the drop bridge reads). `attachFile` scores a field that names the requested kind above one that does not, and a cover letter never lands in a field labelled *Resume*: the two fields on an Ashby application scored the same for both files, so the first input in the DOM took everything and the cover letter replaced the resume. When the file has a kind and every upload field names the other one, the attach is refused (`reason: 'kind-mismatch'`) and the page toast says so instead of overwriting. A drop also carries the element under the pointer (`target`), so two generic *Upload file* fields are told apart by where the file was dropped.
- **The page's consent prompt is pointed out.** Some application forms hold every upload behind a privacy-agreement dialog that only opens once a file is picked (Eightfold: `onBeforeUpload: () => ensureConsent().then(c => null !== c)` — a cancelled or unopened prompt returns `LIST_IGNORE` and the file is thrown away with no error). After `attachFile`, `watchForPrompt()` polls for ~2 s for a dialog that was not visible before, scrolls it into view, outlines it with `.pr-flag` and changes the toast to *"… — answer the page's prompt to finish"*.
- **Delete**: every card has a `×` button, and the *Clear* button removes the posting's files (pinned uploads stay). There is no drop-to-delete target anymore.
- **Upload a ready-made resume**: `#uploadResumeInput` in the pinned footer (`accept="application/pdf"`) → `uploadReadyMadePdf` validates the type and `MAX_PDF_BYTES`, reads the file as a data URL and calls `addPinnedPdf`. The PDF never leaves the device; it is attached with the same *Attach* button or drag path as a generated resume.
- **Download too**: `downloadOnGenerate` (boolean, default false). The toggle sits next to the file list and in Settings → Interface → *Also download the PDF*. When true, generation writes the PDF to disk **and** keeps it in the panel.
- `GET_ACTIVE_PAGE` (background) returns the active tab's URL from the content script, so the panel can flag files that belong to another posting without the `tabs` permission.

Tests: `npm run test:pdfstore` (`scripts/test-pdfstore.mjs`) covers the URL key, the eviction rules, pinned uploads (survive a posting change, coexist with generated files, survive Clear, unpin restores eviction) and the no-inherited-label rule.

### Track without generating (v11.1)

The panel's second row pairs **Settings** with **Track** (Quick Download moved to Settings). Track exists for applications sent with a premade resume: the posting never goes through `GENERATE`, so the tracker would otherwise miss it.

1. `#trackJobBtn` → `trackCurrentJob()` queries the active tab and sends `TRACK_JOB` (`{ tabId }`) to the worker. No session, no plan, no `jsonContent` requirement.
2. `background.js` → `resolveJdDetails(parseJobPosting(...), page, masterLocation)` — the same company/title/location resolution `runAlign` uses, with the selected resume's location only as a *preference* among the posting's own candidates. Replies `{ jobMeta, report: null, pageUrl, pageTitle }`.
3. The panel opens the job-details dialog with `maybeShowJdReview(..., { force: true })` — **Track always shows the dialog**, even when `jdReviewDisabled` is on; that setting keeps its generation-only meaning. Corrections are merged as usual and learned on save.
4. On confirm, `saveApplicationToTracker({ company, position: values.title, location, recruiterName }, tab, null, null, 'tracked')` writes the entry; cancel/Esc writes nothing.
5. `refreshTrackButton()` labels the row **Tracked** (green) when `applications` holds an entry whose normalized URL matches the active page, otherwise **Track**. It runs on load, on `GET_ACTIVE_PAGE`, on `applications` storage changes, and after both generation save paths, so Generate and Track agree. Clicking a Tracked row reopens the dialog and updates the existing entry.
6. **The upsert matches on normalized URL regardless of status** (`urlKeyOf` → `normalizeUrlKey`), so re-tracking an application that already moved to Applied/Interview updates it instead of adding a duplicate; status, dates, notes and `resumeIdUsed` are preserved.

### Side panel status channels (v10.9, restyled in v10.20)

The side panel runs **three independent** status channels, each a body attribute that drives the status treatment in `sidebar.html`:

| attribute | writer | states |
| --- | --- | --- |
| `body[data-status]` | `setStatus()` (resume path) | `idle` / `generating` / `success` / `failure` |
| `body[data-fill-status]` | `setFillStatus()` (form filler) | `filling` / `fill-success` / `fill-failure` |
| `body[data-letter-status]` | `setLetterStatus()` (cover letter) | `generating` / `success` / `failure` |

**Every channel needs its own CSS rules.** There are two visuals, and each channel writes its own block for both:

1. `.glow-line` — a 2px ink rule pinned to the top edge: ink while working, `--accent-green` on success, `--accent-red` on failure.
2. `.header-stamp` — the mono status stamp in the header. Each channel sets `--stamp-text` / `--stamp-ink` / `--stamp-wash` and one of its own `body[…] .header-stamp { display: inline-flex }` rules.

A new channel that writes only the attribute gets no rule at all — nothing shows. That is how the cover letter path once lost its colour. Keep the three channels separate so a resume run and a letter run never fight over the same stamp.

The old `.glow-bloom` element is still in the markup and is `display: none`; there is no colour bloom in paper and ink.

The options page has its own, simpler channel: `showStatus(text, type, autoHideMs, { blocking })` sets `body[data-status]` to `loading` / `success` / `error` and drives the inline status card. `blocking: true` (the default) dims and freezes the page behind the overlay; pass `{ blocking: false }` for long provider calls that should not lock the page. It no longer repaints the page accent — `--accent-rgb` is pinned to ink.

### Onboarding flow (v10.0, free in v11.0)

1. Everyone reaches the panel signed out. Generation is never blocked on a session or a plan: the only blocking cards are `#setupCard` (no built resume) and `#reviewCard` (unconfirmed parse). The header's `#accountBtn` reads **Sign in** / **Account** / **Supporter** and deep-links to Settings — the side panel bundle has no Clerk UI, so calling `signIn()`/`signUp()` there only throws.
2. Users without a built resume see `#setupCard`: build resume → cover letter → save, plus the note that everything is free and an account is only for sync.
3. The options spotlight tour (`TOUR_STEPS`) walks: optional sync → paste → parse → cover letter → save.
4. "Setup complete" card still appears once (`onboardingCompleted`) with the feature-tour offer.
5. The supporter nudge (`#accessReminder`) shows once, after the first generated resume, only when the user is not a Supporter. Dismissal writes `supporterNudgeSeen`; there is no countdown and no deadline.

### Build simulation toggle (v10.3, narrowed in v10.20)

`animationsEnabled` (Settings → Interface → *Build simulation*, default true) controls **only** the swarm build animation. `motionOn()` in `sidebar.js` is `animationsEnabled && !prefers-reduced-motion`, and `playSwarmSheet` is its only consumer. Generation itself never waits on it: with the toggle off the PDF is saved immediately and the sheet is never shown.

It does **not** touch the rest of the UI. `html.no-motion` was removed in v10.20 along with the `generateBtn` typewriter scramble — turning the toggle off used to zero every CSS animation across all three pages, which made a "build simulation" switch disable hover motion. The only global motion control left is `@media (prefers-reduced-motion: reduce)`, which every page and agent-build itself respect.

The Resume health check loader is a webp background image and never routes through the gate, so it keeps animating on purpose (it waits on a remote model).

### Feature tour video (hidden in v10.0)

Frames were captured against the old BYOK UI and the entry points (`#featureVideoBtn`, setup-card offer) are removed until `npm run build:tour` is re-run against the new side panel/options UI. `feature-video.js`, `assets/tour/`, and the capture script remain in the repo.

### Resume Health Check (Beta)

Opt-in rule-based checker in the Settings sidebar (`#resumeHealthDetails` → `#healthPanel`). Sends redacted `jsonContent` to a hardcoded provider chain — **Pollinations** (`https://text.pollinations.ai/openai`, no key, `reasoning_effort: low`) first, then local **Ollama** (`http://localhost:11434/v1/chat/completions`, model `llama3.2`). Endpoints, model, and fallback order are constants in `resume-health.js` — there is no provider UI and nothing user-editable. Enabling the check is the only consent step; it requests the `http://localhost:11434/*` optional origin for the fallback. Failures on the first provider fall through automatically (each provider gets its own 60 s timeout). Results are stored per resume as `healthReport` (`baseScore` + live `score`, `provider`, `providerLabel`, `model`, `issues[]` with `status: 'fixed'` tracking). Marking an issue fixed bumps the score locally (critical +8, warning +5, suggestion +3, capped at 100) and hides it; fixed issues never re-render. A re-check is blocked while any issue is open — the button says "Mark the remaining issues fixed" and no request goes out — and only unlocks when all issues are fixed (or the report went stale because the resume was edited). `resume.healthCooldownUntil` enforces a persisted 60 s cooldown per resume across reloads. No sign-in required.

### Feedback box (v10.13.0)

Settings → **Feedback** (`#feedbackDetails` in `options.html`) takes an email address and a message and sends them to the developer. No sign-in required, no plan check, and **nothing is written to `chrome.storage.local`** — the message is not persisted locally.

Path:

1. `feedback.js` (runtime ESM module) — `validateFeedback` → `buildFeedbackPayload` → `sendFeedback`. `mountFeedbackForm()` wires the Settings form: prefill from `applicationProfile.email`, else from the Clerk account when signed in, submit handler, status line, honeypot field, mailto fallback.
2. `CloudSync.sendFeedback(payload)` in `src/cloud-sync.js` → a **separate `ConvexHttpClient` with no auth** (feedback must work signed out, and must never wait on Clerk) → `client.action('feedback:submit', …)`.
3. `convex/feedback.ts` — the public `submit` action: honeypot check, email/message validation, rate limits, stores the row, then emails it through **Resend**.

Rules that matter:

- **The backend owns the inbox.** `convex/feedback.ts` stores every accepted message in the `feedback` table **and** emails it. The mail is a copy, not the source of truth — if Resend is down, the row is still there.
- **Actions have no `ctx.db`.** Convex actions cannot touch the database directly. `submit` reads the counts through `ctx.runQuery(internal.feedback.recentCount, …)` and writes through `ctx.runMutation(internal.feedback.store, …)` / `internal.feedback.markEmailed`. Those helpers must be **exported** for `internal.feedback.*` to resolve.
- **Internal helpers stay internal.** `recentCount`, `store` and `markEmailed` are `internalQuery` / `internalMutation` so a client cannot insert rows or read the table directly.
- **Abuse controls**: a hidden honeypot input (`#feedbackCompany`, off-screen — never `display: none`), 3 messages per email per hour, 20 messages per hour in total. Exceeding a limit throws `rate_limited`, which the UI maps to a friendly message.
- **What is sent**: the email, the message, the extension version and the browser user agent, plus the **page URL only if the user ticks *Include the page I'm on***. Never resume content, job-posting text, or page content.
- **No new permission.** `https://*.convex.cloud/*` is already a host permission, and the same deployment URL is reused, so `manifest.json` does not change. No `CONVEX_SITE_URL`, no new build-time env var.
- **Owner setup** (server side, never in the bundle): `npx convex env set RESEND_API_KEY re_…`, `npx convex env set FEEDBACK_TO_EMAIL you@example.com`, optional `FEEDBACK_FROM_EMAIL` (defaults to `onboarding@resend.dev`, which Resend only allows to send to the account's own address), then `npx convex deploy`.
- **Fallback**: if the backend is unreachable or not configured, the form offers a prefilled `mailto:` to the owner address (`FEEDBACK_OWNER_EMAIL` in `feedback.js`).

Tests: `npm run test:feedback` (`scripts/test-feedback.mjs`) covers validation, payload build, error mapping and the mailto fallback.

### Skill directory (v9.1, silent daily refresh in v10.8)

- `skill-lexicon.js` parses O*NET CSVs (public, CC BY 4.0): `software_skills.csv` (31k rows → tool names with Hot/In-Demand flags), `essential_skills.csv`, `transferable_skills.csv`, merged with `CURATED_ALIASES`. `AMBIGUOUS_SKILL_KEYS` lists the entries whose spelling is also ordinary English (or a common product noun) so the aligner can demand case evidence. See `NOTICE`.
- Baseline snapshot: `libs/skills-lexicon.js` (`npm run build:lexicon`, ~8k terms, committed). Runtime updates go to `chrome.storage.local` as compact rows (`skillLexicon`) + `skillLexiconMeta`.
- Updates: `chrome.alarms` (`skillLexiconDaily`, 24 h) plus `onStartup`/`onInstalled` and the silent `ENSURE_SKILL_LEXICON` message that `options.js` / `sidebar.js` send on boot; runs when the stored copy is older than 24 h, resolves the current O*NET release, and only re-downloads the CSVs when the release changed. `https://www.onetcenter.org/*` is a required host permission, so there is no toggle, no prompt, and no manual Update button. Failures keep the last good copy and record `lastError` in `skillLexiconMeta` (not surfaced in the UI). No plan check.

### Company directory (v10.14.0)

The deterministic engine still extracts the employer from the DOM; the directory **resolves** that value and **learns** from corrections. No AI, no network during extraction, no rewrite of the engine.

**Modules**

- `company-directory.js` — pure engine (no `chrome.*`): `sanitizeCompanyName`, `comparisonKey` / `looseKey`, `buildDirectoryIndex`, `matchCompany`, `suggestCompany` (Jaro-Winkler + token containment), `resolveCompany`, `decideCorrection`, `applyCorrection`, `describeDecision`. Node-testable.
- `company-directory-store.js` — the `chrome.storage.local` layer: personal records, the global dataset, the cached index, the daily refresh, and `window.PocketResumeCompanyDirectory` for the panel (`sidebar.js` is a classic script, so it cannot `import` — same pattern as `pdf-store.js`).
- `libs/company-directory-global.js` — the bundled, read-only dataset (`COMPANY_DIRECTORY_BASE`, ~455 companies: canonical name, legal name, aliases, domains, parent company).

**Storage keys**

- `companyDirectory` — the personal directory: `[{ id, canonicalName, aliases[], domains[], directoryId, source: 'user', createdAt, updatedAt }]`. `directoryId` set ⇒ the record only adds aliases/domains to a **global** company (the global record itself is never modified); `directoryId: null` ⇒ a standalone personal company. Local only, never synced.
- `companyDirectoryGlobal` — the downloaded copy of the official list (overrides the bundled one).
- `companyDirectoryMeta` — `{ version, fetchedAt, count, lastError }`.

**Resolution (background, offline)**

`parseJobPosting` now also returns `companySource` (`structured` | `label` | `title` | `''`) — additive, the extracted value itself is untouched. `background.js` → `resolveExtractedCompany(jd, page)` → `resolveCompanyName(...)` matches exact canonical → exact alias → suffix-stripped normalized → domain (page host, only when nothing was extracted) and returns `{ value, originalValue, source, matchType, directoryId, confidence, suggestion }` as `jobMeta.companyMeta`. Only confidence ≥ `APPLY_CONFIDENCE` (0.9) rewrites `jd.company`; a **fuzzy match never rewrites anything** — it is a suggestion for the review dialog. Any throw keeps the raw DOM value: a broken directory never breaks extraction.

**Learning (panel, on the existing job-details review)**

The `#jdCompanyInput` in the JD review modal analyses the typed value against the directory (debounced, `sidebar.js` → `analyzeCorrection`) and renders an inline hint plus, for a near-match, an *Add as new* row (`#jdCompanyHint`, `#jdCompanySuggestion`). **The correction saves itself** — there is no *Save as alias* button and no confirmation step. On save (`finish(true)`) `saveDirectoryCorrection` resolves the store's learn function (`learnCorrection` / `learnTitleCorrection` / `learnLocationCorrection`) and writes: `known` → nothing beyond the raw DOM value as an alias, `suggest` → an alias of the suggested entry, `new` → a personal record with the old DOM value as its alias, `invalid` → nothing (the value still applies to the current application). Learning only runs when the user actually edited the field. With *Don't ask again* on, the same writes happen silently.

A `suggest` decision stores **both** the typed name and the raw page value as aliases, so the next posting from that employer resolves the raw DOM string on its own. Alias writes are deduped on the comparison key (`addAliasToEntry` / `upsertAliasForEntry` / `addAliasToLocationEntry`), including against an already-linked personal record of an official entry — a repeated correction never adds a second alias.

**Global dataset refresh**

Mirrors the skill lexicon: `chrome.alarms` (`companyDirectoryDaily`, 24 h) + `onStartup`/`onInstalled` + the silent `ENSURE_COMPANY_DIRECTORY` message that `options.js` / `sidebar.js` send on boot → `GET https://pocket-resume.xyz/data/companies.json` (host permission `https://pocket-resume.xyz/*`). The payload is validated before it can replace the working copy; a failure or a malformed payload keeps the last good copy and records `lastError`. The request carries no personal data. The bundled list always works offline.

**Management UI**

There is none: the directory is written by the review dialog only. The Settings lists (`#companyDirectoryDetails` and friends) were removed in v10.18.0 — corrections save themselves, and the stores stay the only readers/writers.

### Job title and location directories (v10.15.0)

Same model as the company directory, with two important differences: **official job titles are suggestions only**, and **locations can be chosen from several candidates**.

**Modules**

- `directory-core.js` — shared primitives: comparison keys, loose keys, Jaro-Winkler/token similarity, suggestion scoring, alias upsert. Pure.
- `directory-store.js` — the generic `chrome.storage.local` layer (personal records, global dataset, cached index, daily refresh). Each directory supplies its own normalizers/index builder.
- `job-title-directory.js` — pure title engine: `sanitizeJobTitle` (strips `Job Title:` labels, req IDs, remote/full-time tails), `cleanJobTitleCandidate` / `extractJobTitle` (candidate cleaning + arbitration, see "Title extraction"), `titleComparisonKey` (safe abbreviation expansion: `sr`→`senior`, `eng`→`engineer`, `swe`→`software engineer`; `Engineer II`/`III` stay distinct), `buildTitleIndex`, `matchTitle`, `suggestTitle`, `resolveTitle`, `decideTitleCorrection`, `applyTitleCorrection`, `describeTitleDecision`.
- `job-location-directory.js` — pure location engine: `parseLocation` (`City, Region[, Country]`, `Remote (Canada)`, `Hybrid — Toronto, ON`), `sanitizeLocation`, `buildLocationIndex` (full/city-region/city-country/city/alias keys), `matchLocation`, `suggestLocation`, `resolveLocation`, `pickPreferredLocation`, `decideLocationCorrection`, `applyLocationCorrection`.
- `job-title-directory-store.js` / `job-location-directory-store.js` — storage + `window.PocketResumeTitleDirectory` / `window.PocketResumeLocationDirectory` for the classic-script panel.
- `libs/title-directory-global.js` — bundled O*NET titles/aliases (~6.5k), built by `scripts/build-title-directory.mjs`.
- `libs/location-directory-global.js` — bundled GeoNames cities (~6.4k, population ≥100k or a national capital), built by `scripts/build-location-directory.mjs`. Region codes are state/province abbreviations for the US and Canada.

**Storage keys**

- `jobTitleDirectory` — personal title records `[{ id, canonicalName, aliases[], directoryId, source, createdAt, updatedAt }]`.
- `jobTitleDirectoryGlobal` — downloaded `titles.json` copy (overrides the bundled list).
- `jobTitleDirectoryMeta` — `{ version, fetchedAt, count, lastError }`.
- `jobLocationDirectory` — personal location records `[{ id, canonicalName, displayName, city, region, regionCode, country, mode, aliases[], directoryId, source, createdAt, updatedAt }]`.
- `jobLocationDirectoryGlobal` — downloaded `locations.json` copy.
- `jobLocationDirectoryMeta` — `{ version, fetchedAt, count, lastError }`.

All six are local-only and never synced.

**Title extraction (v10.16.0, offline)**

`content.js` → `extractStructuredData()` returns `titleCandidates: [{ value, source }]` from JSON-LD `JobPosting.title` (all postings), `og:title`, `twitter:title`, job-title class names (`job-title`, `job-ad-title`, `jobTitle`, `position-title`, `[class*="title"][class*="job"]`, …; container nodes that hold a heading are skipped and `innerText` is used), main/nav `h1`, main `h2`/`h3` and `document.title`, plus `headings` and `postingCount`. `structured.title` is **JSON-LD only** — `og:title` travels as its own candidate.

`background.js` → `mergeEmbeddedFrames(tabId, page)` broadcasts `COLLECT_FRAME_SNAPSHOT` with `chrome.tabs.sendMessage` and collects the `FRAME_SNAPSHOT_RESULT` runtime messages for ~250 ms (1.5 s hard cap). `manifest.json` declares `content.js` with **`all_frames: true`**, so the content script runs inside cross-origin iframes (Greenhouse `job_app`, HiBob, Lever) without a host permission; the content script only answers `GET_PAGE_URL` / `GET_PAGE_CONTENT` in the top frame, and every frame answers the snapshot request. When the best frame is not the top frame and looks like the posting (ATS host such as Greenhouse/Lever/Ashby/Workable/HiBob/iCIMS/Taleo/Workday/BambooHR, or a `JobPosting` block, plus >600 chars), its text, title, company, description and locations replace the thin top-frame page — that is how company career sites that embed a Greenhouse `job_app` iframe are read. Ad, captcha and messenger hosts are excluded.

`resume-align.js` → `parseJobPosting` sends all candidates plus the labeled `Job Title:` line and the first plausible body lines to `extractJobTitle({ candidates, company, locations, text })`. That function:

1. Cleans each candidate with `cleanJobTitleCandidate`: HTML entities, ATS wrappers (`Job Application for X`, `Apply for X`, `Jobs at X`, `Careers at X`, `X at Y`, `Company hiring X in City`), label prefixes, req IDs, `m/f/d` noise, employment type, remote/hybrid tails, trailing company/city (`(Calgary)` is only dropped when the page repeats the city on its own line), and duplicate trailing tokens produced by wrapper nodes.
2. Splits on top-level separators only (`|`, `·`, `•`, spaced `-`/`–`/`—`/`@`) with a parenthesis-depth counter, so `(Remote - Canada)` is never cut. A real two-part dash title (`Product Manager - Open Models`) is kept; `Company - Title` keeps the title segment.
3. Scores what survives (role head-noun, word count, chrome/company/location penalties) and ranks by score then source priority `label > jsonld > h1 > og > class > twitter > heading > doc-title > body`. A page-chrome candidate (`Careers`, `Jobs at Acme`, `Linear Jobs`, `CAREERS AT NVIDIA`) scores 0 and is dropped.
4. Returns `{ value, raw, source, confidence, candidates }`; `parseJobPosting` exposes `title`, `rawTitle`, `titleSource`, `titleConfidence`, `titleCandidates`.

**A missing title is valid output.** `parseJobPosting` no longer falls back to `Professional` or page chrome: `jd.title` is `''` when nothing validates, `alignResumeJson` skips `subtitle`/`position`, and `buildJobMeta` falls back to the resume's own `position`/`subtitle`. `resolveExtractedTitle` keeps the cleaned value for resolution and the raw DOM value as `originalValue`, so alias learning still maps the ugly string to your clean title.

`titleMeta` in `jobMeta` carries `source`, `extractionConfidence` and `candidates` on top of the directory fields. The review dialog renders the runners-up as `#jdTitleCandidates` chips and shows `#jdTitleNote` ("Read from the page heading — check it.") when confidence is below 0.6 and the source is not JSON-LD.

**Resolution (background, offline)**

`parseJobPosting` returns `locationCandidates` (all JSON-LD `jobLocation` entries, then labeled `Location:` / `Based in:` lines, then the single-place text fallback). `background.js` → `runAlign`:

1. `resolveExtractedTitle(jd)` → `titleMeta`. **Only a personal match rewrites `jd.title`**; an official O*NET match or fuzzy suggestion is stored for the dialog.
2. `pickPreferredLocation(jd.locationCandidates, masterLocationForProfile(profile))` → if a candidate matches the master profile location (city+region, then city), that candidate is used; otherwise the first candidate (the posting's primary location) wins. **The master location is never injected when the posting does not list it.**
3. `resolveExtractedLocation(jd)` → `locationMeta`. Only a personal location match rewrites the value; the posting's own wording is kept otherwise.
4. `buildJobMeta` exposes `titleMeta` and `locationMeta` (`candidates`, `selectedReason`, `selected`, `suggestion`).

Master location = selected resume `jsonContent.location` → first location-shaped `contact` segment → empty.

**Learning (panel, job-details review)**

`#jdTitleInput` and `#jdLocationInput` get the same hint + *Add as new* row as company (`#jdTitleHint`, `#jdTitleSuggestion`, `#jdLocationHint`, `#jdLocationSuggestion`). The typed value saves itself, exactly like the company field. `sidebar.js` uses one `createFieldAnalyzer(...)` for all three fields. Multiple locations render as `#jdLocationCandidates` chips and title runners-up as `#jdTitleCandidates` chips; clicking one fills the field, stops the countdown and marks the field as edited. *Don't ask again* still applies the merged values and learns title/location silently.

**Global dataset refresh**

`chrome.alarms` (`titleDirectoryDaily`, `locationDirectoryDaily`, 24 h) + `onStartup`/`onInstalled` + `ENSURE_TITLE_DIRECTORY` / `ENSURE_LOCATION_DIRECTORY` from `options.js` / `sidebar.js` → `GET https://pocket-resume.xyz/data/titles.json` / `locations.json`. Payloads: `{ version, updatedAt, source, titles: [{ id, canonicalName, aliases }] }` and `{ version, updatedAt, source, locations: [{ id, canonicalName, displayName, city, region, regionCode, country, aliases }] }`. Same failure rule: a broken or missing payload keeps the bundled copy and records `lastError`. The endpoints are not published yet, so the bundled lists are authoritative until they are.

**Management UI**

There is none (v10.18.0 removed the Settings lists). Title and location corrections are learned by the review dialog through `learnTitleCorrection` / `learnLocationCorrection`, exactly like the company directory.

### Cover letter per resume (v10.5, gated in v10.6)

Settings → **Cover letter** edits the **active resume tab's** letter (`resume.coverLetter = { greeting, body, signOff, updatedAt }`). The editor lives in the left panel, so switching resume tabs reloads it; pending edits flush before the switch. Under the hood, the dropdown writes to `resumes[activeTabIndex]`, bumps `updatedAt`, and auto-syncs.

Two write paths:

- **Generate letter** — sends `BUILD_AI_COVER_LETTER` (`{ resumeId }`) to the background, which calls `generateCoverLetterBody(jsonContent)` in `resume-letter.js`. Same provider chain as Resume Health: Pollinations (`https://text.pollinations.ai/openai`, no key, `reasoning_effort: low`) first, local Ollama (`http://localhost:11434/v1/chat/completions`, `llama3.2`) as the fallback. Contact details are redacted with `redactProfile`. Prompt asks for a general body only: 120–160 words, 3 short paragraphs, no greeting/date/sign-off, `{{company}}` and `{{role}}` kept for generation-time fill, no invented facts. The previous letter is kept if every provider fails. The write can take up to 60 s per provider, so `runGenerateCoverLetter` opens a non-blocking `loading` status (blue glow + spinner) before the request and replaces it with the green success or red error status afterwards.
- **Copy prompt** — copies the same body-only authoring prompt for an external assistant. Never gated.

**The gate (v10.6).** The background is the only writer of `resume.coverLetterCooldownUntil` (`COVER_LETTER_COOLDOWN_MS` = 60 s, exported from `resume-letter.js`). It refuses a request while the field is in the future (`{ status: 'rate_limited', retryAfterMs, cooldownUntil }`), sets it before calling a provider, and extends it to the provider's `Retry-After` on 402 or 60 s on 429 (capped at 15 min). Every reply carries `cooldownUntil`, so the options page just mirrors it — it never writes the cooldown before sending, or the worker could not tell a spam click from the in-flight request. The button shows `Wait Ns` with a 1 s countdown and a note; the value persists across reloads because it is stored with the resume. It is **local-only** — the Convex payload is explicit (`label`/`content`/`jsonContent`/`coverLetter`), so it never syncs. `runGenerateCoverLetter` also asks for `confirm()` before replacing a non-empty body.

The side panel's **Generate Cover Letter** sends `GENERATE` with `output: 'cover-letter'`; background renders the selected resume's letter through `buildCoverLetterFromTemplate(...)` into the shape `generateCoverLetterPDF` expects. That path is template-only, so it is not gated and makes no network call. A generated resume is never discarded because the letter failed. `openCoverLetterSection: { resumeId }` deep-links Settings to that resume's editor. The side panel reports the run through `setLetterStatus()` (`body[data-letter-status]`), which drives the same blue pulse / green settle / red failure glow as the resume channel — see "Side panel status channels" above.

### Form filler setup (Application Questions, v10.11)

The Form Filler is **live** again as of 10.11.0 and it is **deterministic**: no AI, no network, no provider call anywhere in the fill path. It fills only from answers the user saved once, and it never invents an answer.

1. **Questionnaire**: Options page → "Form filler" section (`#appProfileDetails`, left panel). Groups: Basics (first/last name, email, phone), Location (street, apt, city, state, postal code, country), Work eligibility (authorized / sponsorship / 18+ / relocate / remote preference — Yes/No selects), Preferences (salary amount + currency + period, start date, years of experience), Links (LinkedIn, portfolio, GitHub), opt-in **EEO self-identification** (gender, race, hispanic/Latino, veteran, disability — only used when a form asks; local only), and **Custom Q&A** (free-form question/answer rows matched by question text). The `appProfileStatePill` shows "Ready" / "Not set up".
2. **"Auto-fill from my resume"**: fully local. `handleProfileAutofill` in `options.js` parses the active resume (`jsonContent`, fallback `content`) and calls `profileFromResume(...)` from `form-profile.js` — a deterministic map of the resume onto the profile shape (name split on the last word, contact, `City, ST, Country` → city/state/country, links routed by domain, years of experience from the earliest start). It fills **empty inputs only**. It never derives work authorization, EEO, salary, street address or start date — those stay manual. The old `PROFILE_AUTOFILL` background message and its provider call are **gone**.
3. **Persistence**: saved as `applicationProfile` via the global Save Settings button. Completion = non-empty `firstName` + `lastName`.
4. **Entry points**: the side panel `#fillProfileCard` and the section's "Guide me" button all set `appProfileOnboarding: { active: true }` and open the options page; options consumes the flag and starts the **profile spotlight tour** (`PROFILE_TOUR_STEPS`, `tourOpenAt(step, 'profile')`). Saved answers keep working if the tour is skipped.
5. **No fill gating (v11.0)**: the Form Filler is free. The side panel reads `applicationProfile` and shows `#fillProfileCard` only when the answers are incomplete. The background replies `{ status: 'profile_incomplete' }` when the name is missing, and that is the only refusal left — there is no session or plan check, and `npm run test:access` fails if `#fillProCard` / `showFillProCard` come back.

### Form filler flow

1. User clicks "Fill Form" in the side panel (next to the Job Tracker button). Panel checks `applicationProfile` completeness, then sends `FILL_APPLICATION_FORM` with `{ tabId }`. There is no access check.
2. Background reads `applicationProfile` from `chrome.storage.local` and replies `profile_incomplete` when the name is missing.
3. Background broadcasts `FORM_DETECT` to the tab with `chrome.tabs.sendMessage`. `form-filler.js` is a **declarative** content script (`manifest.json` → `content_scripts`: `<all_urls>`, `all_frames: true`), so it is already running in every frame — including cross-origin application iframes — and needs **no host permission**. Each frame runs `__PocketResumeForm.detect(30)` and replies with its own `FORM_FRAME_DETECTED` runtime message (a `sendResponse` would resolve on the first reply only). `collectFormFrames()` in the worker gathers the replies per `requestId`. Field ids are frame-token prefixed (`pf<token>-<n>`), so a frame only ever fills its own fields.
4. **Saved-answers-only resolution**: `resolveFormAnswers(fields, applicationProfile)` in `form-profile.js`. Tier 1: canonical label matchers → `applicationProfile` values (name split, address, salary formatting by field type incl. hourly conversion, yes/no, EEO gated by `eeoOptIn`). Tier 2: `customQA` match (normalized equality, containment, Jaccard ≥ 0.85). Select/radio/checkbox-group answers must match one of the field's options, else the field stays unanswered. **A field with no matching answer is never guessed** — it is left empty and flagged.
5. Answers run through `normalizeFormAnswers` (id shape validation + dedupe) and the per-field `maxLength` trim, then `FORM_FILL` is broadcast and each frame runs `__PocketResumeForm.fill(...)` (native value setters + `input`/`change` events for React/Vue compatibility) and replies with `FORM_FRAME_FILLED`. Checkbox groups: only matching options are checked, never unchecked; already-ticked groups are skipped entirely.
6. Unanswered ids are sent with `FORM_FILL` → `__PocketResumeForm.flag(ids)` → a dashed amber outline (`data-pocketresume-flag` + `.pr-flag`) on exactly those fields. Nothing is typed into them. `unflag()` clears the marks.
7. Background toasts on the page's main frame via `FORM_TOAST` (only the top frame draws it): `"Filled 8 of 11 fields (8 from saved answers). 3 need you."`), replies `{ status: 'success', filled, total, cached, unresolved: [{ id, question, tag }] }`, and logs `[FormFill] Filled 8 of 11 fields. (8 saved, 3 need you)`.
8. The side panel shows **how many** fields still need you (`#fillManualCount`) and puts `Filled X/Y` on the button — the per-question list and the *Copy questions* button are gone; the unanswered fields are still marked on the page. Errors go through `setError(message, 'fill')`, which lights the fill channel only. The side panel background glows via `body[data-fill-status]`: `filling` (amber pulse) → `fill-success` (green, auto-reverts after 4s) or `fill-failure` (red, persists until the next Fill/Generate click). Kept separate from `body[data-status]` so the two flows never fight over the glow.

The page toast is the primary feedback: the in-page toast and the amber outlines are what the user actually sees while the side panel stays open next to the page.

**Never use `chrome.scripting.executeScript` for the Form Filler.** Programmatic injection needs a host permission for the target site, and PocketResume grants none for job boards (its `host_permissions` cover only its own backend). The call fails with *"Cannot access contents of the page"*, and the panel reports *"Could not reach the page. Reload the tab and try again."* — reloading does not help, because the cause is permissions, not a stale page. The declarative content script is the only path that works without asking the user for anything. `npm run test:formfill` fails if `executeScript` reappears in the Form Filler section of `background.js`.

The collector waits 1200 ms for the **first** frame to answer, then 250 ms of quiet for the rest (3000 ms hard cap). The first-response deadline is separate from the settle window because `detect()` can take hundreds of ms on a heavy DOM; a single settle window alone cut slow pages off and reported "could not reach the page".

**The Form Filler reloads the page once before it gives up (v10.17.0).** When *no* frame answered `FORM_DETECT`, the worker called `reloadTabAndWait(tabId)` (`chrome.tabs.reload` + `chrome.tabs.onUpdated` with `status === 'complete'`, 12 s cap) and detected again. A tab that was already open when the extension loaded has no content script, and a reload is what injects it. **One** reload, **one** retry — `npm run test:formfill` pins the number of `FORM_DETECT` calls in that section. The reload only runs when nothing was filled, so no answer is lost; the page itself is reloaded, so anything the user typed on it is gone. The reply carries `reloaded: true` and the panel says so in the result card. A page that answers but has no form is *not* reloaded — that is a different problem (the user is on the wrong page) and reloading would only throw away their work.

Safety rules (enforced in `form-filler.js`): never submits the form, never overwrites already-filled fields, never unchecks anything the user already ticked, checkbox/consent widgets with consent-style labels (consent/agree/terms/privacy/newsletter/marketing/subscribe/opt-in/gdpr/cookies) are never touched, skips hidden/disabled/readonly/captcha/search fields, caps at 30 fields. Known gap: custom div widgets (`[role="checkbox"]`/`[role="radio"]` without real inputs, legacy Workday) are not detected.

**Detection rules (v10.16.2).** The filler has to survive the form libraries the ATS platforms use, so:

- **Transparency is not invisibility.** MUI, Fabric and Ashby style a real control with `opacity: 0` and paint the look on top. A transparent control is still fillable, so opacity alone no longer hides it. What does hide a field is `display: none`, `visibility: hidden`, a zero-size box, an `aria-hidden` ancestor, or a box parked off the left/right edge of the viewport. A transparent control without any label is still skipped (it is usually an analytics field).
- **Spam traps are never filled.** A field whose name, id, placeholder or label matches the honeypot pattern (`honey`, `honeypot`, `nickname`, "leave this field blank", "do not fill") is skipped even when it sits on the page in the open.
- **The question is read from four places** (`inputGroupQuestion` / `questionForField`): the `<label for>` of the control, the group legend, a `<label for>` that points at the *group name* (Ashby, MUI), a label inside the group that holds no control, and finally the neighbouring block that holds the question (BambooHR, Lever). Label text is stripped of the controls, option lists and hidden markup it wraps, so a select reads "Race" and not "RaceHispanic or Latino…".
- **Custom dropdowns are reported, not filled.** A dropdown that only exists after a click (BambooHR Fabric: a `button[aria-haspopup]` next to a hidden `<select>`) cannot be opened from outside the page. It is detected as `select-widget`, never resolved (no options to match) and flagged on the page, so the count stays honest.
- **Radio and checkbox answers are delivered with a real click.** React reads checkbox/radio changes from the `click` event, so `setChecked()` clicks the control (falling back to the native `checked` setter). Text fields keep the native value setter + `input`/`change` events.

Tests: `npm run test:formfill` (`scripts/test-formfill.mjs`) covers matcher order, option matching, salary conversion, the EEO gate, custom Q&A matching, `maxLength` trimming, answer validation, determinism, the resume → profile mapping, and the wiring that keeps the Form Filler on the declarative content script (manifest declares `form-filler.js`, the worker uses no `executeScript`). `npm run test:formfill-dom` (`scripts/test-formfill-dom.mjs`) runs the real `form-filler.js` against local fixtures of BambooHR (MUI), Ashby and Lever markup in Chromium: transparent radio groups, the group question, label cleanup, custom dropdowns, honeypots and the fill itself. It skips when no browser is installed.

### Download PDF in Settings (v11.1, moved from the panel)

The panel's *Quick Download* is gone. Each resume in Settings has its own PDF button (`#downloadResumePdfBtn`) in the label row next to Duplicate, so the button always renders the active tab's resume.

1. `downloadActiveResumePdf()` (in `options.js`) calls `saveCurrentTabToState()` first, so the form on screen is what gets rendered. No storage write beyond that.
2. It reads `resume.jsonContent`, strips the fences and parses it. No built resume or unreadable JSON → an inline error status.
3. The layout comes from `resumeType` (`professional` → `window.PocketResumePdf.buildProfessionalPdf`, `deedy` / `academic-cv` → `window.ResumeRenderers.generateResumePDF`). `resume-pdf.js` and `resume-renderers.js` are loaded in `options.html` next to `libs/jspdf.umd.min.js`.
4. For the renderers path, `window.PocketResumeSavePdf` is temporarily replaced with a capture function so `generateResumePDF` hands back the document instead of calling `doc.save()`. The previous value is restored in a `finally`.
5. The Professional layout keeps the two-page confirm (`resumeFitWarningHidden` skips it). `downloadPdfFile()` uses `chrome.downloads` with the same anchor fallback as the panel.
6. It does **not** write to the file shelf: the shelf belongs to a posting, and this button has none.

The panel still uses `buildProfessionalPdf` through a thin wrapper in `sidebar.js`, so there is one renderer for both pages. `resume-pdf.js` is in the store zip list (`scripts/build-zip.mjs`).

**Layout note.** The four bottom panel buttons are Settings / Track / Tracker / Fill Form. `.list-row-pair .list-row` carries `flex: 1` + `min-height: 41px`, so the rows line up without the old `.has-badge` sizing (removed with Quick Download).

## Resume styles & layout mapping

Configured by `getResumeStyleConfig(...)` in `background.js`:

| UI Style     | layout       | PDF Renderer                                     |
| ------------ | ------------ | ------------------------------------------------ |
| professional | pocketresume | `resume-pdf.js` → `buildProfessionalPdf` (panel + Settings) |
| deedy        | deedy        | `resume-renderers.js` → `renderDeedyLayout`      |
| academic-cv  | academic-cv  | `resume-renderers.js` → `renderAcademicCvLayout` |

There are three layouts. The old `faang` id was removed in 10.7.0; a stored `resumeType: "faang"` normalizes to `professional` (same `pocketresume` renderer) and is rewritten on the next panel load.

Double Sided is a **one-page** layout: `renderDeedyLayout` measures every block, tries progressively tighter spacing, shortens per-entry bullets, then trims the least important sections (Open Source → Awards → Publications → Certifications → Links → Projects → oldest roles). Nothing draws past the bottom margin, and the trims are reported in the side panel match line. Academic CV paginates with a per-page `Name - N` footer and never separates an entry header from its first bullet.

Bullet selection is deterministic in `alignResumeJson(...)` (`resume-align.js`): `buildKeywordModel` adds repeated JD skill phrases (2–3 non-stopword tokens, e.g. "distributed systems") as weighted terms alongside lexicon skills and single tokens; `alignEntries` scores every bullet with the alias/stem/case-gated matcher and allocates bullets greedily across all roles within a total budget (`sum(min(points, maxBullets))`, min 1, cap `maxBullets + 1`), preferring an uncovered JD term over repeating a covered one. It rewrites banned openers (`fixBulletOpener`), aligns guarded lexicon aliases to the JD spelling (`postgres` → `PostgreSQL`, `k8s` → `Kubernetes`; `ALIAS_GUARD_KEYS` blocks common words and short forms), and trims long bullets at clause boundaries without dropping numbers (`trimBullet` leaves the bullet whole when no clause trim keeps every number — never a raw character-limit cut). It never authors new text. `professional`/`deedy` keep up to 3 bullets per role by default (120 / 130 chars); `academic-cv` up to 5 (170 chars). The limits are keyed on `styleConfig.layout`, not a prompt style. The aligned resume carries `emphasis`: top weighted JD skill terms that actually appear in the summary or bullets, rendered in bold by `resume-emphasis.js` in all three PDF layouts and as `<strong>` in the swarm sheet (`resume-html.js`). Metric numbers (`42%`, `4–6 hours`, `11`) are bolded in the same runs whenever `data.emphasis` is present (i.e. a tailored run; a stored untailored resume renders unchanged). `termsAligned` and `emphasisCount` are reported and shown on the panel match line.

`alignSkills(...)` merges the JD's skill terms (any zone, including a plain `Skills:` / `Tech Stack:` / `Core Competencies` block) into `resume.skills`, but only terms the master resume already evidences (canonical name or alias, word-boundary matched). Homonym entries listed in `AMBIGUOUS_SKILL_KEYS` (`skill-lexicon.js`: `reduce` → `REDUCE`, `lean` → `Lean Manufacturing`, `excel` → `Microsoft Excel`, `sketch`, `spark`, `segment`, …) need case evidence instead of a plain case-insensitive hit: an all-caps occurrence, or a capitalized one that does not start a line or sentence. `caseEvidenced(...)` in `resume-align.js` applies that gate in `matchSkills`, `termPresent`, and `verifyAlignedResume`, so "reduce the backlog" adds nothing while a skills list entry `REDUCE` still matches. The list is deduped on lexical identity (`React`/`React.js`, `javascript`/`JAVASCRIPT`, `Apache Spark`/`Spark`), displays the lexicon canonical name for JD matches, caps at 10 additions / 30 total, and rewrites `skillGroups` (kept verbatim by the Deedy / Academic renderers) so the groups carry the same deduped set plus any JD addition. `verifyAlignedResume(...)` re-checks skills against canonical names and aliases, so an alias spelling (`k8s` → `Kubernetes`) survives verification while an invented skill still drops. The evidence gate is always lifted (the old `allowUnverifiedSkills` setting was removed in 10.8): `background.js` passes `allowUnverifiedSkills: true`, so unevidenced JD keywords are added anyway, exempted from the verifier's skill filter, and reported separately as `skillsAddedUnverified`. The side panel's match line marks them "from the posting (unverified)".

Cover letters are template-driven: `buildCoverLetterFromTemplate(...)` fills `{{company}}`, `{{role}}`, `{{recipient}}` and returns the shape `generateCoverLetterPDF` consumes. There is no tone-guide fork anymore.

The stored `"deedy"` value corresponds to the UI label "Double Sided" — renaming the value would break existing users' saved settings, so keep `"deedy"` as the internal id.

## Settings + persistence

Settings are stored in `chrome.storage.local`, managed in `options.js`.

Important keys:

- `resumes`: array of `{ id, label, icon, content, jsonContent, legacyContent, parseReview, parseConfirmedAt, lastRefineBackup, lastRefineAppliedAt, refineAnswers, updatedAt, coverLetter, coverLetterCooldownUntil }` (up to 3). `icon` is a local-only field (`''` = doc glyph) shown on the resume tabs and the side panel resume selector; it is not sent to Convex. `jsonContent` is canonical; `content`/`legacyContent` preserve the pasted text. `coverLetter: { greeting, body, signOff, updatedAt }` is the letter used by Generate Cover Letter for this resume (synced as a JSON string). `coverLetterCooldownUntil` (ms, local-only) is the 60 s gate on AI letter writing — see the cover-letter section. `parseReview: { warnings, parsedAt }` blocks generation until `parseConfirmedAt` is set. `updatedAt` (ms) drives cloud sync last-write-wins.
- `deletedResumeIds`: `[{ id, deletedAt }]` — delete tombstones so automatic cloud restore doesn't resurrect a locally deleted resume
- `selectedResumeId`: which resume is active in the side panel
- `cloudSyncStatus`: `"idle" | "syncing" | "synced" | "error"` (cloud sync indicator, written by `src/cloud-sync.js`)
- `resumeType`: `"professional" | "deedy" | "academic-cv"` (legacy `"faang"` is normalized to `"professional"`)
- `applicationProfile`: Form Filler answers — `{ firstName, lastName, email, phone, streetAddress, addressLine2, city, state, postalCode, country, salaryAmount, salaryCurrency, salaryPeriod, startDate, yearsExperience, workAuthorized, needsSponsorship, over18, willingToRelocate, remotePreference, linkedin, website, github, eeoOptIn, eeo: { gender, race, hispanicLatino, veteran, disability }, customQA: [{ id, question, answer }], updatedAt }`
- `appProfileOnboarding`: `{ active: boolean }` — trigger for the Form Filler setup spotlight tour (set by the side panel, consumed by the options page)
- `lastSeenAnnouncement`: last version whose What's New modal the user saw (`'11.5.0'` current)
- `parseConfirmedAt`: ms timestamp of the last parsed-resume confirmation
- `supporterNudgeSeen`: boolean — the one-time supporter nudge in the panel (`#accessReminder`) was shown or dismissed
- `featureVideoDeclined`: boolean — legacy flag (tour entry points are hidden in v10.0)
- `resumeFitWarningHidden`: boolean — generation/Download PDF skip the "runs to 2 pages" prompt after **Never show this again**
- `trackerPlanCache`: `{ signedIn, isSupporter, planPeriod, checkedAt }` — last Job Tracker access resolution, used for first paint / offline (ignored when `checkedAt` is older than 60 min). It never locks the tracker; it only drives the **Free** / **Supporter** badge.
- per resume: `healthReport` (`baseScore`, live `score`, `summary`, `issues[]` with `status`/`fixedAt`, `provider`, `providerLabel`, `model`, `checkedAt`), `healthEnabledLocal` (opt-in flag), `healthCooldownUntil` (ms; 60 s gate on re-checks), `fitNoticeDismissedAt` / `fitNoticeDismissedPages` (local-only; the Settings long-resume notice hides until the estimate exceeds the dismissed value)
- `universalCoverLetter`: legacy `{ greeting, body, signOff, updatedAt }`. Migrated into every resume that lacks `coverLetter` on the next Settings load and still read as the fallback by the side panel/background. New writes go to `resumes[].coverLetter`.
- `skillLexicon`: compact O*NET-derived vocabulary (`{ schema, source, version, fetchedAt, count, terms: [[name, category, hot, inDemand, aliases]] }`) — overrides the bundled baseline
- `skillLexiconMeta`: `{ source, version, fetchedAt, count, lastError }` — refresh status (silent; no UI)
- `pendingExtract`: boolean — legacy flag; the options page now focuses the paste box instead of running extraction
- `proAccessCache`: `{ signedIn, isSupporter, isPro, canGenerate, cloudSyncAccess, proAccess, planPeriod, hasSubscription, proSubscription, resolved, healthy, source, checkedAt }` — the **page-published access snapshot**. Written by `getAccessState()` in every page realm (options / panel / tracker) for *both* signed-in and signed-out resolutions; the service worker never writes it (it has no session to report) and never deletes it. `canGenerate` and `proAccess` are always `true` — nothing is gated — while `signedIn` decides sync and `isSupporter` only drives the badge. Background `getGenerationAccess()` always allows and reads the snapshot for `signedIn` / `isSupporter` only. A Clerk `addListener` in the pages rewrites it the moment a session starts or ends, so a signed-out state cannot be reported as signed in.
- `animationsEnabled`: boolean (default true) — Settings → Interface → *Build simulation*. Gates the swarm build animation only (`motionOn()` in `sidebar.js`). It no longer sets `html.no-motion` and no longer affects any other motion; `prefers-reduced-motion` is the only global switch left.
- `theme`: `'paper'` (default) or `'ink'` — the Warm Press ground. Read by every page realm, written by the Settings toggle and by each page's header toggle. Local only, never synced, and it never touches the PDF.
- `jdReviewDisabled`: boolean (default false) — the job-details review dialog is skipped when true. Written by the dialog's *Don't ask again* checkbox and by Settings → Interface → *Review extracted job details*.
- `jdCorrections`: `{ "<urlKey>": { fields: { title?, company?, location?, recruiterName? }, updatedAt, urlKey, looseKey, signature } }` — the job details the user corrected. Read by exact URL key, then `origin + path`, then the raw title + company signature; capped at 10 postings. See "Job details review".
- `generatedPdfs`: `{ version, urlKey, url, title, company, items: [{ id, kind, filename, mime, size, dataUrl, pinned, origin, createdAt }] }` — the side panel's file shelf. One posting at a time, plus pinned ready-made uploads; see "Side panel + file shelf".
- `downloadOnGenerate`: boolean (default false) — also save every generated PDF to the computer, not only keep it in the panel. Toggle in the panel's Files header and in Settings → Interface.
- `openAuth`: `'signIn' | 'signUp'` — set by the side panel sign-in card, consumed and cleared by `options.js`, which opens the full Clerk modal. The side panel bundle has no Clerk UI, so it must deep-link instead of calling `signIn()`/`signUp()`.
- `trackerLockDismissed`: boolean — user dismissed the Job Tracker lock banner
- `companyDirectory`: the personal company directory — `[{ id, canonicalName, aliases[], domains[], directoryId, source: 'user', createdAt, updatedAt }]`. Local only, never synced. See "Company directory".
- `companyDirectoryGlobal`: the downloaded copy of the official company list (overrides `libs/company-directory-global.js`)
- `companyDirectoryMeta`: `{ version, fetchedAt, count, lastError }` — refresh status (silent; no UI)
- `jobTitleDirectory`: the personal job title directory — `[{ id, canonicalName, aliases[], directoryId, source, createdAt, updatedAt }]`. Local only, never synced.
- `jobTitleDirectoryGlobal`: the downloaded copy of the official title list (overrides `libs/title-directory-global.js`)
- `jobTitleDirectoryMeta`: `{ version, fetchedAt, count, lastError }`
- `jobLocationDirectory`: the personal location directory — `[{ id, canonicalName, displayName, city, region, regionCode, country, mode, aliases[], directoryId, source, createdAt, updatedAt }]`. Local only, never synced.
- `jobLocationDirectoryGlobal`: the downloaded copy of the official location list (overrides `libs/location-directory-global.js`)
- `jobLocationDirectoryMeta`: `{ version, fetchedAt, count, lastError }`

Legacy migration: `userProfile` → `resumes[0].content` → parsed into `jsonContent` on the next Settings load

## Resume engine (v10.0)

There is **no AI provider, no API key, and no network call** in generation. The pipeline is three pure modules:

- `resume-parse.js` — resume text → structured profile. Section aliases, contact splitting (email/phone/location/links), `Title at Company` / `Title | Company` / `Title — Company` headers, date ranges, multi-line bullets, skill groups, education year/location. Also exports `normalizeResumeProfile`, `splitContactParts`, `buildContactString`, `resumeProfileWarnings`.
- `resume-align.js` — `parseJobPosting` (JSON-LD first, then heading/zone heuristics), `alignResumeJson` (JD fields, skill ranking, coverage-driven bullet selection, alias alignment, opener fixes, trims, emphasis terms), `verifyAlignedResume` (any number absent from the profile or any bullet not traceable to a source bullet reverts the entry; unevidenced skills drop), `buildCoverLetterFromTemplate`.
- `skill-lexicon.js` — O*NET skill vocabulary (see below).

`npm run test:align` covers determinism, no-invented-numbers, the parser fixtures, and normalization. Keep it green.

## Free app, optional sync and Supporter plan (Clerk + Convex)

**The app is free and complete with no account.** Generation, cover letters, the Form Filler, the Job Tracker and the file shelf have no session check and no plan check. The only things a session buys are cloud sync (free) and the **Supporter** badge (paid). Do not add a feature gate back: `npm run test:access` pins this.

- **Cloud sync** needs a signed-in Clerk session only. `hasCloudSyncAccess()` = `signedIn`; Convex `resumes.ts` checks `ctx.auth.getUserIdentity()` and nothing else, so any account can sync.
- **Supporter** is one plan at **$4/month** or **$47/year** and unlocks **nothing**. It exists so people can tip. The Clerk slug stays `pocketresume_pro` (legacy `cloud_sync`/`pro`/`premium` and `pocketresume_weekly`/`pocketresume_yearly` still resolve) so existing subscribers keep their badge without any Clerk config change. There is **no trial**: nothing is gated, so a trial would only hand out the badge for free — disable it on the plan in the Dashboard.
- Only an `active` subscription item counts. `trialing` and `upcoming` do **not** (`parseSubscriptionState`), which keeps a lingering trial from producing a Supporter.

Access resolution lives in `src/cloud-sync.js`:
- `getAccessState()` → `{ signedIn, isSupporter, isPro, canGenerate: true, cloudSyncAccess, proAccess: true, planPeriod, hasSubscription, proSubscription, resolved, healthy }`
- `isPro` is a compatibility alias for `isSupporter` (older UI reads it).
- `hasCloudSyncAccess()` = `signedIn`; `hasProAccess()` = `true`.

**Shipped configuration (v11.0.0), already applied.** In Clerk, the `pocketresume_pro` plan is named **Supporter** on both the dev and prod instances, with `free_trial_enabled: false` and `free_trial_days: 0`; price and slug unchanged. Both Convex deployments (dev and prod) no longer expose `billing:extendEarlyTrial`. The store bundle is built from `.env.local`, whose `CONVEX_URL` points at the dev deployment — the same target as the previously shipped `v10.20.0` build, so sync data has always lived there. Changing that is a deliberate migration, not a cleanup: update `CONVEX_URL`, `npm run build:clerk`, `npm run build:zip`.

**Auth lives in page realms only.** clerk-js keeps its client token in an httpOnly cookie on Clerk's Frontend API domain, so only a page (options / panel / tracker) can hold and refresh a session — a service worker never can, and `@clerk/chrome-extension`'s background client does not fix that (it is a second, unrelated token store). The worker therefore holds **no Clerk client at all** (`initClerk()` returns early in the SW) and learns the session from the pages through `proAccessCache`. Do not reintroduce a worker-side Clerk client or a worker-side `await import()` of Clerk: dynamic `import()` is not supported in extension service workers, and a second token store reads permanently signed-out. Consequence to remember: Convex calls also cannot be authenticated from the worker, so resume sync must run in a page.

Architecture:

- `src/cloud-sync.js` — IIFE source, bundled by esbuild → `cloud-sync.js` (options page, with Clerk UI) and `cloud-sync-core.js` (panel / tracker / worker, no UI); both gitignored. Provides auth (`signIn`/`signUp`/`isSignedIn`/`getUserProfile`), the access state (`hasCloudSyncAccess`/`hasProAccess`/`getAccessState`), the Clerk pricing table mount, and resume sync. It reads the Clerk subscription (`billing.getSubscription`) for the Supporter flag and `planPeriod` only — there is no trial plumbing and no Convex action call left. `syncResumes()` is the bidirectional auto-sync: it reads local `resumes` + `deletedResumeIds`, pulls the cloud list, merges by last-write-wins on `updatedAt`, restores cloud-only resumes locally, pushes local-only/newer resumes, applies delete tombstones, and writes back only when the result changed (`label`, `content`, `jsonContent`, or `coverLetter` differ — prevents sync loops). `startAutoSync()` binds the `chrome.storage.onChanged` listener that debounces `syncResumes()` by 2s (page realms only). `getAccessState()` publishes the snapshot to `proAccessCache` (page realms only, both signed-in and signed-out), reloads the Clerk user first when the cached copy is over a minute old so dashboard metadata edits apply, and reports `healthy` (Clerk initialised *and* hydrated) alongside `resolved` — never treat "a client object exists" as resolved. A Clerk `addListener` rewrites the snapshot whenever a session starts or ends. `init()` is **memoized** (one shared in-flight promise, cleared on failure so a retry can happen): `initClerk()` assigns `clerkClient` *before* `load()` resolves, and Clerk only attaches its UI components during `load()`, so a second caller that grabbed the client mid-load used to fail `mountPricingTable` / `openSignIn` with "Clerk was not loaded with Ui components" — reproducible whenever the options page opens `#cloud-pricing` while its own startup is still loading Clerk. No caller may observe `clerkClient` before `await init()` settles. The UI must also be handed over as Clerk's **branded `ui` object** (`(await import('@clerk/ui/no-rhc')).ui`), not the module namespace — with the namespace, `load()` reports success but silently skips attaching UI components, and `mountPricingTable` / `openSignIn` fail with "Clerk was not loaded with Ui components". A page-realm `init()` that ends with Clerk unhealthy **rejects** (so the memo clears and the next call retries); the service worker is exempt, because it never starts Clerk and its `getAccessState()` must keep returning.
- `background.js` — answers `CHECK_PRO_ACCESS` / `CHECK_GENERATION_ACCESS` with `getGenerationAccess()`, which **always** returns `{ allowed: true, signedIn, isSupporter }`. `GENERATE`, `BUILD_COVER_LETTER` and `FILL_APPLICATION_FORM` have no gate at all. It never writes or deletes the snapshot.
- `options.js` — always-visible account card at the top of the left panel: signed-out offer ("No account needed" + feature bullets + **Sign in to sync** / **Support PocketResume**) or signed-in row (avatar + name + `Synced` / `Supporter` pill + Support · Manage / Sign out) with a sync note. It also consumes `openAuth` from the side panel and opens the Clerk modal. No manual push/restore controls; `runAutoSync()` fires on load and after sign-in, and `CloudSync.startAutoSync()` is bound on load. Resume edits bump `updatedAt`; deletes record a `deletedResumeIds` tombstone and sync. Pricing table mounts inline (needs the UI build).
- `sidebar.js` — `refreshGate()` resolves `setup` / `review` / `ready` from the stored resume only (no `signin`, no `plan`), then `applyGateUi()` shows one card at a time. `currentAccess()` prefers the panel's own in-page `getAccessState()` (2.5 s timeout), falls back to `CHECK_PRO_ACCESS`, and retries once on `chrome.runtime.lastError`; it feeds `#accountBtn` (Sign in / Account / Supporter) and `maybeShowSupporterNudge()`. The account button writes `openAuth` and opens Settings — it must never call `CloudSync.signIn()`/`signUp()`, because the side panel bundle has no Clerk UI.
- `tracker.js` — `checkAccess()` reads `window.CloudSync.getAccessState()` for the **Free** / **Supporter** badge and caches it in `trackerPlanCache`. The tracker has no lock state, no read-only mode and no banner.
- `convex/auth.config.ts` — Clerk → Convex auth wiring; requires `CLERK_FRONTEND_API_URL` env var
- `convex/schema.ts` — `resumes` table shape (`jsonContent` + optional `coverLetter` JSON string) and the `feedback` table
- `convex/resumes.ts` — `list`, `upsert`, `remove` queries/mutations; identity only, no plan check
- `convex/feedback.ts` — public `submit` action: stores the message and emails it via Resend (see "Feedback box")
Sign-in behavior: all Clerk redirects (`signInForceRedirectUrl`, `signUpForceRedirectUrl`, `afterSignOutUrl`, `signOut redirectUrl`) point at `options.html` — never `sidebar.html` (navigating the Settings tab to the side panel breaks the React tree with `removeChild` errors). The sign-in modal is themed dark via `appearance.variables` passed to `clerk.load(...)` — explicit input colors are required or typed text inherits the page's light color and becomes invisible inside Clerk's light-styled inputs.

Credentials are **never** hardcoded. The build step injects `CLERK_PUBLISHABLE_KEY` and `CONVEX_URL` from `.env.local` into the bundle. Contributors must set up their own Clerk + Convex accounts.

## File layout

```
PocketResume/
├── manifest.json            # Manifest V3 entrypoint wiring
├── background.js            # Service worker: deterministic pipeline + generation gate
├── content.js               # Content script: page text extraction
├── form-filler.js           # Content script: form detect/fill/flag/toast (deterministic Form Filler)
├── form-profile.js          # Saved-answer resolver: canonical matchers + custom Q&A + resume → profile
├── feedback.js              # Feedback form: validation, payload, Convex send + mailto fallback
├── sidebar.html / sidebar.js    # Side panel UI + PocketResume PDF generation
├── pdf-store.js            # Generated-PDF shelf: storage, URL keys, eviction rules
├── jd-corrections.js       # Remembered job details: URL/path/signature keys, merge, save
├── job-cards.js            # Job cards on a listing page: cleaning, on-screen ranking, listing guard, typeahead order (pure)
├── tracker.html / tracker.js    # Job Tracker board, sankey funnel, metrics, timeline chart
├── tracker-timeline.js     # Daily buckets for the timeline chart (ESM + window.PocketResumeTimeline)
├── scripts/test-timeline.mjs # Timeline bucket tests (npm run test:timeline)
├── feature-video.js / feature-video.css  # Cursor-follow feature tour over real screenshots (panel-only)
├── scripts/capture-tour.mjs # Generates assets/tour/*.webp + frames.js (npm run build:tour)
├── options.html / options.js# Settings: resume form, cover letter, account, toggles
├── resume-renderers.js      # Double Sided / Academic CV PDF layouts
├── resume-emphasis.js       # Shared inline-bold layout/draw for PD, bullet/summary JD terms
├── resume-pdf.js            # Professional PDF layout (panel + Settings download)
├── resume-html.js           # Aligned resume / cover letter -> the paper sheet the swarm builds (pure)
├── resume-parse.js          # Resume text -> structured profile + normalization (pure, no network)
├── resume-align.js          # Deterministic JD alignment + verifier + cover-letter template (pure)
├── resume-health.js         # Opt-in health check: redaction, prompt, JSON salvage, Pollinations→Ollama chain
├── resume-letter.js         # General cover-letter body writer over the same provider chain
├── skill-lexicon.js         # O*NET CSV parsing, alias map, lexicon merge/compact (pure)
├── company-directory.js     # Company sanitization, matching, resolution, learning decisions (pure)
├── company-directory-store.js # Personal directory storage, global dataset + daily refresh, panel API
├── directory-core.js        # Shared directory primitives: keys, fuzzy/token matching, alias upsert (pure)
├── directory-store.js       # Generic directory storage: cache, dataset refresh, local records
├── job-title-directory.js   # Job title sanitization, matching, conservative resolution, learning (pure)
├── job-title-directory-store.js # Personal title storage, global O*NET list + daily refresh, panel API
├── job-location-directory.js # Location parsing, matching, multi-location selection, learning (pure)
├── job-location-directory-store.js # Personal location storage, global GeoNames list + daily refresh
├── scripts/build-title-directory.mjs # O*NET titles -> libs/title-directory-global.js
├── scripts/build-location-directory.mjs # GeoNames cities -> libs/location-directory-global.js
├── libs/company-directory-global.js # Bundled official company directory (read-only dataset)
├── libs/title-directory-global.js # Bundled O*NET job title directory (read-only dataset)
├── libs/location-directory-global.js # Bundled GeoNames location directory (read-only dataset)
├── src/cloud-sync.js        # Auth, access state, Supporter plan, sync source (bundled → cloud-sync.js + cloud-sync-core.js)
├── cloud-sync.js            # [generated, gitignored] esbuild bundle, Clerk UI (options.html)
├── cloud-sync-core.js       # [generated, gitignored] esbuild bundle, no UI (panel / tracker / worker)
├── convex/                  # Convex backend
│   ├── auth.config.ts
│   ├── schema.ts
│   ├── resumes.ts
│   ├── feedback.ts
│   └── _generated/          # [generated, gitignored]
├── libs/jspdf.umd.min.js    # Vendored jsPDF
├── libs/theme.css           # Warm Press design system: tokens, fonts, paper sheet, swarm overlay
├── libs/fonts/              # Fraunces + IBM Plex Sans + IBM Plex Mono, latin subset
├── libs/agent-build.min.js / .min.css  # Vendored @magnoscg/agent-build 1.0.6 (MIT)
├── libs/logo-mark.svg       # The paper-and-ink document mark used in every header
├── swarm.html / swarm.js    # Iframe host: renders the sheet and runs the build simulation
├── libs/ldrs-newtons-cradle.js # Vendored ldrs Newton's Cradle web component
├── scripts/build-clerk.mjs  # Build script for the Clerk bundles (auth + optional Supporter plan)
├── scripts/build-zip.mjs    # Builds dist/pocketresume-vX.Y.zip from the runtime file list (npm run build:zip)
├── scripts/test-access.mjs  # Free-access guard (npm run test:access)
├── scripts/test-align.mjs   # Engine tests (npm run test:align)
├── scripts/test-render.mjs  # PDF layout tests (npm run test:render)
├── scripts/test-company-directory.mjs # Company directory tests (npm run test:companydir)
├── scripts/test-jdcorrections.mjs # Remembered job-details tests (npm run test:jdcorrections)
├── scripts/test-jobcards.mjs # Job card cleaning, ranking, listing guard, typeahead (npm run test:jobcards)
├── scripts/test-jobcards-dom.mjs # Job card collector in Chromium (npm run test:jobcards-dom)
├── scripts/test-jdreview-dom.mjs # Job-details dialog in Chromium (npm run test:jdreview-dom)
├── scripts/fixtures/indeed-search-cards.html # Saved Indeed search page for the DOM test
├── scripts/test-directories.mjs # Job title + location directory tests (npm run test:directories)
├── scripts/test-title-extract.mjs # Job-title extraction fixtures (npm run test:titles)
├── .env.example             # Template for .env.local
├── AGENTS.md                # This file
├── MARKETING.md             # Launch copy for the free model: store listing, posts, safe claims
├── CHANGELOG.md             # Version history — update on every version bump
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
├── LICENSE
└── package.json             # Build scripts only (no runtime deps)
```

## Where to make common product changes

- **Change the parser or JSON schema**: `resume-parse.js` (`parseResumeText`, `normalizeResumeProfile`) + fixtures in `scripts/test-align.mjs`. Update the style config table above if the layout mapping changes.
- **Change what we extract from a page**: `content.js` (`extractPageText` — prefers the largest `main`/`article` block, then the body; `extractStructuredData` — schema.org `JobPosting`), plus `buildJobText` in `background.js`, which appends the JSON-LD description when the visible page does not contain it.
- **Change form detection / filling / safety rules**: `form-filler.js` (`detect` / `fill` / `flag` / `unflag` / `toast` / `attachFile`) + `content.js` (the `FORM_DETECT` / `FORM_FILL` / `FORM_TOAST` / `ATTACH_FILE` handlers) + `background.js` (`FILL_APPLICATION_FORM` handler + `collectFormFrames` + `reloadTabAndWait`). Keep the Form Filler on the declarative content script — `npm run test:formfill` fails if it goes back to `executeScript`.
- **Change the launch copy / positioning**: `MARKETING.md` (one-liners, posts, the claims not to make), `store-assets/listing.md` (the store fields) and the What's New modal in `sidebar.html`.
- **Change the store screenshots or promo tiles**: `store-assets/templates/*.html` + `shared.css` / `tiles.css` (paper and ink, palette from `libs/theme.css`), then `npm run build:store-assets`.
- **Change the free model, sign-in or the Supporter plan**: `src/cloud-sync.js` (`getAccessState`/`hasCloudSyncAccess`/`hasProAccess`), `background.js` (`getGenerationAccess`), `sidebar.js` (`refreshGate` + `currentAccess` + `maybeShowSupporterNudge`), `options.js` (account card), `tracker.js` (`checkAccess`), and `scripts/test-access.mjs` (the guard).
- **Change generation / JD alignment**: `resume-align.js` (`parseJobPosting`, `alignResumeJson`, verifier), `background.js` (`GENERATE`, `BUILD_COVER_LETTER`), `sidebar.js` (`runGeneration`, `refreshGate`) / `sidebar.html` (`#reviewCard`, `#setupCard`).
- **Change the skill vocabulary or update source**: `skill-lexicon.js` (parsers, `CURATED_ALIASES`, `AMBIGUOUS_SKILL_KEYS`, source URLs) + `scripts/build-lexicon.mjs` (bundled baseline) + `background.js` (`updateSkillLexicon`, daily alarm, `ENSURE_SKILL_LEXICON`). Keep the O*NET attribution in `NOTICE`.
- **Change the company directory**: `company-directory.js` (sanitization, comparison keys, matching, learning decisions) + `libs/company-directory-global.js` (the bundled official list) + `company-directory-store.js` (storage, refresh) + `background.js` (`resolveExtractedCompany`, `ENSURE_COMPANY_DIRECTORY`) + `sidebar.js`/`sidebar.html` (the review-dialog hint and the automatic alias save). There is no Settings list.
- **Change the job title directory**: `job-title-directory.js` (sanitization, abbreviation keys, matching, learning) + `libs/title-directory-global.js` + `scripts/build-title-directory.mjs` + `job-title-directory-store.js` (storage, refresh) + `background.js` (`resolveExtractedTitle`, `ENSURE_TITLE_DIRECTORY`) + `sidebar.js`/`sidebar.html` (`#jdTitleHint`, `#jdTitleSuggestion`, `#jdTitleCandidates`).
- **Change job title extraction** (what counts as a title): `job-title-directory.js` (`cleanJobTitleCandidate`, `extractJobTitle`, `SOURCE_PRIORITY`, `ROLE_WORDS`, chrome rules) + `content.js` (`collectTitleCandidates`, `TITLE_SELECTORS`) + `background.js` (`frameSnapshot`, `mergeEmbeddedFrames`) + fixtures in `scripts/test-title-extract.mjs`.
- **Change the location directory or multi-location selection**: `job-location-directory.js` (`parseLocation`, `matchLocation`, `pickPreferredLocation`) + `libs/location-directory-global.js` + `scripts/build-location-directory.mjs` + `job-location-directory-store.js` + `content.js` / `resume-align.js` (`locationCandidates`) + `background.js` (`masterLocationForProfile`, `resolveExtractedLocation`) + `sidebar.js`/`sidebar.html` (`#jdLocationCandidates`).
- **Change Resume Health Check**: `resume-health.js` (`buildProviders`, `checkResumeHealth`, `validateHealthReport`, `SCORE_WEIGHTS`), `background.js` (`CHECK_RESUME_HEALTH`), `options.html`/`options.js` (`#resumeHealthDetails` → `renderHealthPanel` / `runResumeHealthCheck`, cooldown + local fix scoring).
- **Change the cover letter**: `options.html`/`options.js` (Cover letter section: Generate letter + 60 s cooldown gate, prompt, sample, per-resume editor) + `resume-letter.js` (`generateCoverLetterBody`, `buildCoverLetterBodyPrompt`, `sanitizeLetter`, `COVER_LETTER_COOLDOWN_MS`) + `buildCoverLetterFromTemplate` in `resume-align.js` + `background.js` (`BUILD_AI_COVER_LETTER` gate + cooldown write).
- **Change saved-answer resolution / canonical matchers**: `form-profile.js` (`CANONICAL_MATCHERS`, `resolveFormAnswers`, `normalizeFormAnswers`, `profileFromResume`) + `scripts/test-formfill.mjs`.
- **Change Form Filler onboarding / application profile**: `options.html` + `options.js` (`#appProfileDetails` section, `APP_PROFILE_FIELDS`, `PROFILE_TOUR_STEPS`, `handleProfileAutofill`), `form-profile.js` (`profileFromResume`), panel gating in `sidebar.js` (`#fillProCard` / `#fillProfileCard`).
- **Change the feedback box**: `feedback.js` (`validateFeedback` / `buildFeedbackPayload` / `sendFeedback` / `mountFeedbackForm`) + `options.html` (`#feedbackDetails` section) + `src/cloud-sync.js` (`sendFeedback` → Convex) + `convex/feedback.ts` (validation, rate limits, Resend mail).
- **Change PocketResume PDF layout**: `resume-pdf.js` (`buildProfessionalPdf`; also `generateCoverLetterPDF` in `sidebar.js`).
- **Change the Settings Download PDF button**: `options.js` (`downloadActiveResumePdf` / `downloadPdfFile`, `#downloadResumePdfBtn` in the `renderTabContent` label row) + the script tags in `options.html`.
- **Change the Track button**: `background.js` (`TRACK_JOB`, `resolveJdDetails`, `buildJobMeta`) + `sidebar.js` (`trackCurrentJob`, `refreshTrackButton`, `saveApplicationToTracker`, `urlKeyOf`) + `sidebar.html` (`#trackJobBtn`).
- **Change the tracker timeline chart**: `tracker-timeline.js` (`dayKey`, `applicationTs`, `buildDailyCounts` — pure, local-day buckets) + `tracker.js` (`renderGraph`, `buildTimelineSvg`, `showDrill`) + `tracker.html` (`.timeline-svg` rules) + `scripts/test-timeline.mjs`. The chart is daily, not weekly: a weekly bucket labelled with its Sunday looked stuck on that date all week.
- **Change Double Sided / Academic CV PDF layouts**: `resume-renderers.js` (`renderDeedyLayout` / `renderAcademicCvLayout`).
- **Change settings UI / resume management / form editor**: `options.js` (`renderTabContent`, `resumeDraft`, `serializeProfile`) / `options.html`.
- **Change side panel UI**: `sidebar.html` / `sidebar.js`.
- **Change the file shelf (stored PDFs, pinned uploads, drag-out, attach)**: `pdf-store.js` (`planStore` / `normalizeUrlKey` / `savePdf` / `addPinnedPdf` / `setPinned` / `removeItem` / `clearStore`) + `sidebar.js` (`savePdfDocument`, `renderFiles`, `buildFileCard`, `onFileDragStart`, `attachStoredPdf`, `setupFiles`, `uploadReadyMadePdf`) + `sidebar.html` (`.files-section` / `.file-card` / `.upload-zone`) + `content.js` (the drop bridge, `GET_STORED_PDF`, `ATTACH_FILE`) + `background.js` (`GET_STORED_PDF`, `ATTACH_FILE_TO_PAGE`) + `form-filler.js` (`attachFile`, `watchForPrompt`).
- **Change the build simulation toggle**: `options.html` (`#animationsToggle` copy) + `options.js` (storage + `applyMotionPreference`), then the `motionOn()` gate in `sidebar.js` (`playSwarmSheet`). It is a swarm-only switch — do not reintroduce a global `html.no-motion` class.
- **Change the remembered job details**: `jd-corrections.js` (`pickEntry` / `planSave` / `read` / `save`) + `sidebar.js` (`readJdCorrections`, `saveJdCorrections`, `mergeJdCorrections`, `patchLetterPayload`) + `scripts/test-jdcorrections.mjs`.
- **Change the job-card suggestions**: `content.js` (`collectJobCards`, `CARD_TITLE_SELECTOR`, `CARD_COMPANY_SELECTOR`, `CARD_LOCATION_SELECTOR`) + `job-cards.js` (`buildJobCards`, `rankJobCards`, `isListingPage`, `applyListingCard`, `rankSuggestions`) + `background.js` (`refreshJobCards`, `resolveJdDetails`) + `sidebar.js` (`createTypeahead`, `applyPick`) + `scripts/test-jobcards.mjs` / `scripts/test-jobcards-dom.mjs` / `scripts/test-jdreview-dom.mjs`.
- **Change panel error messages / mapping**: `sidebar.js` (`setError` / `mapErrorMessage`). Maps the gate/network/parse cases to short strings; un-matched messages truncate to ~200 chars.
- **Change the long-resume warning**: `resume-parse.js` (`estimateResumePages`), `options.js` (`#rfFitNotice`, per-resume `fitNoticeDismissed*`), `sidebar.js` (`buildProfessionalPdf`, `confirmLongResume`, `resumeFitWarningHidden`), `sidebar.html` (`#fitWarningModal`). Only the Professional layout can spill to two pages; Double Sided self-fits and Academic CV paginates by design.
- **Change permissions or extension wiring**: `manifest.json`.
- **Change sign-in, sync, the Supporter plan or the free model**: `src/cloud-sync.js` (then `npm run build:clerk`), `options.js` (account card + auto-sync), `background.js` (`getGenerationAccess` / `CHECK_PRO_ACCESS`), `tracker.js` (`checkAccess`), `sidebar.js` (`currentAccess`, `refreshGate`, `maybeShowSupporterNudge`), and `scripts/test-access.mjs` (it pins the free model).
- **Change Convex schema or functions**: `convex/schema.ts`, `convex/resumes.ts`, `convex/feedback.ts`, `convex/auth.config.ts` (then `npx convex dev`).

## Coding conventions

- 4-space indentation across all JS / TS files (matches `background.js`).
- Vanilla ES2022 JS, no TypeScript outside the `convex/` backend.
- **No new comments in source files** unless behavior is non-obvious. The codebase intentionally ships minimal comments.
- Match the style of the file you're editing — read surrounding context first.
- Use `chrome.storage.local` for persistence; do not introduce new global state.

### Button color roles

The app is paper and ink: warm paper, warm ink, hairline rules, 2–4px corners, no glass and no glow. Tokens live in **`libs/theme.css`** (loaded by every page), not in each page's `:root` — page stylesheets only carry layout. `libs/theme.css` also keeps the legacy variable names (`--glass-*`, `--text*`, `--panel`, `--border`, `--bg`) as aliases, so a page rule that was written against the old palette adopts the new one without being rewritten.

Ink fill is the primary action. The four accents are semantic only, never decorative:

- **Ink** (`--ink` fill, `--paper` text) = primary/most important action. Classes: `.secondary-action-btn` (options), `.setup-goto` / `#generateBtn` (panel), `.btn-primary` (tracker), `.cloud-primary-btn`.
- **Hairline** (`--rule-strong` border, ink text) = secondary, parallel-but-valid action. Classes: `.accent-btn` (options), `.setup-goto.accent` / `#coverLetterBtn` (panel), `.btn-accent` (tracker), `.cloud-secondary-btn`.
- **Green** (`--accent-green*`) = confirm/apply. Classes: `.success-btn` (options), `.setup-goto.success` (panel), `.btn-success` (tracker). Used for: Apply Refined Resume, Replace Local with Cloud, "matched" chips.
- **Red** (`--accent-red*`) = destructive and error. Classes: `.danger-btn`, `.delete-tab-btn` (options), `.btn-danger` (tracker), the panel's `×` / Clear.
- **Orange** (`--accent-orange*`) = plan, promo and attention. Plan badges, the free-until banner, the What's New badge.
- **Blue** (`--accent-blue*`) = information. Directory hints in the review dialog, the "Add as new" row.
- **Ghost** = dismiss/cancel/back/skip/tertiary. Classes: `.ghost-btn` (options), `.setup-goto.ghost` (panel), `.btn-ghost` / `.btn` (tracker).

Never add a filled accent button for something that is not semantic. Ink is the only fill a normal action gets.

### Theme setting

`theme` is `'paper'` (default) or `'ink'`. It is read by every page realm (`applyThemePreference` in `options.js`, `applyTheme` in `sidebar.js`, `applyTrackerTheme` in `tracker.js`), written to `chrome.storage.local`, and mirrored live through `chrome.storage.onChanged`. Each page sets `document.documentElement.dataset.theme`; `libs/theme.css` flips the same oklch hues for `html[data-theme="ink"]` (never near-navy). Paper is always the default and the toggle lives in Settings → Interface *and* in each page header.

The generated PDFs are **not** affected by the theme. A resume is paper in both modes.

### Build simulation (`swarm.html` / `swarm.js`)

Generating a resume or a cover letter renders the result as a paper sheet and hands it to `@magnoscg/agent-build` (MIT, vendored at `libs/agent-build.min.js` / `.min.css`), which rebuilds it block by block with agent cursors, selection boxes, rulers and a HUD.

- **The library rebuilds `document.body`.** It collects layers from the body of the document it runs in, so it must run where the sheet is the only thing on the page. That is why the panel embeds **`swarm.html`** in an iframe (`#swarmFrame` inside `#swarmOverlay`) instead of running it on the panel.
- **`resume-html.js`** (`window.PocketResumeHtml`) is the only renderer: `buildResumeSheetHtml(profile)` and `buildCoverLetterSheetHtml(letter)` return one escaped `.pr-sheet` article in the Professional PDF's section order (Summary → Skills → Experience → Featured Projects → Education → Certifications). It prints only values from the payload, so the sheet cannot drift from the PDF.
- **Protocol**: the panel posts `{ type: 'PR_BUILD', html, theme }` to the iframe; the iframe replies `{ type: 'PR_BUILT', skipped, built }` on `agentbuild:end`; it posts `PR_READY` once mounted and answers `PR_PING` with another `PR_READY`.
- **Readiness is pinged, never assumed.** The iframe finishes loading while `cloud-sync-core.js` is still being parsed, so its one-shot `PR_READY` arrives before `sidebar.js` has a `message` listener and is lost. `whenSwarmReady()` therefore pings `PR_PING` every 100 ms (30 tries) until an answer arrives; `playSwarmSheet` opens the overlay only after that. Do not go back to a bare `load` listener or a one-shot ready message — that is what made the simulation silently skip itself.
- **Timing** is `pace: 1.05` (≈8 s for a one-page resume). The panel holds the finished sheet for 2 s, then closes the overlay and scrolls the Files shelf into view. Skip calls `AgentBuild.stop()` and closes immediately.
- **Gates**: `playSwarmSheet` returns immediately when `motionOn()` is false (the existing `animationsEnabled` toggle or `prefers-reduced-motion`), when the panel is hidden, or when the sheet is empty. agent-build also refuses to run under reduced motion — the panel treats that as "skipped".
- **Order**: the PDF is produced *before* the overlay opens, so the fit-warning modal can never stack on top of the animation, and the file is already on the shelf when the sheet finishes.
- **Never** call `start()` on the panel document. It would hide the whole panel and rebuild its own UI.

Class contract between `resume-html.js` and `libs/theme.css`: `.pr-sheet`, `.pr-sheet__head`, `.pr-sheet__name`, `.pr-sheet__role`, `.pr-sheet__contact`, `.pr-sheet__section`, `.pr-sheet__label`, `.pr-sheet__body`, `.pr-sheet__entry`, `.pr-sheet__entry-head`, `.pr-sheet__entry-meta`, `.pr-sheet__list`, `.pr-sheet__skills`, `.pr-sheet__letter`. Change one and change the other.

## Common pitfalls

- **Never call Clerk UI methods from the side panel.** The side panel loads `cloud-sync-core.js` (`__CLERK_UI__ = false`), so `CloudSync.signIn()` / `signUp()` throw and the side panel lands in `setError()` (a red glow that looks like a broken button). The side panel writes `openAuth` and opens `options.html`, where the full UI bundle can show the modal.
- **Nothing may be gated on a session or a plan.** Generation, cover letters, the Form Filler and the Job Tracker work signed out. `getGenerationAccess()` always allows, and `npm run test:access` fails if `signin_required` / `plan_required` / an access window / a lock state come back. A new paid feature would be a product decision, not a config change.
- **The Supporter plan is a tip jar, and only `active` counts.** The Clerk slug stays `pocketresume_pro` so existing subscribers keep their badge; `trialing` and `upcoming` subscription items are **not** Supporters, and the plan's free trial must stay disabled in the Dashboard (nothing is gated, so a trial would only hand out the badge for free). The hidden `free_user` plan is still an active subscription item — never treat any active item as a Supporter without checking its slug (`SUPPORTER_PLAN_KEYS`).
- **Modal cards scroll; never remove the cap.** `.onboarding-card` carries `max-height: calc(100dvh - 32px)` + `overflow-y: auto` and `.onboarding-actions` is sticky, so a long What's New entry or job-details dialog can always be dismissed on a short screen. Removing either brings back the soft lock (buttons clipped below the viewport). `#whatsNewModal` also closes on backdrop click and Escape.
- **PDFs are stored in the panel, not downloaded.** `savePdfDocument(doc, filename, meta)` in `sidebar.js` writes the PDF into `chrome.storage.local` through `pdf-store.js` and re-renders the shelf. `chrome.downloads` is only used by the Settings *Download PDF* button, by the *Download too* toggle (`downloadOnGenerate`) and by the per-card download button — the panel path is `downloadPdfDocument(doc, filename)`, Settings has its own `downloadPdfFile`. Keep the anchor fallback for contexts without the `downloads` permission. jsPDF's `doc.save()` stays banned in the panel: it is a synthetic anchor click, and later files in a session get silently dropped.
- **The shelf holds one posting at a time.** `planStore` in `pdf-store.js` drops the previous posting's set when the posting URL changes; pinned uploads are kept. If you add a second kind of file, extend `planStore` (and `scripts/test-pdfstore.mjs`) instead of adding a second list.
- **Track is not a second generation path.** It never requires `jsonContent`, never writes a PDF and never touches the shelf. It always opens the job-details dialog (`maybeShowJdReview` with `{ force: true }`); only the confirmed values reach `applications`. `saveApplicationToTracker` matches on normalized URL across every status, so re-tracking must never push a duplicate card.
- **Dragging out of the panel needs a real `File`.** `dataTransfer.setData('text/uri-list', blobUrl)` does not work — Chrome blocks blob URLs in drags. `dataTransfer.items.add(file)` (built from the stored bytes) is the only way to drop a PDF into a page's file input.
- **The panel has no `tabs` permission.** Read the page URL from the content script (`GET_PAGE_URL` → `GET_ACTIVE_PAGE`) instead of `tab.url`; `tab.url` is undefined for tabs the user has not activated.
- **The engine never rewrites wording.** `resume-align.js` only selects, reorders, trims, and fixes banned openers; if you add a transformation that authors new text you lose the "no invented facts" guarantee and the verifier's number check. `npm run test:align` must stay green.
- **`GENERATE` needs `jsonContent` and a confirmed parse.** Do not bypass `parseReview`; a wrong parse silently ships a wrong PDF.
- **Daily lexicon updates use the required `https://www.onetcenter.org/*` host permission.** It sits in `host_permissions` so the worker can refresh silently; there is no toggle or Update button and no prompt path. If the fetch fails, the last good copy stays and `skillLexiconMeta.lastError` records it.
- **Generation is free; only sync needs a session.** The worker cannot read a Clerk session, so pages publish `proAccessCache` and `getGenerationAccess()` reads it for `signedIn` / `isSupporter` only — it never denies. Any new message must not gate on that snapshot.
- **Skill lexicon storage is ~1 MB.** `chrome.storage.local` defaults to 10 MB; keep the compact row format (`compactLexicon`) rather than storing expanded objects per term.
- **`jsonContent` is the only input the engine accepts.** There is no raw-text generation fallback anymore; if a resume has only `content`, it must be parsed and saved in Settings first.
- **Generation never requires a session or a plan.** A stale or missing `proAccessCache` snapshot only hides the account label; it can never block a run. The panel's `#signinCard` and `#planLockCard` were removed in v11.0, and `npm run test:access` pins that they stay gone.
- **Manifest `key` field is intentionally absent.** Chrome assigns a fresh extension ID on first load. Do not re-add it (it would lock all contributors to one ID).
- **`host_permissions`** in `manifest.json` covers Clerk + Convex + `https://text.pollinations.ai/*` (Resume Health Check) + `https://www.onetcenter.org/*` (daily skill and job-title directory refresh) + `https://pocket-resume.xyz/*` (daily company, job-title and location directory refresh). Update both the manifest and this file if you add a new backend.
- **Chrome extension service workers can be killed** between messages. Do not store in-memory state across calls — read from `chrome.storage.local` each time.
- **Content script CSP**: avoid inline scripts / eval in `content.js`. The page's CSP applies.
- **Programmatic injection needs a `runtime.lastError` check.** `chrome.scripting.executeScript` fails on `chrome://` pages, the Web Store, PDFs and tabs where the extension was reloaded. The callback still runs, and Chrome logs *Unchecked runtime.lastError* unless the callback reads `chrome.runtime.lastError`. `getPageContentForTab` / `getPageUrlForTab` resolve an empty result instead of throwing; the panel then shows its normal "read the page" error rather than a console warning.
- **`chrome.scripting.executeScript` needs a host permission; the declarative content script does not.** `host_permissions` covers only PocketResume's own backend, so programmatic injection fails on every job site with *"Cannot access contents of the page"* — and no amount of reloading helps, because the cause is permissions, not a stale page. Anything that has to read a job site (the page reader, the frame snapshot, the Form Filler) must ride the declarative content script in `manifest.json` (`<all_urls>`, `all_frames: true`), which needs no permission and also reaches cross-origin iframes. `activeTab` does not help here: it is only granted on an explicit user gesture and is revoked on navigation.
- **Client-rendered job boards need the JSON-LD path.** Sites like `careers.atb.com` serve a 650-character shell at `domcontentloaded` ("We didn't find any …") and hydrate the posting a moment later; the only lexicon word in that shell is a footer link (`LinkedIn`). `content.js` waits up to 4 s for the body to fill in, and `background.js` merges `JobPosting.description` from the schema.org block, which is present in the initial HTML. Never rely on `document.body.innerText` alone for a JD.
- **The page cache must be validated against the live URL.** `pendingGeneration` caches the extracted page by `tabId` for 15 minutes. Without the URL check and the `tabs.onUpdated` invalidation, navigating the same tab to another subdomain reuses the previous page text *and* URL, so the review dialog reopens with the previous posting's title and `jdCorrections` are read from the old URL. `getPageContentForTab` now compares `cached.url` with `GET_PAGE_URL` and clears the cache on navigation. The job cards are the exception to the cache: `refreshJobCards` re-collects them on every cache hit, because they change with every scroll.
- **A dialog background is never a 14% wash.** `rgba(20, 18, 15, 0.14)` is the old glass tint; used as a dialog background it lets the page show through the text (that is what made the tour cards unreadable). Dialogs use opaque `var(--paper)`, `var(--rule-strong)` as the border and a shadow, in both themes.
- **`document.title` and `og:title` are not the job title.** Greenhouse serves `Job Application for X at Y`, LinkedIn `X at Company — City | LinkedIn Jobs`, Lever `Company - Title`, and SPA career sites a shell (`Careers`, `Linear Jobs`, `CAREERS AT NVIDIA`). Never assign them raw: go through `collectTitleCandidates` → `extractJobTitle`, which cleans wrappers and drops page chrome. A blank title is a valid result and falls back to the resume subtitle.
- **`h1` is not safe either.** Workday's `h1` is the site banner (`CAREERS AT NVIDIA`); HiBob has no heading at all (the title is a `job-ad-title` element). `h1` is one candidate, never the winner by default — source priority puts JSON-LD and a labeled `Job Title:` line above it.
- **Many company career sites embed the posting in a cross-origin iframe.** `synd.io/careers/?gh_jid=…` renders a Greenhouse `job_app` frame; the top document has no title, no JSON-LD and no JD text. `content.js` is declared `all_frames: true` so it runs inside those iframes (declarative injection does not need a host permission; `chrome.scripting.executeScript({ allFrames: true })` does, and fails — do not switch back to it). `mergeEmbeddedFrames` broadcasts `COLLECT_FRAME_SNAPSHOT`, collects `FRAME_SNAPSHOT_RESULT` messages keyed by `sender.frameId`, and adopts the ATS/`JobPosting` frame. Only the top frame answers `GET_PAGE_URL` / `GET_PAGE_CONTENT`, or an ad frame can become "the page". Keep the chrome-frame allowlist (captcha, messenger, ad hosts) or a widget can win the ranking.
- **Convex actions have no `ctx.db`.** An action cannot read or write the database directly; use `ctx.runQuery(internal.module.fn, …)` / `ctx.runMutation(internal.module.fn, …)`. The internal helpers must be **exported** from their file, or `internal.<module>.<fn>` does not resolve at runtime (the failure shows up as "Couldn't resolve api.<module>.<fn>", not as a type error).
- **Do not commit** `cloud-sync.js` / `cloud-sync-core.js` (build artifacts), `convex/_generated/`, or anything from `.env.local`. See `.gitignore`.
- **A broken directory must never break extraction.** Every directory call in `background.js` is wrapped: `resolveExtractedCompany`, `resolveExtractedTitle` and `resolveExtractedLocation` fall back to the raw DOM value, and the stores return an empty directory instead of throwing. If a directory is missing, malformed or offline, the page still generates exactly as before.
- **A fuzzy match is a suggestion, and only an edited field commits it.** `applyCorrection` / `applyTitleCorrection` / `applyLocationCorrection` write the alias for a `suggest` decision only when the user actually typed a different value in the review dialog (`confirmed`). Similarity alone never rewrites or stores anything.
- **Global records are read-only.** A personal record that adds an alias to an official entry points at it with `directoryId`; the bundled records in `libs/*-global.js` are never edited.
- **Official job titles never rewrite the extracted title.** `resolveTitle` only sets `apply: true` for a personal record. O*NET matches are suggestions; forced canonicalization would turn a real headline into an occupation category.
- **The master location is never injected into a posting.** `pickPreferredLocation` only chooses among the DOM candidates. If none matches the resume location, the posting's primary location wins.
- **Location city-only matches must stay ambiguous.** Two Portlands must not resolve to one city. `matchLocation` only accepts a city-only key when exactly one entry has it, and a suggestion is never applied.

## Privacy posture

PocketResume is privacy-first by default. See `privacy-policy.md` for the full policy. The Chrome extension:

- Stores resumes locally in `chrome.storage.local`; cloud sync is opt-in via a free PocketResume account and only talks to the user's own Convex backend
- Keeps the PDFs it generates in the side panel, in the browser's local storage only (`generatedPdfs`). They are never uploaded. The shelf is emptied when a new posting is generated; a ready-made PDF you upload is pinned and kept until you unpin or delete it
- Makes no AI requests except opt-in features the user starts: the Resume Health Check (redacted `jsonContent` to Pollinations, or local Ollama on fallback) and Generate letter (redacted resume profile to the same chain). Resume generation and filling stay local.
- Sends nothing to Clerk/Convex unless you sign in, and then only resumes you sync
- Keeps the personal company, job-title and location directories (`companyDirectory`, `jobTitleDirectory`, `jobLocationDirectory`) on the device. Corrections are never uploaded, never synced and never part of the resume payload. The only directory requests are plain GETs for the public lists from `pocket-resume.xyz`, once a day, carrying no personal data
- Sends one thing without a sign-in: the feedback message you type in Settings → Feedback, with your email address, the extension version, the browser string and (only if you tick the box) the page address. It goes to the developer's own Convex deployment and is emailed to the developer. Nothing is kept in local storage
