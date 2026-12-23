# Changelog

## [11.5.0] — 2026-12-23
### Added
- **Bullets chosen by JD coverage.** The aligner now reads repeated skill phrases from the posting ("distributed systems", "design systems") as weighted terms and scores bullets with the lexicon's aliases, stems and homonym case gate. Bullet selection is global instead of per-role: one budget across all roles, with a greedy marginal-gain pick, so a second requirement is not crowded out by three bullets that all hit the same keyword. A relevant role can keep one extra bullet (`maxBullets + 1`); a low-relevance role drops to one, and the total stays at the old per-role cap.
- **Alias alignment inside bullets.** Where a bullet names a lexicon alias and the posting uses the canonical skill, the token is rewritten to the posting's spelling (`postgres` → `PostgreSQL`, `k8s` → `Kubernetes`). Only for skills already evidenced in the master resume, never for guarded common-word aliases (`node`, `next`, `slack`, `excel`, …) or short forms. Reported as `termsAligned` and shown in the panel match line.
- **JD skill terms and metrics in bold.** The aligned resume carries `emphasis` (top weighted skill terms that actually appear in the summary or bullets). `resume-emphasis.js` lays out mixed bold/regular runs inside the Professional, Double Sided and Academic CV PDFs, and the swarm paper sheet wraps the same words in `<strong>`. Metric numbers (`42%`, `4–6 hours`, `10 minutes`, `11`) are bolded too whenever the sheet comes from a tailored run.
- **Traceable-bullet verifier.** Every output bullet must now trace to a source bullet (after opener fix, alias alignment and clip) — an invented sentence without new numbers is reverted too, not just one with a new metric.

### Changed
- **Trimming never cuts mid-phrase.** `trimBullet` now only trims at a clause boundary whose prefix keeps every number; if no such clause exists the bullet is left whole, instead of falling back to a raw character-limit slice (which turned "…reducing a nightly FMC barcode lookup process from 4–6 hours to under 10 minutes" into "…reducing a nightly FMC"). It also breaks at `, while`, `, using`, `, via`, `, driving` and `to drive / cut / reduce` clauses.
- The panel match line adds `N terms aligned` and `N terms in bold`.
- Duplicate keyword terms that canonicalize to the same skill (e.g. `nodejs` → `Node.js`) are merged before scoring and reporting.

Tests: `npm run test:align` covers phrase terms, elastic bullet allocation, coverage selection, alias alignment + guards, verifier trace revert, safe metric trim and emphasis terms. `npm run test:render` checks skill-term and metric emphasis renders as bold runs inside every layout without spilling past the margin, and `npm run test:resumehtml` checks the sheet's `<strong>` marking (skills + metrics only on tailored sheets) and escaping.

## [11.4.0] — 2026-12-11
### Added
- **Job-board suggestions that follow the screen.** On a listing page (an Indeed search, a company's openings list) the job-details dialog now reads every job card on the page and offers its title, company and location. The list is ordered by what is on screen: a card fully in view comes first, then the nearest one below or above. Scrolling changes the order, so the job you are looking at is the one suggested.
- **Typeahead on all three fields.** Typing in Job title, Company or Location opens a completion list under the field; ↑/↓ moves, **Tab** (or Enter) fills it. With an empty field, pressing ↓ lists what is on the page. Filtering is prefix first, then every word, then substring.
- **Generate, Generate Cover Letter and Track re-read the page every time.** The extracted text is still cached per tab, but the job cards are collected fresh on each click, so a run after scrolling uses the cards under the cursor, not the ones from the top of the page.
- **The most visible card fills the dialog by default** on a listing. Each field is then picked independently: a chip or typeahead pick changes only its own field, so a location can be fixed without rewriting the company (or the title).
- **The tracker entry uses the picked card's own link**, so two jobs from one search page no longer overwrite each other as the same application.

### Changed
- On a listing page the resume's own city no longer picks a card's location, and remembered job-details corrections are skipped (they are keyed by the search URL and would carry the previous card's fix).
- Picking a value off the page is a choice, not a correction: only text you type teaches the company, title and location directories.

### Fixed
- **The tour cards were see-through.** The onboarding cards in Settings and the Job Tracker used a 14% background wash, so the page showed through the text. They are solid paper now, with a readable border and shadow in both themes. The same fix covers the status card, the Settings modal and the tracker's job dialog.

Tests: `npm run test:jobcards` (cleaning, ranking, listing guard, typeahead order), `npm run test:jobcards-dom` (the card collector against a saved Indeed page and a generic openings list in Chromium) and `npm run test:jdreview-dom` (the dialog itself: chips, Tab completion, field independence, Escape, the picked card URL).

## [11.3.0] — 2026-12-04
### Added
- **Company suggestions in the job-details dialog.** The Company field now has the same clickable suggestion row as Job title: the names read from the posting (JSON-LD `hiringOrganization`, labeled `Company:` lines and the page-title suffix) appear as chips, and clicking one fills the field. The existing company extraction is unchanged — the chips are alternatives, not a rewrite.
- **Directory picks for company and location.** When your company directory or the location list recognizes a near match, the dialog adds a dashed chip with the canonical name (*Google* for *Google LLC*, *Toronto, ON, Canada* for *Toronto*). Clicking it fills the field and teaches the directory the posting's own wording as an alias when you save.
- Locations keep their page chips and gain the directory pick, so a posting with a single location can still offer the official spelling.

### Changed
- The three suggestion rows now share one renderer, so title, company and location chips behave identically: current value first, case-insensitive de-duplication, active state on the current value, and 2+ values before the row appears.

Tests: `npm run test:companydir` now pins the candidate extraction (JSON-LD, labeled lines, title suffixes, rejected chrome and role words, no noise from a two-part dash title).

## [11.2.0] — 2026-12-02
### Fixed
- **The tracker's "Submissions over time" chart looked stuck on a date.** The bars were weekly, and each bar was labelled with the Sunday that started its week, so every application sent from Nov 29 to Dec 5 increased a bar labelled **11/29** and the label only changed on Sundays. The chart is now daily: one bar per day, today on the right.
- **Bucket edges followed the clock, not the calendar.** The old chart anchored each week at the current time of day and added a fixed `7 × 24 h`, so an application saved earlier in the day on a week boundary could land in the previous week and DST weeks were an hour wide. Days are now matched by local date key, computed with `new Date(y, m, d - n)` — no millisecond ranges, no DST drift.
- **The chart ignored the applied date.** A bar counted only the day the card was created, so filling in *Applied date* later never moved the application. It now uses the applied date first and falls back to the save date.

### Changed
- **The chart covers the last 30 days** instead of 12 weeks, with a count scale, six date labels, a hover count and the current day filled. Clicking a bar (or pressing Enter on it) lists that day's applications in a panel under the chart.
- **Bars are paper and ink.** The hardcoded blue on a dark baseline is replaced by `libs/theme.css` tokens, so the chart follows the paper/ink theme.
- **Drafts still count**, so the card is titled *Applications over time* with *sent date, or the day it was added* as the rule, not "Submissions".

Tests: `npm run test:timeline` (`scripts/test-timeline.mjs`) pins applied-date precedence, the save-date fallback, drafts, the 30-day window with month rollover, out-of-window and future entries, and the Mar 8 2026 DST week under `TZ=America/Toronto`.

## [11.1.0] — 2026-12-01
### Added
- **Track without generating a resume.** The side panel's second row now has **Track** in place of Quick Download. It reads the posting, opens the same job-details dialog, and adds or updates the tracker entry with whatever title, company, location and recipient you confirm. The button reads **Tracked** as soon as that posting is in the tracker — whether it got there from Generate or from Track — and clicking it again reopens the dialog to fix the details.
- **A ready-made resume in the panel.** The footer drop-to-delete zone is replaced by **Upload a ready-made resume (PDF)**. The file is stored locally and pinned: it survives posting changes, can be dragged onto a page or attached with its own button, and can be unpinned or deleted. Clear removes the posting's generated files and keeps pinned uploads.
- **Download PDF in Settings.** Every resume tab has its own PDF button next to Duplicate, rendering that resume in the style selected in Resume style (Professional, Double Sided or Academic CV). This is where Quick Download moved.

### Changed
- **The Professional layout is shared.** `resume-pdf.js` holds the renderer, so the side panel and the Settings page produce the same PDF.
- **The tracker matches applications by normalized URL, not by status.** Re-tracking an application that already moved to Applied or Interview updates it instead of adding a second card.
- **The panel notice "On-device engine…" is gone.** The match line under the buttons already reports what the run did.

### Removed
- The side panel's **Quick Download** button and its New badge, and the footer drop-to-delete target (every file card still has × and the section still has Clear).

Tests: `npm run test:pdfstore` now covers pinned uploads (survives a posting change, generated files never replace them, Clear keeps them, unpinning restores eviction) and `npm run test:render` checks the shared Professional renderer.

## [11.0.1] — 2026-11-24
### Fixed
- **The cover letter no longer replaces the resume on an application form with two upload fields.** Dragging or attaching a file scored the fields only by their text, so the Resume and Cover Letter fields on an Ashby application tied and the first input in the DOM took every file. The shelf item's `kind` now travels with both attach paths (the *Attach* button's message and the `GET_STORED_PDF` reply the drop bridge reads), a field that names the requested file wins outright, and a drop also carries the element under the pointer so two generic *Upload file* fields are told apart by where the file was dropped.
- **A mismatched upload is refused instead of overwriting.** When the file has a known kind and every upload field names the other one, the attach stops with *"This page has no upload field for that file"* instead of replacing the resume.
- **`cover_letter` is recognised as a cover letter field.** The label match accepted `cover letter` but not the underscore spelling the ATS platforms use for the input id.

Tests: `npm run test:formfill-dom` now covers the two-field Ashby layout (letter-only attach, both files side by side, drop-target selection, mismatch refusal).

## [11.0.0] — 2026-11-21
### Changed
- **PocketResume is free forever, with no account needed.** Generation, cover letters, the Form Filler and the Job Tracker all work signed out. There is no trial, no access window and no paywall: the service worker's generation gate, the side panel's sign-in and plan cards, and the tracker's lock banner are gone. The only thing that still needs a session is cloud sync.
- **Cloud sync is free for any account.** Signing in stores your resumes in the cloud and restores them on another device; signing out stops sync and deletes nothing. `hasCloudSyncAccess()` is now just "signed in".
- **The paid plan is a tip jar, renamed Supporter.** $4/month or $47/year, and it unlocks nothing — it adds a Supporter badge in the panel header, the Settings account card and the Job Tracker badge. The Clerk plan slug stays `pocketresume_pro`, so existing subscribers keep their status and no server config has to change.
- **The 7-day trial and the early-subscriber extension are gone.** Nothing is gated, so a trial had nothing to unlock. `convex/billing.ts` (`billing:extendEarlyTrial`) and its `CLERK_SECRET_KEY` dependency were removed; only an `active` paid subscription counts as a Supporter, so a lingering `trialing` item cannot hand out the badge.
- **The account card is an offer to sync, not a paywall.** Settings → Account now says *No account needed*, with **Sign in to sync** and **Support PocketResume** as the two calls to action. The panel's account button reads Sign in / Account / Supporter.
- **The "Free until Dec 31" countdown is gone.** The timer, the daily access reminder and the plan copy were replaced by a single dismissible supporter nudge that appears after your first generated resume.

### Added
- **`npm run test:access`.** Pins the free model: the worker gate always allows, no `signin_required` / `plan_required` status is left, sync needs a session only, no access window or trial extension remains, the tracker has no lock state, and the docs say signing in is optional.

### Removed
- The `ACCESS_WINDOW` promo window, `isPromoTrialActive()`, `maybeExtendEarlyTrial()`, the `#signinCard` / `#planLockCard` / `#fillProCard` cards, the tracker's lock banner and read-only mode, and the "Create your account" onboarding step.

Tests: `npm run test:access`, plus the existing engine, layout, form-filler, shelf, directory and feedback suites.

## [10.20.0] — 2026-11-21
### Added
- **The app is now paper and ink.** The dark glass theme is gone. Every surface — the side panel, Settings and the Job Tracker — is warm paper with ink type, hairline rules and 2–4px corners, matching the landing page. Fraunces, IBM Plex Sans and IBM Plex Mono ship with the extension (latin subset, ~130 KB) so it reads the same offline.
- **Ink theme.** Settings → Interface → *Ink theme (dark paper)*, or the toggle in any page header, flips the same hues to a dark ground. Paper stays the default.
- **The build simulation.** Generating a resume or a cover letter now renders the result as a paper sheet and lets a swarm of agent cursors build it block by block, with selection boxes, rulers and a percentage HUD. It runs for about eight seconds, has a Skip button, and never runs when the system asks for reduced motion.
- **`resume-html.js`** renders the aligned resume and the cover letter as escaped HTML for that animation. It prints only what the profile holds, so the sheet cannot drift from the PDF.
- **`swarm.html` / `swarm.js`** host the vendored `@magnoscg/agent-build` simulation (MIT) in an iframe, so the agents rebuild the sheet and nothing else.
- **`npm run test:resumehtml`.** Covers the sheet renderer: every populated section, escaping, empty sections, and no invented values.

### Changed
- **The panel header is compact.** A 20px mark and the wordmark, nothing else. The tagline is gone; the mark still opens pocket-resume.xyz.
- **Buttons follow one colour language.** Ink fill for the primary action, hairline for secondary, green for confirm, red for destructive, orange for plan and attention, blue for information. The four accents are semantic now, never decorative.
- **Status is a stamp, not a glow.** The three status channels still run independently, but they print an ink stamp in the header (`Generating`, `Ready`, `Failed`, `Filling`, `Letter`) and a 2px rule along the top edge instead of a colour bloom.
- **The typewriter scramble is gone.** Generate buttons now print a plain `Generating…` while they work. In paper and ink it read as noise next to the build simulation.
- **The animations toggle only controls the build simulation.** It is Settings → Interface → *Build simulation* now, and it no longer sets `html.no-motion`, so turning it off stops the swarm and nothing else. `prefers-reduced-motion` remains the only global motion switch.
- **The PDF layouts are unchanged.** Professional, Double Sided and Academic CV still render exactly as before.

### Fixed
- **The build simulation skipped itself.** The iframe finished loading before the panel had attached its message listener, so the one-shot ready message was dropped and the overlay closed without animating. The panel now pings the iframe until it answers, and only opens the overlay once it has.
- **The shelf's action icons vanished.** Attach, Download, Open and Delete are icon-only buttons; the paper-and-ink stylesheet gave them text-button padding and no `svg` size, so the glyphs had no box to draw in. They are 24px icon buttons again (22px at the narrowest panel), with the PDF badge sized to match.

Tests: `npm run test:resumehtml`, plus the existing engine, layout, form-filler, shelf, directory and feedback suites.

## [10.19.0] — 2026-11-20
### Added
- **Duplicate a resume into a new slot.** The resume editor has a *Duplicate* button next to *Delete*. It copies the resume you are editing — content, icon, label and cover letter — into a free slot, opens that copy so you can make slight changes to it, and leaves the panel generating from the master until you pick the copy yourself. The copy is a separate resume with its own id, so cloud sync keeps the two apart. Three resumes is still the limit; the button turns off when the slots are full.

## [10.18.0] — 2026-11-19
### Added
- **Corrections teach the directories on their own.** The company, job title and location you fix in the review dialog are saved automatically: a typed value becomes the name, the raw text from the page becomes its alias, and the next posting from that employer resolves itself. Nothing is saved twice.
- **`npm run test:jdcorrections`.** Covers the remembered job details: exact URL key, path drift, raw title/company signature, legacy entries, the ten-posting cap and the storage round trip.

### Changed
- **The directory lists are gone from Settings.** The company, job title and location sections were management screens for corrections that now save themselves. The local directories stay, they are just written by the review dialog only.

### Fixed
- **The cover letter forgot the job details you corrected.** Generating the resume and then the cover letter for the same posting reopened the review dialog with the page's raw title, company and location. The corrections are now keyed by URL, by path and by the raw title + company, so a changed query string or a move to `/apply` still finds them, and the last fix is reused inside the panel session. If the letter cannot be rebuilt, the corrected company and recipient are patched into the copy instead of silently keeping the old ones.
- **Title and location corrections were never learned.** The panel asked the stores for `learnCorrection`, which only the company store exposes, so title and location fixes were dropped without an error. The correct learner is resolved now, and a suggestion merges as an alias without a confirmation click.
- **A repeated correction no longer duplicates an alias.** The linked personal record of an official entry is checked before an alias is written, so the same value cannot be stored twice.
- **What's New no longer soft-locks a small screen.** The update card is capped to the viewport and scrolls, the action buttons stay pinned to its bottom, short screens get a tighter layout, and the modal closes on Escape or a backdrop click. The job-details dialog gets the same scroll fix.

Tests: `npm run test:jdcorrections`, `npm run test:companydir`, `npm run test:directories`.

## [10.17.0] — 2026-11-18
### Added
- **Attach puts the resume on the page.** Every file in the panel's shelf has an Attach button now. It finds the upload field on the current page (including a form inside a frame) and hands over the PDF as a real file. Nothing is uploaded anywhere — the file goes from the panel straight into the page.
- **A file input is picked, not guessed.** The upload field is chosen by its label (resume, CV, cover letter, upload, attach), its visibility and its `accept` filter. Spam-trap inputs are skipped.

### Fixed
- **Dropping the card works on every Chrome.** Chromium throws away the bytes of a file that a page builds for a drag once the drag crosses renderers, so a card dragged out of the panel reached the page empty and the application form ignored it. The drag now carries the shelf id as well, the page takes the drop over, reads the file from the panel's storage and puts it on the upload field itself. Drop it anywhere on the application form — the upload box, the page, the form itself.
- **A page that asks for consent is pointed out.** Eightfold-built career sites (Autodesk, and others) hold every resume upload behind a *Data Privacy Agreement* dialog that only opens after a file is picked, and silently throw the file away if it is not answered. The dialog is now scrolled into view and outlined, and the page toast says to answer it.
- **The Form Filler reloads the page instead of giving up.** A tab that never answered (usually because it was already open when the extension loaded) ended the run with *"Could not reach the page. Reload the tab and try again."* The filler now reloads the tab once, waits for the page to settle and tries again. You only get an error when that fails too.
- **The drag payload is complete.** The shelf file id and the file name are put on the data transfer before the file itself, so the drag keeps both the id and the name on every Chrome build.

Tests: `npm run test:formfill` (answers, mapping, wiring, reload-and-retry, drag bridge) and `npm run test:formfill-dom` (detection, filling, attaching and the consent prompt against BambooHR, Ashby, Lever and Eightfold markup).

## [10.16.2] — 2026-11-18
### Fixed
- **The Form Filler finds radio buttons on custom-built forms.** BambooHR, Ashby, Lever and other design systems hide the real control (transparent input) and paint their own on top. The filler treated those fields as missing, so every sponsorship, work-authorization and yes/no question on those sites stayed blank. They are detected and answered from your saved answers now.
- **The filler reads the question, not the options.** Forms that keep the question in a neighbouring block instead of a `<label for>` (BambooHR, Lever) produced a blank or a garbled question, so the saved answer never matched. The question is now read from the label, the group legend or the neighbouring block.
- **A label no longer reads as the question plus every option.** Lever prints its EEO option descriptions next to the select, which made &ldquo;Race&rdquo; look like a race question with &ldquo;Hispanic&rdquo; in it and blocked the match.
- **Custom dropdowns are marked instead of missing.** A state, province or country dropdown that only exists after a click (BambooHR Fabric) cannot be opened from outside the page, so it is highlighted for you and counted as a field you have to answer.
- **Spam traps are never filled.** Honeypot fields (the hidden &ldquo;nickname&rdquo; box) are skipped even when they sit on the page in the open.
- **The panel says what to do when there is no form yet.** Pressing Fill Form on a job description instead of the application form now reads &ldquo;Open the Apply form, then run Fill Form again&rdquo; instead of &ldquo;No empty application fields were found&rdquo;.

Tests: `npm run test:formfill` (answers, mapping, wiring) and `npm run test:formfill-dom` (detection and filling against BambooHR, Ashby and Lever markup).

## [10.16.1] — 2026-11-18
### Fixed
- **The Form Filler reaches the page again.** Filling a form used to inject a script into the tab, which needs a host permission for that site. PocketResume grants none for job boards, so every attempt failed with *"Could not reach the page. Reload the tab and try again."* — and reloading did not help, because the cause was permissions, not a stale page. The Form Filler now runs as a content script, the same way the page reader already does, and needs no permission for the site.
- **Forms inside an application iframe are found.** When a career site renders the application form in a cross-origin frame (Greenhouse, Lever, Workday, HiBob), the fields there are now detected and filled instead of the page reporting nothing to fill.

Nothing else. Job titles, the review dialog, the file shelf, the Job Tracker and resume generation behave exactly as before.

## [10.16.0] — 2026-11-14
### Added
- **Title candidate arbitration.** A posting now offers the title from every source on the page — JSON-LD, `og:title`, `twitter:title`, the heading, job-title class names, the page title and the first body lines — and the deterministic extractor picks the best valid one. The review dialog shows the runners-up as chips.
- **Embedded postings are read.** When a career site renders the posting in a cross-origin iframe (Greenhouse embeds on company sites), the title, company, description and text are read from that frame instead of the surrounding marketing page.
- **A frame snapshot pass.** `content.js` now runs in every frame (`all_frames: true`, no new permission) and answers a `COLLECT_FRAME_SNAPSHOT` broadcast; the worker picks the job-looking frame by host, JSON-LD presence and heading text. Ad, captcha and messenger frames are ignored, and only the top frame answers the normal page read.

### Changed
- **The extracted title is cleaned before it reaches the PDF.** ATS wrappers (`Job Application for X at Y`, `Apply for X`, `Careers at Acme`, `Company hiring X in Toronto | LinkedIn`, `X - Company - City | Indeed`), labels (`Job title:`), req IDs, employment type, `m/f/d` noise and trailing city/remote tails are removed in one shared sanitizer, so extraction and the review dialog now agree.
- **Separator splitting is parenthesis-aware.** `Senior Software Engineer (Remote - Canada)` no longer becomes `…(Remote`, and a title with a real dash (`Product Manager - Open Models`) keeps it.
- **Real titles with `job`/`hiring` inside survive.** `Job Captain` and `Hiring Manager` are no longer mangled to `Captain` and `Manager`.
- **A missing title falls back to your resume's subtitle** instead of the word `Professional` or page chrome like `Linear Jobs`, `Careers` or `CAREERS AT NVIDIA`.

### Fixed
- **Job titles on Greenhouse embeds, HiBob, Workday, Lever, Ashby and LinkedIn** no longer pick up the site shell, the company name or the location text.
- **A blank title never overwrites the resume subtitle**, and a blank review field leaves the aligned resume untouched.

Tests: `npm run test:titles` (wrapper cleanup, separator handling, candidate arbitration, frame-only pages, resume-subtitle fallback).

## [10.15.0] — 2026-11-14
### Added
- **A job title directory that learns.** Correct the job title in the review dialog and PocketResume remembers it. The next posting that uses the same wording is recognized on its own.
- **A location directory with multi-city support.** Every location you correct is saved. When a posting lists several locations and one matches your resume's location, that one is used; if none matches, the posting's primary location wins.
- **Official title and location lists.** A bundled O*NET title list and a GeoNames city list resolve common variants locally — *Sr. Software Engineer* is recognised as *Senior Software Engineer*, *SF* as *San Francisco, CA*. Both lists refresh once a day from the extension's own server; a failed refresh keeps the last good copy.
- **Full review-dialog parity.** Job title and Location now get the same match hint and *Save as alias* / *Add as new* actions as Company. Multiple locations appear as clickable chips.
- **Two new Settings sections.** Settings → Job title directory and Settings → Location directory list what you saved, search the official list, add aliases and delete entries.

### Changed
- **Job titles never rewrite themselves from the official list.** O*NET titles are suggestions only; only your own saved correction changes the extracted title. Locations keep the posting's wording unless you saved a correction.
- **Locations are chosen before alignment.** The selected location flows into the resume header and the review dialog, so the PDF and the saved application agree.

### Fixed
- **A new subdomain no longer reuses the previous posting's title.** The 15-minute page cache is now validated against the live tab URL and cleared on navigation, so the review dialog reads the new posting instead of showing the title you typed on the old subdomain.
- **No more `Unchecked runtime.lastError` on restricted pages.** Programmatic content-script injection now checks `chrome.runtime.lastError`, so `chrome://` pages, the Web Store and tabs opened before an extension reload fail quietly instead of logging an unchecked runtime error.
- Nothing else. Company resolution, resume generation, the file shelf, the Job Tracker and the Form Filler behave exactly as before.

## [10.14.0] — 2026-11-14
### Added
- **A company directory that learns.** Correct the company name in the side-panel review dialog and PocketResume remembers it. The next posting from that employer is recognized on its own — no second correction.
- **An official directory to match against.** A bundled list of well-known employers (legal names, aliases and domains) resolves the variations job boards use — *Google LLC* becomes *Google*, *Microsft* is offered as *Microsoft*. Matching is local and deterministic; no AI reads the page.
- **A personal directory, on your device.** Settings → Company directory lists what you saved, searches the official list, adds or removes aliases, and deletes entries. It lives in the browser only — never uploaded, never synced.
- **A daily dataset refresh.** The official list is checked once a day against the extension's own server. A failed or malformed refresh keeps the last good copy, and the bundled list always works offline.

### Changed
- **The extracted company is resolved before it reaches the PDF.** A confident directory match rewrites the employer to its canonical name; the original DOM value stays available in the review dialog. A fuzzy match never rewrites anything — it is offered as a suggestion.
- **Corrections are confirmed before they merge.** When a corrected name resembles a company you already have, the review dialog offers *Save as alias* or *Add as new* instead of creating a duplicate on its own.

### Fixed
- Nothing else. Resume generation, the file shelf, the Job Tracker and the Form Filler behave exactly as before.

## [10.13.0] — 2026-11-13
### Added
- **A feedback box in Settings.** Settings → Feedback takes your email and a message and sends them to the developer. No account needed — signed-out users can send too.
- **The message lands in a real inbox.** Feedback goes to the developer's own server, which stores it and emails it straight to the developer with *Reply* pointing at the sender's address.
- **You choose what is attached.** The extension version and browser are included so a bug report can be acted on. The page you are on is only included if you tick *Include the page I'm on*, and only its address — never what is written on it. Resume content and job postings are never included.
- **A mail app fallback.** If the feedback service is unreachable, the box offers to open your own mail app with the message written out for you.
- **The shelf names the job you are on.** The Files section now has a title line — `Helcim · Software Developer` — that **typewrites** itself whenever it changes, with a blinking caret.

### Fixed
- **The old job name no longer sticks.** Generating for a new posting no longer leaves the previous posting's company and title on the stored files. A new posting's label replaces the old one outright — an empty company now means *unknown*, not *the company from the last job*.
- **You can see the swap.** When the files are replaced, the new cards slide in, the title flashes, and the shelf says *Replaced the files from the previous posting.* for a few seconds.

### Changed
- Nothing else. Generation, the side panel and the Form Filler behave exactly as before.

## [10.12.0] — 2026-11-13
### Added
- **PocketResume now lives in a side panel.** Click the toolbar button and the panel stays open next to the page while you work — no more popup that closes when you look away.
- **Your generated PDFs stay in the panel.** The resume and cover letter you generate are kept locally instead of being dumped in your Downloads folder, so there is no pile of `Resume_John_Doe.pdf` copies to delete. The shelf sits under the four panel buttons, right above the delete zone.
- **Drag a file onto the page.** Each PDF is a draggable card. Pull it onto a file picker, an upload box or any page that takes a document — the file lands there as a real PDF.
- **A delete zone at the bottom.** Drag a card onto it and the file is removed from the browser. Every card also has a × button and the section has a *Clear* button.
- **One posting at a time.** Generate on a new job posting and the previous files are replaced automatically, so the panel always holds the files for the job you are on.
- **Download too (optional).** A new *Download too* toggle next to the file list — and the same switch in Settings → Interface — saves a copy of every generated PDF to your computer as well. It is off by default.
- **Stale files are flagged.** When the panel is showing files from another posting, it says so instead of pretending they belong to the page you are on.

### Changed
- **The popup is now the side panel.** The same UI, a new home: the panel keeps its state between tabs, and the toolbar icon opens it.
- **Form Filler reports a number, not a list.** After a fill, the panel says how many fields still need you instead of listing every question. The unanswered fields are still marked on the page itself.
- **The job posting URL comes from the page, not the tab.** The panel reads the URL from the page content script, so remembered job details and the file shelf keep working without asking for broad browsing-history access.

### Fixed
- **URL keys no longer double up a question mark.** The key used to remember job details could end in `??`, which made two different postings look alike.

## [10.11.0] — 2026-11-13
### Added
- **Form Filler is back, and it runs on your saved answers.** Fill Form fills the empty fields on an application form from answers you save once in Settings — name, contact details, location, work eligibility, salary expectation, start date, links and the Yes/No questions forms keep asking. The tape is off the button.
- **Your own answers for the open questions.** Add a question you meet often with the answer you always give, and it matches on the question text.
- **One click from your resume.** *Auto-fill from my resume* in Settings → Form filler reads the name, email, phone, city, links and years of experience out of the resume you already built. It never touches a box you already filled.
- **Nothing is guessed.** A question with no saved answer is left empty and highlighted with a dashed amber outline, so you can see exactly what still needs you. The popup lists those questions and copies them to the clipboard.
- **It never submits.** Fill Form only types into empty fields. Consent boxes, terms, captchas and anything you already answered are left alone, and the form is never sent for you.

### Changed
- **Form Filler setup lives in Settings → Form filler.** One card holds every answer, the pill says *Ready* or *Not set up*, and *Guide me* walks through it.
- **The AI extraction step is gone.** Auto-fill from your resume is now a local, deterministic read of the resume you already have. No provider call, no upload.

## [10.10.1] — 2026-11-13
### Added
- **Job details are remembered per posting.** Correct the job title, company, location or recipient in the review dialog and the fix is remembered for that posting, so Generate Cover Letter opens with it already filled in — no typing it twice.
- **Only the fields you changed are kept.** Everything you did not touch keeps coming from the live extraction, so a later posting never inherits a stale value. Clearing a wrong company keeps it cleared.
- **The memory works with the dialog off.** With *Review extracted job details* turned off, the remembered correction still lands in the PDF, the resume header and the Job Tracker entry.

## [10.10.0] — 2026-11-13
### Added
- **See what we read from the posting.** Before a resume or cover letter PDF is saved, PocketResume opens a small dialog with the job title, company, location and recipient it extracted from the job posting, and lets you edit any of them. The corrected values go into the PDF, the resume header and the Job Tracker entry.
- **Keywords on screen.** The same dialog lists the keywords matched from the posting, with the skills PocketResume added to your resume marked with a `+`.
- **A 30-second auto-save.** If nobody touches the dialog, it saves after 30 seconds with whatever was extracted. Typing in any field stops the timer completely, so an edit is never overwritten. Cancel saves nothing at all.
- **Turn it off.** *Don't ask again* in the dialog, or the new *Review extracted job details* toggle in Settings → Interface, disables the dialog. The toggle brings it back.

## [10.9.0] — 2026-11-12
### Changed
- **The paste box steps aside.** Once a resume has any content, Settings hides the paste/parse card and shows a small "Paste / import an existing resume" link instead. One click brings the parser back, and it hides again once you parse.
- **Cover letter generation lights up the popup.** Generate Cover Letter now pulses blue while it works and settles green when the PDF is ready (red when it fails), matching Generate Resume. The Settings "Generate letter" writer shows a blue glow and spinner while the provider writes.

### Fixed
- **Settings no longer opens blank.** A resume saved from Settings used to leave the form empty after a reload, because the page called a setup-complete card that only exists in the popup. The form, cover letter editor and cloud sync all load again.

## [10.8.0] — 2026-11-11
### Added
- **Long-resume warning.** PocketResume now says when a resume is too long for the one-page Professional layout. Settings shows a notice once per resume (dismissed until the resume grows again), and Generate Resume / Quick Download ask before saving a two-page PDF. The generation warning has a **Never show this again** button.
- **Cover letter preview header.** The live preview in Settings is labelled "This is how the letter will look", with the sample company and role filled in.

### Changed
- **Skill directory updates run every day, silently.** The vocabulary refreshes from O*NET once a day and on the first open after that window, with no toggle or manual update button. `onetcenter.org` is now a required host permission so the refresh never prompts.
- **Unverified JD keywords are always on.** The "Skills on generated resumes" setting is gone; generation always merges job-posting keywords your resume never mentions, so review the skills before sending.

### Fixed
- **Editing a bullet no longer jumps to the top.** Adding or removing a bullet or entry keeps your scroll position, and a new bullet or entry is focused in place.
- **A renamed resume keeps its name.** The label is written to the resume as you type, so adding a project or bullet no longer reverts it to the old name.

### Removed
- **Skills on generated resumes** and **Skill directory** sections in Settings.

## [10.7.2] — 2026-11-10
### Fixed
- **Share dialog shows the share icon.** The invite modal's header glyph was an upload arrow (box with an arrow pointing up), which read as "upload a file" instead of "invite a friend". It now uses the same three-node share icon as its Share with friends button.

## [10.7.1] — 2026-11-10
### Fixed
- **Ordinary words no longer become skills.** The skill extractor matched the JD case-insensitively, so plain prose hit homonym entries in the O*NET vocabulary — "reduce the backlog" became the `REDUCE` computer-algebra system, "lean on data" became `Lean Manufacturing`, "excel at demos" became `Microsoft Excel`, and "sketch out" became `Sketch`. Terms in the new `AMBIGUOUS_SKILL_KEYS` set now need case evidence: an all-caps hit, or a capitalized hit that does not start a line or sentence. Real mentions (`REDUCE, Lean Six Sigma, Sketch` in a skills list) still match, and normal skills stay case-insensitive, so lowercase `python` / `docker` still count. The same gate applies to the resume-evidence check and the verifier, so a bullet that happens to contain "reduce" can no longer pull the term in.

## [10.7.0] — 2026-11-08
### Changed
- **Double Sided is now a one-page layout that never clips.** Before rendering, the layout measures every block, then tries progressively tighter spacing, then shortens per-entry bullets, then trims the least important sections (Open Source → Awards → Publications → Certifications → Links → Projects → oldest roles). The match line in the popup reports what was trimmed, so nothing silently disappears off the page edge.
- **Academic CV paginates cleanly.** Paragraphs and entry headers check for space before drawing, an entry header never separates from its first bullet, and long titles reserve room for the right-aligned date instead of overlapping it. Multi-page CVs get a `Name - page` footer on every page.
- **Bullets and separators render again.** The shared PDF sanitizer no longer strips `•`, so Double Sided bullets, skill-group separators, and Research Interests read correctly. Accented Latin characters (`é`, `ñ`, `ü`) are kept instead of being blanked.
- **No duplicated content.** Projects are listed once (Open Source only appears for explicitly saved open-source entries), and LinkedIn/GitHub links no longer repeat the contact line.

### Removed
- **FAANG layout.** Professional already rendered that layout. Saved `faang` selections move to Professional automatically.

### Added
- `npm run test:render` — renders fixture resumes through `resume-renderers.js` and asserts one-page Double Sided fit, no text below the page margin, Academic CV pagination and footer, and no duplicated projects.

### Fixed
- **Headers typed on one line keep their title and company.** A line such as `Senior Data Scientist | Acme | Mar 2021 - Present` used to be swallowed as a date range, leaving the entry with no title or employer. The parser now splits the header from the dates.
- **Education lines parse degree and school correctly.** `MSc, Statistics — University of Toronto — 2015 — Toronto, ON` now yields degree `MSc, Statistics`, school `University of Toronto`, year and location, instead of treating the field of study as the school.

## [10.6.0] — 2026-11-08
### Added
- **Cover letter gate.** Generate letter in Settings now waits 60 seconds per resume between attempts and shows the remaining time on the button, so repeated clicks cannot drain the free Pollinations quota (or keep hammering the local Ollama fallback). The wait survives a reload because it is stored with the resume.
- **Overwrite confirmation.** If the active resume already has a letter body, Generate letter asks before replacing it. Copy prompt and manual paste stay ungated.

### Fixed
- **Provider limits now drive the gate.** A 402 with `Retry-After` or a 429 from either provider extends the cooldown to the wait it asked for (capped at 15 minutes) instead of surfacing a generic failure, and the button counts down that wait.

## [10.5.0] — 2026-11-07
### Added
- **A cover letter per resume.** Every resume tab keeps its own greeting, body, and sign-off, saved with that resume and synced to your account. Generate Cover Letter now uses the selected resume's letter instead of one global template.
- **Generate letter.** Inside Settings → Cover letter, one click writes a short general letter (~150 words) from the active resume using the same provider chain as the Resume health check — Pollinations first, local Ollama as the fallback. Contact details are redacted; the previous letter is kept if writing fails.
- **Sticky Job Tracker columns.** Long columns now scroll inside their own card while the column heading and job count stay visible at the top.
- **Cover letters in cloud sync.** The Convex resume schema now stores each resume's cover letter, so it follows you across devices.

### Changed
- **Copy prompt returns the body only.** The assistant prompt now asks for 120–160 words, no greeting, date, or sign-off, and keeps `{{company}}` / `{{role}}` for PocketResume to fill in.
- Cover letter actions live in one place: Generate letter (writes it for you), Copy prompt (for an assistant), and Show sample.

### Fixed
- **Cover letter no longer rides on one global setting.** Editing one resume's letter never changes another's, and the popup matches the letter to the resume it is generating from.

## [10.4.0] — 2026-11-07
### Changed
- **Premium interface pass across the popup, Settings, and Job Tracker.** The solid black backdrop is gone: the popup is now a translucent frosted card over a soft ambient mesh, and Settings and the Job Tracker use the same warm-orange/cool-blue gradient wash instead of a flat `#050506` page.
- **Every control is icon + label.** Buttons that were text-only (Create account, Sign in, Do it, Let's go, Save Settings, Parse resume, Copy prompt, Mark fixed, Add job, Skip, Next, Reset filters, and the rest) now carry a matching inline SVG icon. Icon-only controls (error details, modal close, remove round) got proper labels and hit targets.
- **Redesigned toggle switches.** The small grey pill is replaced by a 60×32 switch with an orange gradient when on, a larger knob, and an ON/OFF label inside the track. Applies to Animations, unverified JD keywords, weekly skill update, and the Resume health check.
- **Text legibility raised everywhere.** Dimmed copy went from 52% to 86% white, faint copy from 32% to 72%, and nothing renders below 11px. Badges, offline notes, plan pills, and the Quick Download "New" badge all got bigger and higher contrast. The Quick Download label no longer shrinks to fit its badge — the badge floats in the corner instead.

### Fixed
- **Toggle state labels showed the wrong word.** Animations, unverified JD keywords, and weekly auto-update are on by default but their switches read "OFF" until clicked, because the label was hardcoded in the markup. The label now follows the real checkbox state on load, on every change, and when storage changes in another tab.

## [10.3.0] — 2026-11-07
### Added
- **Pro plans with a free trial.** Monthly billing at $4/month (about $1/week) and yearly billing at $47/year, both with a 7-day trial. Everything stays free to try until Dec 31; subscribing before then extends the trial to Jan 7, 2027. Cloud sync now requires Pro after the free period (existing cloud resumes are kept, not deleted) and free sign-ups no longer imply lasting access.
- **Animations toggle** (Settings → Interface). Turns off the scramble text, glows, and hover motion everywhere and makes generation instant. The Resume health check keeps its progress animation.
- **Cover letter progress state.** Generate Cover Letter now has a pencil-on-paper icon and its own blue progress animation, separate from Generate Resume.

### Fixed
- **Popup sign-in and sign-up buttons.** They called Clerk from the popup bundle, which has no Clerk UI, so they only produced a red error glow. They now open Settings and launch the full sign-in/sign-up window.
- **Free plan counted as Pro.** Clerk assigns the hidden `free_user` plan as an active subscription item; the subscription fallback treated it as Pro and then tried to extend its (disabled) trial, producing `plan_free_trials_disabled` 403s. Only items whose plan slug is a Pro/legacy plan now count, and the early-trial action fails soft (`not_pro_plan`, `trials_disabled`) instead of throwing.
- **Pricing table double-mount and close crash.** Opening the Pro panel twice (deep link plus See Pro plans, or a double click) cleared Clerk's live React tree, and closing it unmounted then cleared the same tree — both threw `removeChild` `NotFoundError` and left the table blank on reopen. The table now mounts once per page, close only hides the panel, and `cloud-sync.js` guards mounts with a mounted-node set.
- **Popup gate refresh.** The popup re-resolves sign-in and plan state when the access snapshot or resumes change in another tab.

## [10.2.0] — 2026-11-02
### Added
- **Resume Health Check** (beta) — opt-in rule-based review that sends a redacted copy of your resume to Pollinations and flags action verbs, quantification, tense, contact completeness, skills/education, and more. If Pollinations fails, it falls back to a local Ollama server at `http://localhost:11434` — no provider setup, nothing to configure. Mark issues as fixed locally for a score bump; an open issue blocks a re-check until it is fixed, and checks are rate-limited to one per minute per resume. Re-checks go stale when you edit the resume.

### Removed
- **ATS Score Checker** and **Refine Resume** — removed to focus on JD-aware tailoring in the core flow.

All notable changes to PocketResume, newest first. The version number matches `manifest.json` → `version`.

Notes on history:

- The project began at **1.0** (initial commit 2026-01-21). There was no published **0.x** build.
- A few store builds shipped without a tagged git history (**7.8**, **7.9**, **8.5**) and are reconstructed from the build artifacts in `dist/`.
- Version numbers **7.7** and **8.1** were skipped.
- The git tag `v7.1` was a docs-only tag on manifest version `7`.

---

## [10.1.1] — 2026-11-02

### Changed

- **Generate Cover Letter now matches Generate Resume.** Same footprint and state styling (full width, 56px, glow, hover lift) in the blue accent.
- **Uniform collapsible cards in Settings.** The summary rows (Skills on generated resumes / Skill directory / Cover letter) share one fixed-height style and all expanded bodies get proper padding again — the Form Filler removal had orphaned the only `.app-profile-body` padding rule.
- **The resume PDF download waits for one busy-text loop.** Generation is instant as before; the scramble animation plays one full pass, then the PDF saves. Cover letters still download instantly. `prefers-reduced-motion` skips the wait.
- **Settings sidebar reordered.** Account → Skills on generated resumes → Skill directory → Cover letter. Job Tracker settings removed (capture is always on by default) and the dormant Form Filler setup section is hidden while the feature is rebuilt.
- **"Add unverified JD keywords" is now on by default.** Existing users keep whatever they saved; new accounts and anyone who never touched the toggle get JD keyword matching.

### Added

- **Icons on resumes.** Each resume label gets an icon picker in Settings (10 inline SVG icons) shown on the resume tabs and the popup resume selector. Stored locally as `resumes[].icon` (`doc` default).

### Removed

- The dead "Offline Mode" settings block (drag-over markup from the pre-on-device engine).
- The v10.0 / v10.1 What's New modal — replaced by this 10.1.1 announcement (on-device engine, speed/accuracy, new UI and settings).

---

## [10.1.0] — 2026-11-02

### Fixed

- **Job-description skills now reach the generated resume.** `alignSkills` collects skill terms from every zone (title, requirements, a plain `Skills:` / `Tech Stack:` / `Core Competencies` section, responsibilities, preferred), ranks them by JD weight, and adds the ones your master resume already evidences — up to 10 additions, 30 skills total.
- **New `skills` zone in the JD parser.** Generic skills headings used to fall through to whatever section preceded them (usually "About us", the lowest weight), so JD keywords scored near zero. They are now weighted like requirements and count toward the match score.
- **Alias spellings no longer get dropped.** A master resume that says `k8s` while the JD says `Kubernetes` kept losing the skill during verification; skills are now accepted when the canonical name *or* any alias is evidenced, and display the canonical name (`k8s` → `Kubernetes`, `React.js` → `React`).
- **Duplicate skills removed.** The merged list dedupes on the lexical identity: `React` / `React.js`, `javascript` / `JAVASCRIPT`, and `Apache Spark` / `Spark` collapse into one entry. `skillGroups` is rewritten to match, so the Double Sided and Academic CV layouts — which render the groups, not the flat list — show the same skills.
- **No more phantom skills from substrings.** Skill evidence is matched on word boundaries instead of `String.includes`, so "Google Cloud" no longer counts as the skill `Go`.
- **Bundled skill directory was missing 18 core terms.** The O*NET bundle filter discarded every curated term that had no alias (`SQL`, `Jira`, `Agile`, `Scrum`, `Kanban`, `Salesforce`, `SAP`, `QuickBooks`, `Sketch`, `Confluence`, `Ansible`, `Jenkins`, `Windows Server`, `GAAP`, `IFRS`, `HIPAA`, `GDPR`, `Six Sigma`) and everything starting with punctuation (`.NET`). Curated terms are now always kept, punctuation-leading names are allowed, and the reported count matches the real term count.
- **`Java` was missing from the vocabulary.** O*NET only ships `Oracle Java` / `Enterprise JavaBeans`, so a plain "Java" in a posting matched nothing. Added curated aliases and terms for `Java`, `C/C++`, `Springboot`, `Microservices`, `Symfony`, `Zend`, `Play Framework`, and `JSON`.
- **Page text now falls back to the posting's JSON-LD description.** When the visible page is mostly navigation chrome (or the description is injected late), the schema.org `JobPosting.description` is used instead of the chrome. `content.js` also prefers the largest main/article block over the raw body. The HTML→text conversion now preserves block-level line breaks (it used `innerText` on a detached node and collapsed the whole posting into one line, which killed heading detection), and `mergePageText` keeps those newlines. Social/nav chrome (`LinkedIn`, `Facebook`, `YouTube`…) is excluded from the JD skill set.
- **Alignment diagnostics.** The worker logs `[Align] pageChars / descriptionChars / jdSkills / masterSkills / added / noEvidence / score` for every run, and the popup match line shows keyword count, skills added, how many JD skills were skipped for lack of evidence in your resume, and whether your resume has any skills at all.
- **Single-page career sites get time to render.** `content.js` now holds the response for up to 4 s (polling every 250 ms) when the body is short or still shows an empty state ("We didn't find any …", "Loading"), and the worker retries twice, 1.5 s apart, with the page cache bypassed when a run still finds zero skill keywords.
- **A stale page scrape retries itself.** The 15-minute page cache is bypassed and the page re-read once when a run finds no skill keywords, instead of shipping an unaligned resume.
- **No more phantom location.** The old city/state heuristic could read "…we mostly use React, Node.js…" as location `React, Node`; locations are now only taken from a short line with a real state/province/country.
- **Generic vocabulary no longer counts as a skill.** `Programming`, `Programming languages`, `Google`, `computer science`, `tools` and similar O*NET entries are excluded from the JD skill set and from the match score.

### Notes

- Additions default to requiring evidence in the master resume — the engine never invents a skill or a number. `npm run test:align` covers the new cases.
- **Added `Settings → Skills on generated resumes → Add unverified JD keywords`** (off by default). When on, `alignResumeJson` also lists JD keywords the resume never mentions (cap still applies), the verifier leaves them alone, and they are reported separately as "unverified" — review them before sending.

---

## [10.0.0] — 2026-11-02

### Changed

- **The on-device resume engine is now the only generation path.** BYOK is gone: no provider picker, no API key fields, no model overrides, no custom endpoints, and no third-party AI calls. Paste your resume once, correct the parsed form, and every generation runs locally in milliseconds. `background.js` no longer contains a provider layer.
- **Resume data model is JSON-canonical.** `resumes[].jsonContent` is the source of truth; `content` is kept only as a migration backup (`legacyContent`). Save Settings writes the JSON the form represents.
- **Settings shows an editable resume form instead of raw text/JSON.** Header, summary, skills, experience, projects, education, and certifications are repeatable fields with add/remove controls. JSON export/import lives under Advanced for support and portability.
- **New deterministic parser (`resume-parse.js`).** Rewritten from the old offline fallback: contact splitting (email/phone/location/links), `Title at Company` / `Title | Company` / `Title — Company` headers, multi-line bullets, date ranges, section aliases, skill groups (`Languages: …`), education with year/location. Output is validated and normalized into the renderer schema.
- **Existing users are migrated on first Settings load.** Raw `content` is parsed, stored as `jsonContent`, and flagged `parseReview`. Generation stays blocked until the parsed form is confirmed once; the original text is preserved in `legacyContent`.
- **Separate Generate Resume and Generate Cover Letter buttons.** The cover letter is always built from your saved universal letter with `{{company}}`, `{{role}}`, and `{{recipient}}` substituted from the detected posting. A missing template shows a direct link to Settings instead of failing the resume.
- **Cover letter section is now guidance-first.** Settings includes writing steps, a sample letter, a one-click copyable prompt for any external assistant, and a live preview with sample substitutions.
- **Job Tracker capture is always on and free.** Every successful generation writes a card with the job URL, company, and role (JD metadata first, page-title heuristic second). Dedupe is on URL.
- **Accounts gate the engine.** Everything is free for signed-in accounts until **Dec 31, 2026**. After that, generation and tracker editing require a Pro plan; the resume form, JSON export, and account controls stay available. A daily reminder appears in the popup and tracker from Dec 24.

### Removed

- Provider settings (OpenAI, Anthropic, Gemini, OpenRouter, custom endpoints), API-key storage keys, model overrides, and the optional AI host permissions.
- AI resume generation, AI cover letters, AI JSON extraction, AI refine, AI ATS checks, and Profile Autofill calls.
- The popup AI/Offline mode switch, offline fallback settings, the cover-letter toggle, and the no-JSON/offline-offer cards.
- The capture-and-render feature tour entry points until its screenshots are re-captured for the new UI.

### Fixed

- **Quick Download and Generate share one gate.** Both require a signed-in account, a built resume, and a confirmed parse; neither can produce a PDF the tracker did not capture.
- **Two PDFs in one popup session still download.** Resume and cover letter continue to save through `chrome.downloads` rather than `doc.save()`.

### Notes

- Refine Resume, Check ATS, Profile Autofill, and Form Filler are visible but disabled with a **Soon** badge while they are rebuilt deterministically.
- `npm run test:align` now also covers the new parser (contact splitting, multi-entry parsing, normalization).

---

## [9.1] — 2026-10-26

### Added

- **Offline mode — a JD-aligned resume with zero tokens.** New **AI / Offline** switch under the popup header. Offline runs entirely on-device: the job posting is parsed deterministically (JSON-LD `JobPosting` first, then heading/zone heuristics), required and preferred requirements are weighted, and your saved JSON profile is aligned to them — JD title/company/location filled in, skills ranked by JD relevance, the strongest 2–3 bullets per entry kept and ordered first, banned openers fixed, long bullets trimmed at clause boundaries. Bullet wording is never rewritten, and a verifier reverts any field that would introduce a number not present in your profile. The popup reports the JD match score and the requirements it could not find. Pro feature (launch promo applies).
- **Automatic offline fallback after three failed AI attempts.** When generation, JSON parsing, or PDF rendering fails, the error card offers "Generate offline" with a "Always use offline when AI fails" checkbox. The choice persists as `offlineFallback` (`ask` / `auto` / `off`, editable in Settings). `auto` runs offline immediately on the next failure; `off` never offers it.
- **Universal cover letter fallback.** Settings → Cover letter fallback stores one letter with `{{company}}`, `{{role}}`, and `{{recipient}}` placeholders. If the AI cover letter fails (or offline mode has the cover-letter toggle on), this letter is rendered instead of failing the whole run. Pro feature.
- **Skill directory with weekly updates.** Offline mode reads a skill vocabulary built from the public O*NET 31.0 database (Software Skills + Essential + Transferable Skills, CC BY 4.0, U.S. Department of Labor), plus a curated alias map (`k8s` → Kubernetes, `react.js` → React, `postgres` → PostgreSQL…). A bundled subset (~8k terms) ships with the extension; a `chrome.alarms` job refreshes the full list weekly when Pro and the `onetcenter.org` permission is granted, and Settings → Skill directory has **Update now**. Failures keep the last good copy and report the error.
- **Structured page capture.** `content.js` now returns JSON-LD `JobPosting` fields, `og:title`, and page headings alongside the page text, cached with the posting for 15 minutes. Both the AI prompt path and offline alignment use the same capture.
- **Offline parsing for resumes without extracted JSON.** If the selected resume has no `jsonContent`, offline mode offers one-click **Extract JSON** in Settings, or a clearly-warned "Try offline parse from raw text" fallback that maps headings, contact details, dates, and bullets heuristically (`parseQuality: 'low'` in the report).

### Changed

- **Edge glow replaces the horizon line.** The purple hairline across the popup is now two vertical hairlines at the left and right edges with matching bloom; status colours (generating / success / failure / filling) and the pulse still drive both.
- **Popup generation progress and labels follow the active mode** — the button reads `Generate Resume PDF (offline)` in offline mode and returns to the same label after success or failure.
- **Cover-letter failures no longer fail the run.** A generated resume is kept and the universal letter (or a Settings prompt) takes over.

### Fixed

- **PDF downloads go through the downloads API.** Resume and cover-letter PDFs were written with jsPDF's `doc.save()`, i.e. a synthetic anchor click. Only the first download inherits the click's user gesture; the cover letter fires after a `sendMessage` round-trip, so Chrome treated it as an automatic download and silently blocked it (opening DevTools made it go through). Both PDFs — and the Double Sided / Academic CV renderers — now save through `chrome.downloads.download` with a blob URL, falling back to the anchor click only if that API is unavailable. `downloads` is now a declared permission.
- **Offline cover letter reports its outcome.** Offline runs now return `coverLetterStatus`, the popup staggers the letter download behind the resume, and a skipped letter shows *"Cover letter skipped — add a universal cover letter"* with a link straight to that Settings section instead of failing silently. The popup also passes the cover-letter toggle state with the request, so a just-toggled switch cannot be lost to a storage race.
- **`document.body.innerText` whitespace collapse no longer destroys section boundaries.** Page text keeps line breaks (only horizontal whitespace and blank-line runs are collapsed), which the deterministic zone parser needs and which also gives the AI prompt cleaner structure.
- **Cover letter can no longer lose the resume.** Previously a cover-letter parse error replaced a successfully generated resume with a red error state.

### Notes

- Offline mode is intentionally a selection/reordering pass, not a writer: it cannot rephrase a bullet to insert a keyword, and synonym-free gaps ("payment rails" vs "fintech") show up as missing requirements in the report rather than being guessed.
- O*NET data attribution (CC BY 4.0) appears in Settings → Skill directory and in `NOTICE`.

---

## [9.0.1] — 2026-10-17

### Fixed

- **Pro plans are recognised again — Form Filler and the Job Tracker unlock for paying accounts.** The plan was only ever resolved inside the service worker, and the worker cannot hold a Clerk session: clerk-js keeps its client token in an httpOnly cookie on Clerk's Frontend API domain, which a service worker can neither read nor refresh. Every plan check therefore came back "signed out", which failed the Pro gate closed — the popup showed "Start free", Form Filler answered "upgrade required", and the signed-in state the options page had published was being deleted on every check. Sign-in is now performed in the page realms (options, popup, tracker), which do hold the session, and the worker trusts the access snapshot those pages publish. Anyone on a paid plan who was locked out should reload the extension once.
- **The popup no longer hides its own account button.** A failed message to the worker used to resolve as "allowed" with no signed-in state, which rendered nothing at all; it now retries once and shows Sign in / Start free / Upgrade instead of vanishing.
- **The Pro pricing table loads reliably.** Opening Settings → "See Pro plans" could fail with "Clerk was not loaded with Ui components" even with everything configured correctly in Clerk. Two causes: Clerk's UI was handed over as a module namespace instead of the branded UI object Clerk expects, so `load()` finished successfully while quietly skipping its UI components; and a second caller could pick up the Clerk client before that load finished. Clerk is now given the branded UI object, initialisation is a single shared promise every caller waits on, and a Clerk start-up failure now reports itself instead of surfacing later as a pricing error.
- **Plan changes in the Clerk dashboard apply without signing out again.** The user record is refreshed (throttled to once a minute) before the plan is read, so metadata edits land on the next check.

### Changed

- **The account bundle is built twice from one source.** `cloud-sync.js` (options page only) keeps the Clerk UI needed for the sign-in modal and pricing table; `cloud-sync-core.js` (popup, tracker, service worker) ships without it. Both are minified: the popup/tracker/worker copy drops from 6.5 MB to 0.9 MB, and the options copy from 6.5 MB to 2.8 MB.
- **Resume auto-sync moved out of the service worker** into the pages that own the session (`CloudSync.startAutoSync()`), since the worker could never authenticate a Convex request. Sync now runs while the options page is open rather than always.

---

## [9.0] — 2026-10-17

### Added

- **Quick Download** — a new popup button (paired with Settings) that instantly exports the selected saved resume as a professional PocketResume PDF. No job page, no AI call, and no API key required: it renders straight from the resume's extracted JSON (`resumes[].jsonContent`). If the resume JSON hasn't been extracted yet, it prompts the user to run **Extract JSON** in Settings. The button stays enabled even before setup.
- **"Bullet quality" card in Check ATS and Refine.** Both flows now return a second, advisory `bulletIssues` list beside the ATS issues, flagging exactly two things: bullets that do not open with a strong action verb, and bullets that state no result or scale. It renders as its own card under the ATS score and never moves the score itself — that stays parser-readiness only, so a resume with beautiful bullets and a messy date format still scores where it should. Each row keeps the existing "Fix" reveal and "You'll need to:" lines.

### Changed

- **Bullets now lead with an action verb and a result, in every style.** Generated bullets were reading as short stories — the prompts *mandated* it: each BULLET FORMAT opened with "the problem the company had before I joined", and the `Action Verb + Context + Result` instruction was being overwritten before the model ever saw it. Now a shared rule applies to all four styles: every bullet starts with a strong action verb (past tense, or present for your current role), uses the shape *verb + what you did + tool/method + result*, puts the strongest number in the first half of the line, bans filler openers ("Responsible for", "Helped with", "Worked on", "Assisted in"), and varies the verbs (at least 10 distinct across the resume). Academic CV lines keep their descriptive style but still lead with a verb.
- **Bullet order changed to strongest-result-first.** The Professional style writes 2-3 accomplishment bullets per entry instead of a fixed problem/solution pair — the problem is now allowed only as a short clause *inside* a verb-led bullet, never as the bullet's subject. FAANG and Double Sided keep their exact 3-bullet format but reorder it to strongest quantified result → second accomplishment with a different verb and named tool → scale/scope, with estimated metrics still permitted where the master resume has none.
- **Refine now rewrites bullets, not just structure.** The refine pass is told to convert passive bullets into verb-led ones and to land a result where the source supports it, while still being forbidden from inventing a metric to satisfy the rule — anything genuinely unknown is reported as a warning and as a "You'll need to" item instead.
- **Settings row resized** — Settings now shares a two-up row with Quick Download (same pattern as Tracker / Fill Form) instead of spanning the full width.
- **Popup tidy-up: one grid, one scale.** Added spacing (`--space-1…5`), radius (`--radius-card` / `--radius-ctl`) and shared row-height (`--row-h`) tokens, then rebuilt the vertical rhythm on them — the style dropdown and the Cover Letter row, the CTA and the four bottom buttons now share a 45px row height with consistent 12/16px gaps, and the 38px dead gap under the header is gone. Card, dropdown and pill radii were unified on the tokens instead of ad-hoc 9/10/16px values.
- **Header rebuilt as a three-column grid.** The account pill, brand and tour button sit on a shared baseline, and the brand stays dead-centre whether or not the pill is present (its width changes with the plan label). This fixes a real collision: the red `?` error button was absolutely positioned at the same `top/left` as the account pill, so every generation error drew the `?` on top of the Sign in / Pro pill. It now lives on the right edge beside the play button.
- **Generate button icon alignment fixed.** The idle sparkle was a *filled* glyph while success/failure were stroke icons, so the icon's weight jumped on every state change; all three are now the same 18px stroke set. The label also gained `line-height: 1` so its line box centres exactly against the icon instead of drifting a pixel.
- **Violet horizon glow.** The idle popup is no longer flat black. A bright violet line runs edge to edge across the vertical centre, with a bloom that fills the background around it. It reuses the existing status tokens, so the bloom expands from the centre outwards and everything turns blue while generating, green on success and red on failure — no new JS. Split into two layers because the dead centre falls behind a full-width glass card whose `backdrop-filter` blurs a hairline away: the bloom sits behind the content to paint the background, and the line sits above it so it stays visible edge to edge.

---

## [8.9] — 2026-10-16

### Fixed

- **Signed-out users no longer show a stale Pro state.** The `proAccessCache` written while signed in was only cleared on an explicit sign-out, so a session that expired server-side left a stale "Pro" badge and an open Form Filler gate behind. The Pro-access cache is now age-bounded (60 min) and is cleared as soon as the Clerk client gives a definitive signed-out answer (a `resolved` flag distinguishes a real sign-out from a still-initializing service worker).

### Changed

- **Sessions stay active longer.** The Clerk instance's maximum session lifetime was raised from 7 days to 10 years (dev; prod is gated on a paid Clerk plan), so users stay signed in until they sign out.
- Added a Clerk `addListener` hook that removes the access cache the moment the session ends, and applied the same staleness guard to the Job Tracker's first-paint plan cache.

---

## [8.8] — 2026-09-28

### Added

- **Automatic two-way resume cloud sync.** Signed-in users no longer push or restore manually: resumes merge automatically on Settings load, after sign-in, and on every local edit. Same-`id` resumes resolve by last-write-wins on `updatedAt`; cloud-only resumes are restored locally and local-only resumes are pushed up. Local-only metadata (`refineAnswers`, `lastRefineBackup`) is preserved when the cloud version wins.

### Changed

- Removed the manual **Push Local to Cloud** / **Restore from Cloud** buttons and the restore preview panel; the signed-in account card now notes that resumes sync automatically.
- Resume deletion now propagates to the cloud via delete tombstones, so auto-restore never resurrects a deleted resume. Orphan deletion on push was removed in favor of explicit tombstones.
- Resumes gained a persisted `updatedAt` timestamp; legacy resumes fall back to `lastRefineAppliedAt`.

### Fixed

- The "Auto-capture jobs" info tooltip on Settings was painted beneath the Form Filler Setup card (the details panel's stacking context covered it); the toggle row now stacks above it.

## [8.7] — 2026-09-27

### Fixed

- Form Filler showed the upgrade card ("Every Pro feature free until Oct 31 / Create free account") to signed-in Pro and launch-trial users. The Pro check runs in the background service worker, whose Clerk client could report signed-out even though the page contexts (Job Tracker, Settings) saw the session. Access now falls back to the last signed-in resolution cached in `proAccessCache`, and the worker rebuilds its Clerk client once when it initialised before sign-in.

## [8.6] — 2026-09-27

### Added

- **Free and Pro plans.** Free (`free_user`) includes resume cloud sync on every device. Pro (`pocketresume_pro`) adds the full Job Tracker and Form Filler.
- **Launch promo trial (Sep 27 – Oct 31).** Any free-plan subscriber gets the Job Tracker, Form Filler, and cloud sync free during the window. Signed-out users are prompted to create a free account.
- Prominent, always-visible **account card** at the top of Settings (offer badge + bulleted features + Create free account / See Pro plans / Sign in), and an **account button** in the popup header.
- Bulleted feature lists in every upgrade card (popup, Settings, Job Tracker lock banner).
- Dedicated Clerk **sign-up** entry point for "Create free account".

### Changed

- Replaced the buried avatar dropdown with clear subscribe buttons.
- Job Tracker gating now uses Pro access + the promo window instead of a 30-day per-user trial.
- "Push Local to Cloud" / "Restore from Cloud" only appear when signed in.
- Added secondary button color roles: blue = parallel action, green = confirm/apply, red = destructive (orange stays primary).

## [8.5] — 2026-09-26

### Removed

- Anonymous usage analytics (`analytics.js`, `track-client.js`).

## [8.4] — 2026-09-19

### Added

- Follow-the-cursor **feature tour video** built on real app screenshots: frame capture pipeline (`scripts/capture-tour.mjs`), timeline player (`feature-video.js` / `.css`), 13 cropped frames in `assets/tour/`.
- "Setup complete" offer + always-available ▶ button in the popup header.

### Changed

- Store assets: added ATS checker + refine screenshot.

## [8.3] — 2026-09-13

### Added

- Generation **auto-retry** with page cache.

### Fixed

- API key wipe bug.
- Refreshed provider default models; added pocket-resume.xyz backlinks; fixed OpenRouter referer.

## [8.2] — 2026-09-12

### Added

- **Check ATS** — on-demand ATS-readiness scan with animated score gauge, critical issues, why an ATS trips on them, and AI-suggested fixes.
- **Smarter Refine** — up to 5 grounded questions first; answers become highest-authority facts and persist per resume; before/after ATS scores in the review.
- Structured bullet formats per resume style (professional 2-bullet problem/solution, FAANG 3-bullet problem/solution/metric).

## [8.0] — 2026-09-10

### Added

- **Form Filler setup** — application-questions questionnaire, auto-fill from resume, saved-answers-first resolution (`form-profile.js`), profile spotlight tour.
- Job Tracker:
  - Newton's Cradle plan loader.
  - Cached plan badge.

### Changed

- Landing page redesign.

### Fixed

- Clerk error hardening.

## [7.9] — store build

### Added

- **Form Filler** — one-click detection + fill of job-application form fields with AI-generated answers (`form-filler.js`). Never submits and never overwrites existing answers.

## [7.8] — store build

### Added

- Job Tracker plan loader.
- Anonymous usage analytics (later removed in 8.5).

## [7.6] — 2026-08-28

### Added

- **Guided onboarding** for new users: setup checklist card in the popup + spotlight tour of the Settings page.
- Logo and tagline link to pocket-resume.xyz.

### Changed

- Dropped the Job Tracker success toast (green glow is enough).

## [7.5] — 2026-08-24

### Changed

- Apple **Liquid Glass** redesign across the popup, options page, and Job Tracker.
- Responsive timeline chart.

## [7.4] — 2026-08-20

### Added

- **Model overrides** per provider + **custom / local OpenAI-compatible endpoints** (Ollama, LM Studio, NVIDIA NIM, Groq, ...).
- v7.4 What's New announcement.

### Changed

- Provider reliability pass and settings UX polish.

## [7.3] — 2026-08-12

### Added

- **Job Tracker workspace**: Kanban board, Sankey funnel, funnel metrics (response / interview / offer rates), submissions-over-time timeline with filters and drill-in.
- Job Tracker spotlight onboarding tour.

## [7.2] — 2026-08-12

### Added

- Rating and share prompts.

## [7.0] — 2026-08-05

### Added

- **Error details modal**: persistent red error state, human-readable messages, copyable raw details.
- Generating spinner.

### Docs

- Documented the error modal and generating state (tag `v7.1`).

## [6.2] — 2026-07-01

### Added

- Open-source release prep.

### Changed

- README rewrite; prompt restyle; 4-space indentation across JS.

### Fixed

- Provider switch overwriting the saved API key.
- Delete cloud orphans on push.
- Options textarea performance (removed `backdrop-filter`).

## [5.8] — 2026-06-18

### Added

- **Resume cloud sync** with Clerk auth + Convex backend.
- Apple Liquid Glass UI redesign (popup + options), two-column options layout with modal refine review.

### Fixed

- Pinned extension ID + clerk CAPTCHA bypass.
- Removed laggy animated gradient on the options page.

## [5.7] — 2026-05-18

### Added

- **Extract JSON** — structured resume profile from freeform text.

### Fixed

- Location, skills, and subtitle extraction.

## [5.4] — 2026-05-07

### Fixed

- Resume selector bug (empty `loadedResumes`).

## [5.3] — 2026-05-06

### Added

- More LLM providers.

### Changed

- README + privacy policy updates.

## [5.2] — 2026-04-29

### Added

- Fallback model.

### Changed

- Screenshot/utility cleanup; documentation.

## [5.0] — 2026-04-11

### Added

- **Refine Resume** button.

### Fixed

- Rendering errors; improved the Deedy (double-sided) layout.

## [4.5] — 2026-03-11

### Added

- Flexible resume formats (Deedy and additional layouts).

### Changed

- Improved resume generation.

## [3.1] — 2026-02-17

### Changed

- Versioning fix (no functional change).

## [3.0] — 2026-02-17

### Added

- Text wrapping for long content.

## [2.0] — 2026-02-11

### Added

- **Cover letter generation** (single-page, generated alongside the resume).
- Cover letter toggle in the popup.

### Changed

- Polished UI with a custom dropdown menu.
- Chrome Web Store compliance fixes; privacy policy updates.

## [1.1] — 2026-01-22

### Added

- Styling and layout pass; basic resume generation working (MVP).

## [1.0] — 2026-01-21

### Added

- Initial commit: Chrome extension scaffold and first resume-generation pipeline.
