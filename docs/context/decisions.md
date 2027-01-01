# Frontend decision log

Format: `D-NNN`, date, Decision / Why / Rejected / Where / Status. Add new entries at the end of their area. Mark old ones `superseded by D-xxx`; do not delete them.
Dates are when the decision was made (or first recorded). Backend counterparts live in the backend repo's `docs/context/`; cross-repo contracts also go in the parent repo's `docs/context/`.

## Design system and UX rules

### D-001: Maroon and gold are the frame; the site must feel lively and Aggie  (2026-11-06)
**Decision:** Maroon `#500000` and gold `#FFCF3F` carry the frame: solid maroon nav (`bg-maroon-nav`, white links, gold "+" in the wordmark), `PageBanner` on list and tool pages, selected chips/filters/pagination (`bg-maroon-band text-on-maroon`), deep-maroon footer with a gold top border and pixel "Gig 'em". Campus art (Academic Plaza painting) and the pixel Reveille carry the mood.
**Why:** The first "unslop" pass went to plain graphite chrome with tiny accents. Owner: "no soul... stressful dull", "so gloomy... it has to be nice to look at and be lively... without compromising functionality".
**Rejected:** Graphite/neutral chrome; per-department rainbow badge colors; corner glows; gradients; colored icon tiles; inverted `bg-text-heading text-canvas` selected chips.
**Where:** `src/app/globals.css`, `src/components/navigation.tsx`, `src/components/page-banner.tsx`, `src/components/footer.tsx`
**Status:** active

### D-002: Dark mode is neutral charcoal, never maroon-tinted  (2026-11-06)
**Decision:** Dark canvas `#111113`, card `#1b1b1f`, raised `#26262c`. Maroon on dark is lifted to `#7a1a2b` (bands/chips), nav `#5c0f1e`, footer `#2b0a12`. Accent in dark is gold.
**Why:** Owner rejected a maroon-black ramp ("dark mode still looks ass"). Page, cards, nav and banners were all near-identical red-browns, so layers melted together; red-tinted near-black looks dirty; `#500000` on near-black reads as dried blood. White on `#7a1a2b` is about 10:1, gold about 7:1.
**Rejected:** `#170e10` / `#211518` style maroon-black surfaces.
**Where:** `.dark { ... }` block in `src/app/globals.css`
**Status:** active

### D-003: Use the color tokens, not raw hex or one-off `dark:` classes  (2026-11-06)
**Decision:** Tokens in `globals.css` `@theme` and `.dark`: `bg-canvas`, `bg-card`, `bg-raised`, `text-text-heading|body|muted`, `border-border(-strong)`, `bg-maroon-band`, `text-on-maroon`, `text-accent` (maroon light, gold dark), `text-accent-gold` (gold always), `--color-positive|negative|caution`.
**Why:** Before the redesign the shadcn tokens were undefined, so pages hard-coded `#FFCF3F`/`#500000` in about 135 places. Tokens flip with the theme for free.
**Rejected:** Raw hex in components. Exceptions that exist on purpose: gold-on-light text uses `text-[#500000] dark:text-[#FFCF3F]` or `text-[#5c4400]` on `bg-[#FFCF3F]/25` (gold fails contrast on cream). The wordmark "+" must be `text-accent-gold` (`text-accent` is maroon in light and vanishes on the maroon nav).
**Where:** `src/app/globals.css`
**Status:** active

### D-004: Typography  (2026-11-06)
**Decision:** IBM Plex Sans for UI, IBM Plex Mono for figures and codes, Press Start 2P only as a pixel accent (footer "Gig 'em", dashboard Reveille speech bubble, 404 heading). All via `next/font/google` in `src/app/layout.tsx`. Weights cap at 600 (bold maps to 600). No uppercase tracked labels, no italics, no arbitrary `text-[9-12px]` sizes. Course codes and department chips use the mono keycap `.code-tag`.
**Why:** Hierarchy comes from size and color. The body used to be Mono everywhere.
**Rejected:** Press Start 2P for captions, headings or eyebrow labels (owner: out of place, "remove from all").
**Where:** `src/app/layout.tsx`, `src/app/globals.css` (`.code-tag`)
**Status:** active

### D-005: Copy rules for UI text  (2026-11-06)
**Decision:** Sentence case labels and titles ("Courses", "Core curriculum"). No hype words, no exclamation marks, no trailing periods on headings/labels. No emoji: use lucide line icons (`strokeWidth={1.5}`). No unverifiable claims ("Join thousands of Aggies", "students love how effortless", "real-time, multidimensional professor intelligence" were removed because there is no source). Say "College Scheduler" (not "Schedule Builder") when describing where the extension shows data. Describe the site as an "unofficial companion", never the official tool.
**Why:** Owner dislikes generic "AI-made" copy and redundant labels. Aggie touches ("Howdy", "Gig 'em") stay sparing.
**Where:** all pages; home copy in `src/components/home/`
**Status:** active

### D-006: Motion rules  (2026-11-06)
**Decision:** One easing curve `[0.22, 1, 0.36, 1]` (also `--ease-out` in CSS). `MotionConfig reducedMotion="user"` on the home page. No hover lifts (`whileHover y/scale`), springs, looping sparkles, bouncing scroll cues, rotating search placeholders or scroll-jacked heroes. `transition-all` is replaced with explicit property lists.
**Why:** Owner wanted calm; dense animated overlays were also called "hectic" in the planner.
**Where:** `src/components/home/home-page.tsx`, `src/app/globals.css`
**Status:** active

### D-007: No count-up number animations; nothing above the fold starts at opacity 0  (2026-11-07)
**Decision:** `CountUpNumber` / `CountUp` render the final value statically with `tabular-nums`. Hero motion is removed so server HTML is visible before hydration.
**Why:** A GPA briefly showing "0.70" on the way to 3.27 looks wrong on a site whose job is accurate numbers. `initial={{opacity:0}}` on the hero made the `<h1>` invisible on slow phones and hurt LCP.
**Rejected:** Animate-from-0 numbers. Component names and an unused `shouldReduceMotion?` prop are kept so call sites did not change.
**Where:** `src/app/course/[id]/course-page-client.tsx`, `src/app/professor/[id]/professor-page-client.tsx`, `src/app/departments/page.tsx`, `src/components/home/home-data-stats.tsx`
**Status:** active

### D-008: Color only where it carries meaning; cards are neutral  (2026-11-07)
**Decision:** Accent marks primary buttons, the wordmark "+", focus, the top GPA bar, grade A and stat figures. Grade bars and legends keep semantic colors. Compare "Best" highlight stays emerald. No full maroon header bands on course/professor/department cards (they read as "a wall of red"); cards are neutral with an accent rating. Maroon appears on selected chips/filters and the frame (D-001).
**Why:** Owner feedback on a maroon-everywhere pass and on rainbow badges. An 11-06 pass had maroon card header bands; the 11-07 pass removed them (newer wins).
**Where:** `src/app/courses/page.tsx`, `src/app/professors/page.tsx`, `src/app/departments/page.tsx`, `src/app/compare/page.tsx`
**Status:** active

### D-009: No decorative tags or labels on course cards  (2026-11-07)
**Decision:** Difficulty, level and section-attribute badges are removed from `/courses` cards. No `line-clamp-2 min-h-10` on titles (left an empty gap under one-line names). Sidebar tag filters still work.
**Why:** Owner: "remove all of those tags because they are useless".
**Where:** `src/app/courses/page.tsx`
**Status:** active

### D-010: `PageBanner` has no eyebrow prop  (2026-11-07)
**Decision:** The gold pixel-font "eyebrow" ("Course catalog", "Find your prof", "Howdy, Ags") was removed from every banner and the prop deleted so it cannot come back.
**Why:** Owner called it out of place, then "Remove from all".
**Rejected:** Re-adding an eyebrow or any pixel-font caption.
**Where:** `src/components/page-banner.tsx`
**Status:** active

### D-011: Theme follows the system; contrast floors  (2026-10-17)
**Decision:** `defaultTheme="system"` (owner asked "should light mode be default?"; the choice was follow the device). `theme-toggle.tsx` uses `resolvedTheme`, not `theme`. Dark `--color-border` is `rgba(255,255,255,0.09)` (was `#1d1d1d`, invisible on `#0f0f0f`). Faint text was raised (dark `text-white/65` minimum, light `text-text-body/75` minimum, placeholders `/65`).
**Why:** Contrast review of the live site. `theme` is `"system"` while following the device, so toggling did nothing visible.
**Rejected:** Forced dark; `text-white/30..55` and `text-text-body/45..60`.
**Where:** `src/app/layout.tsx` (`ThemeProvider`), `src/components/theme-toggle.tsx`
**Status:** active

### D-012: Honest data. Never show a made-up number  (2026-10-17)
**Decision:** The API returns `null` for missing ratings/GPAs; the UI shows a dash, "No data yet" or "Not offered" and hides unknown stats instead of printing 0 or 3.0. No hardcoded demo numbers on pages. Code-drawn previews (dashboard, home) are pictures, not data and must never show a figure that could be read as real.
**Why:** A live review found the backend filled missing ratings with 3.0 ("/courses shows 3.0 for unreviewed courses"), the professor page showed the overall rating on every per-course card, and homepage cards were hardcoded.
**Rejected:** `else 3.0` / `?? 3` fallbacks.
**Where:** `src/app/courses/page.tsx`, `src/app/professor/[id]/professor-page-client.tsx`, `src/components/dashboard/tool-previews.tsx`
**Status:** active. Rule for any API field that becomes nullable: ship the tolerant frontend first, then the backend.

### D-013: Dashboard lists every site feature, each with a code-drawn preview  (2026-11-06)
**Decision:** `/dashboard` shows every tool (featured row: seat alerts + extension; groups "Find courses" and "Plan your semester") with a mini preview from `components/dashboard/tool-previews.tsx`. New features get an entry. The standalone (PWA) dashboard variant is separate.
**Why:** Owner: "dull, hard to read, nothing pops... some website features are missing".
**Where:** `src/app/dashboard/page.tsx`, `src/components/dashboard/tool-previews.tsx`
**Status:** active

## Home page and extension promotion

### D-014: The extension CTA is a prominent gold button on desktop only  (2026-11-06)
**Decision:** `ExtensionButton` (`bg-accent-gold`, "Add to Chrome · Free") sits right under the hero search and in the `ExtensionFeature` section, wrapped `hidden pointer-fine:flex`; touch devices get "Available for Chrome and Firefox on a computer". Browser is detected client side by `useExtensionLink()` (Firefox UA `/Firefox|FxiOS/` -> AMO; everything else -> Chrome Web Store). It returns `null` until mounted and the button renders an invisible same-size placeholder.
**Why:** After a restyle made it a small text link, owner: "the add extension thing is very hidden and it shouldnt be". Extensions cannot install on phones. SSR-guessing flashes "Add to Chrome" for Firefox users.
**Rejected:** Text-link CTA; SSR default browser.
**Where:** `src/components/home/home-features.tsx`, `src/components/home/home-hero-scroll.tsx`, `src/components/home/home-shared.ts`
**Status:** active

### D-015: Home hero shows a static seat-alerts widget; section order is fixed  (2026-11-10)
**Decision:** The hero right side is a static "Example seat alerts" widget (sample data, "Set up seat alerts" -> `/alerts`, `home-cta {cta:"hero-alerts"}`), shown at all widths. Order: hero -> extension feature -> seat-alerts feature -> more tools -> index. The earlier rotating CSCE 120 professor card is gone.
**Why:** Analytics: 24 of 26 home visitors never searched; seat alerts were the draw during registration. Owner asked for it.
**Rejected:** Rotating professor card (also looked cramped on tablet). Moving mobile hero content to the bottom (search suggestions would open under the keyboard; the fade scrim is sized in px for that reason).
**Where:** `src/components/home/home-hero-scroll.tsx`, `src/components/home/home-page.tsx`
**Status:** active

### D-016: Do not use extension store screenshots on the site  (2026-11-07)
**Decision:** The site uses an HTML mock of the extension panel with real top-3 CSCE 120 professors, not `extension/images/*.png`.
**Why:** Those screenshots have marketing arrows baked in, show an old site version and a critical AI summary of a named professor.
**Where:** `src/components/home/home-features.tsx` (`ExtensionPreview`)
**Status:** active

## Schedule builder (planner)

### D-017: `/planner` is a supplemental schedule tool, not a degree planner  (2026-11-10)
**Decision:** Page title "Schedule Builder", three tabs: "1 · What you've taken", "2 · Find electives", "3 · Build schedule". Flow: import taken classes, find eligible electives (prereqs met, offered, easy with that professor), star favorites, generate conflict-free schedules from fixed classes plus elective picks. No requirements tracker, area cards, flowchart or "Can I take...?" in the main flow.
**Why:** Owner: "we dont need to re invent the degree planner, which students barely fill out already... it should be a supplemental tool that works quickly and easily", "i dont want to make this site convoluted and confusing".
**Rejected:** Degree audit, requirement buckets, flowchart (see D-021). The parent repo's `docs/degree-planner-plan.md` describes the abandoned design and is stale.
**Nav (2026-12-12):** the page stays live and listed, but desktop nav shows it only inside the Discover menu (last item), no longer as its own top-bar link at xl. Owner: most people won't use it and it isn't a focus, but it's built, so keep it reachable. Fit my schedule keeps its top-bar link. Mobile menu and dashboard still list it.
**Where:** `src/app/planner/page.tsx`, `src/components/planner/`, `src/lib/planner/`, `src/components/navigation.tsx`
**Status:** active

### D-018: Planner record is local-first and synced; Howdy imports are untrusted  (2026-11-07)
**Decision:** localStorage first (`aggiesbp:planner:record:v1:anon` or `...:user:<id>`), synced to the backend with `base_rev` and 409 merge. Per-course last-write-wins with tombstones (`deleted`, pruned after 180 days). On sign-in the anon copy merges into the account. The extension hands data over in the URL fragment `/planner#howdy=<base64url JSON>` so grades never reach a server; the page validates strictly (max 200 courses), always shows it for review, and requires sign-in to save.
**Why:** Works signed out; grades are sensitive; anyone can craft such a link.
**Where:** `src/hooks/use-academic-record.ts`, `src/lib/planner/record.ts`, `src/lib/planner/howdy.ts`, `src/components/planner/howdy-import-dialog.tsx`
**Status:** active

### D-019: The schedule generator runs in the browser and never makes an unknown professor look safe  (2026-11-10)
**Decision:** `lib/planner/schedule.ts` is a branch-and-bound over elective course sets and one section per schedule type. Score = average section easiness - 0.75 x days on campus - gapMinutes/120. Unknown instructor or no history = `courseEasiness - UNKNOWN_PENALTY(8)` and flagged ("Instructor not announced" / "No history for this course"). Honors sections excluded unless toggled; College Station only; exam and online/TBA meetings skipped.
**Why:** No backend deploy needed; an unknown professor must not rank as the safe pick.
**Where:** `src/lib/planner/schedule.ts`, `src/lib/planner/schedule-data.ts`
**Status:** active

### D-020: Easiness is shown per professor, not per course  (2026-11-09)
**Decision:** Fit My Schedule and Find electives show per-professor easiness (`getDiscoverCourseProfessors`), order cards by the best professor among FITTING sections, show a range ("63-70 by professor") on the card circle, and label "no grade data" / "few reviews" (`hasGradeData` from the API). If any section's professor is unknown the card shows "66?" + "some unknown"; if none is known, "?" + "no history". Never fall back to the course-wide score once professor rows loaded. One shared scale and explanation lives in `components/easiness.tsx`.
**Why:** Owner: a course-wide score lets you "see a prof under a course and think its easy when one prof is 90 and one is 30". CSCE 482 once ranked 88 from a section that did not fit.
**Where:** `src/app/discover/fit/page.tsx`, `src/components/easiness.tsx`, `src/lib/planner/find.ts`
**Status:** active. Open: ratings-only scores can outrank GPA-backed ones (see open-items).

### D-021: Requirements, watchlist, prereq-check and flowchart are parked, not dead  (2026-11-10)
**Decision:** `components/planner/requirements.tsx`, `watchlist.tsx`, `prereq-check.tsx`, `flowchart.tsx` (+ `lib/planner/flowchart.ts`) are imported by no page. The page passes an empty `noRequirements` set and forces `requirements: []` on pending Howdy imports. The extension's `rulesToRequirements` remains but its panel no longer offers "Send requirements". "Starred" (the watchlist data in `plan.ts`) is still used by Find electives.
**Why:** Owner said "hide"; the agent kept it hidden, not deleted (see D-017).
**Rejected:** Deleting them, or re-wiring them into the UI, without asking the owner.
**Where:** `src/components/planner/`, `src/lib/planner/plan.ts`
**Status:** active

### D-022: Special topics are split by topic everywhere in the planner and Fit  (2026-11-10)
**Decision:** Topic identity is the "SPTP:" prefix on a SECTION's own title, not the course number. `lib/planner/topics.ts` (`topicOf`, `topicKey`, `sameTopic`, `canonicalTopics`). Stars are keyed `"CSCE 489|COMPUTER VISION"`. Honors ("HNR-") and campus ("- GV") titles are not topics.
**Why:** Spring 2027 had about 330 special-topics sections under shared numbers; without the split a course card mixes unrelated classes.
**Contract:** needs the backend fit-sections response to include per-section `title`; without it topics silently do not split.
**Where:** `src/lib/planner/topics.ts`, `src/lib/planner/find.ts`, `src/lib/planner/schedule-data.ts`, `src/app/discover/fit/page.tsx`
**Status:** active

### D-023: The TL;DR callout is only on the professor page  (2026-11-10)
**Decision:** `SummaryTldr` takes `prominent` (default false = original inline paragraph); only `professor-page-client.tsx` passes it. The course page keeps the inline style.
**Why:** Owner explicitly asked for this split.
**Where:** `src/components/summary-insights.tsx`
**Status:** active

## Pages, search and SEO

### D-024: One `/compare` page  (2026-10-26)
**Decision:** Courses and professors compare on `/compare` (tabs via `?tab=`, max 4 via `MAX_ITEMS`, server-side search as you type). `/courses/compare` redirects permanently in `next.config.ts`. Course rating is computed client side (review-count-weighted mean of its professors' ratings, `summarizeCourse`) because the course detail API has no `rating`. Duplicate professor profiles are merged by name on the page (`byName`).
**Why:** The old pair of pages was split and the richer one was unreachable. The backend now also merges duplicates; do not remove the client merge without checking.
**Where:** `src/app/compare/page.tsx`, `next.config.ts`
**Status:** active

### D-025: Professors and courses lists page on the server  (2026-10-17)
**Decision:** `/professors` is a debounced server search, 24 per page, asking for one extra row to detect a next page. Department chips/filters show only official TAMU subject codes (`hooks/use-official-subjects.ts`, names strip the "CODE - " prefix). `/courses` default sort is "Most taken" (`enrollment`).
**Why:** Loading 5,000 rows then filtering showed "of 5000" (the cap, not the total). RMP department labels are free text ("WHISKEY", "BBQCLASS") and must never be shown raw.
**Where:** `src/app/professors/page.tsx`, `src/hooks/use-official-subjects.ts`, `src/app/courses/page.tsx`
**Status:** active

### D-026: Course, professor and reviews pages are server-rendered with ISR  (2026-11-17)
**Decision:** `src/app/{course,professor}/[id]/page.tsx` and `professor/[id]/reviews/page.tsx` are server components: `revalidate = 604800` (7 days since `33b0df3`; was 86400), `dynamicParams = true` (Next 16.2 `next dev` 404ed every id without it), `generateStaticParams() => []`. Data comes from `src/lib/server-api.ts` (plain fetch, `next.revalidate`, 10 s timeout, React `cache()`, header `X-Internal-Key` from server-only `INTERNAL_API_KEY`). API 400/404/410/422 -> real `notFound()`; 5xx/429/timeout -> `error.tsx` "temporarily unavailable" (never "Not Found"). Metadata lives in the pages; canonical for merged professors points at the surviving id.
**Why:** Search Console flagged 116 soft-404s (115 professor pages) because the client-rendered pages showed a loading card to Google.
**Rejected:** `"use client"` at the page level for these routes.
**Where:** `src/app/course/[id]/`, `src/app/professor/[id]/`, `src/lib/server-api.ts`, `src/lib/seo-metadata.ts`
**Status:** active for the SSR part. The caching part (`revalidate`, `dynamicParams`, `generateStaticParams`, `next.revalidate`) is superseded by D-044 (2026-11-20).

### D-027: `SITE_URL` is the only source of the public origin; the sitemap is a hand-written index  (2026-10-19)
**Decision:** `src/lib/site-url.ts` reads optional `NEXT_PUBLIC_SITE_URL`, else `https://aggieschedulebuilderplus.vercel.app`. Never derive it from `VERCEL_URL`. `/sitemap.xml` is a route (`src/app/sitemap.xml/route.ts`) listing `/static/sitemap.xml` plus every `courses/sitemap/{id}.xml` and `professors/sitemap/{id}.xml` chunk. Static pages moved to `app/static/sitemap.ts`. `COURSES_PER_SITEMAP = 50000`, `PROFESSORS_PER_SITEMAP = 25000` (2 URLs per professor). No `lastModified` entries.
**Why:** Search Console rejected 11,878 professor URLs because the sitemap used the per-deployment preview host. `lastModified = now` on every request teaches Google to ignore lastmod; the API has no real update date. Next has no built-in index for `generateSitemaps()`.
**Rejected:** `VERCEL_URL`, `lastModified: new Date()`, a root `app/sitemap.ts` (collides with the route).
**Where:** `src/lib/site-url.ts`, `src/lib/sitemap-utils.ts`, `src/app/sitemap.xml/route.ts`, `src/app/{courses,professors,static}/sitemap.ts`
**Status:** active. If a custom domain is adopted: set `NEXT_PUBLIC_SITE_URL`, update the fallback, Search Console, CORS, `SITE_REVALIDATE_URL` and extension links.

### D-028: robots blocks AI-training and SEO crawlers, keeps search and preview bots  (2026-11-16)
**Decision:** `src/app/robots.ts` `BLOCKED_BOTS` (meta-externalagent, SemrushBot, CCBot, GPTBot, ClaudeBot, Bytespider, Google-Extended, Applebot-Extended) get `disallow: /`. Everyone else may crawl except `/api/` and `/admin/`. `/_next/` is deliberately NOT blocked. Googlebot, Bingbot, Applebot, facebookexternalhit, OAI-SearchBot and PerplexityBot stay allowed. `app/robots.ts` replaced `public/robots.txt`.
**Why:** meta-externalagent alone was over half of CDN requests and sends no visitors. Google needs `/_next/` JS/CSS to render pages.
**Where:** `src/app/robots.ts`
**Update 2026-11-24:** meta-externalagent stopped after the block. In the next 12h window (22K CDN requests) Amazonbot made 5.4K (2% cached) and meta-webindexer 5K (17% cached), and the Hobby CDN quota ran out. Both, plus SERankingBacklinksBot (SEO tool), were added to `BLOCKED_BOTS`. Crawlers re-read robots.txt only every day or so, so a Vercel Firewall user-agent rule was suggested for immediate effect. See also D-049.
**Status:** partly superseded by D-055 (GPTBot, ClaudeBot, CCBot, Google-Extended and Applebot-Extended are allowed again).

### D-029: Titles match searches; account pages are noindex  (2026-11-16)
**Decision:** Course titles look like "MATH 152: Engineering Mathematics II – Grades, Professors & Reviews | Texas A&M" (max 80 chars, built in `seo-metadata.ts`, unit tested). Home title is about 60 chars (an 83-char version would be truncated) and the description calls the site an "Unofficial companion to Texas A&M's Aggie Schedule Builder". `/alerts` targets "class seat alerts". `app/profile/layout.tsx` and `app/auth/layout.tsx` set `robots: {index:false}` (not blocked in robots.txt, because Google must crawl them to see the noindex). `/dashboard` stays indexable. The root layout has no `title.template`; each page sets `title: {absolute}`. The reviews page is its own canonical.
**Why:** Search Console showed course queries at position 5-10 with about 0 CTR.
**Where:** `src/lib/seo-metadata.ts`, `src/app/layout.tsx`, `src/app/profile/layout.tsx`, `src/app/auth/layout.tsx`, `src/app/alerts/page.tsx`
**Status:** active

### D-030: PSYC links redirect to PBSI  (2026-11-16)
**Decision:** `next.config.ts` permanently redirects `/course/PSYC###` and `/course/psyc###` to `/course/PBSI###`.
**Why:** The registrar renamed the subject; old links, saved Compare selections and Google results still point at PSYC.
**Where:** `next.config.ts`
**Status:** active. Older PSYC-era grades and reviews are not merged into PBSI courses (backend).

### D-031: `/courses` search results come from the server and are never re-filtered by text  (2026-11-12)
**Decision:** With a search term the page uses the API result as is (`serverSearchMode`). No client `includes()` check.
**Why:** The old client check dropped server matches like "ACCT327" because codes are stored with a space ("ACCT 327"). That was the top search-miss cause (26% of searches missed).
**Where:** `src/app/courses/page.tsx`
**Status:** active

### D-032: UCC seats filter defaults to "Open seats only"  (2026-10-26)
**Decision:** `DEFAULT_SEAT_FILTER = "open"`, matching Fit. Two separate flags: `hasActiveFilters` (anything narrowing results, drives the "loosen filters" hint) and `filtersChanged` (differs from defaults, drives Reset, which resets seats to "open"). Changing term clears campus and section types, keeps seats.
**Why:** Owner request. Merging the flags breaks the empty-state hint or Reset.
**Where:** `src/app/discover/ucc/ucc-page-client.tsx` (was `page.tsx` before D-063)
**Status:** active

## Security and infra

### D-033: Framing is controlled by CSP `frame-ancestors`, not `X-Frame-Options`  (2026-11-12)
**Decision:** `next.config.ts` sends an enforced `Content-Security-Policy: frame-ancestors 'self' https://stats.nitheeshk.com` and no `X-Frame-Options`. A separate `Content-Security-Policy-Report-Only` carries `script-src` rules.
**Why:** Umami heatmaps draw the live page in an iframe; `X-Frame-Options: DENY` made them black. XFO cannot allowlist an origin, and `frame-ancestors` is ignored inside a Report-Only header.
**Rejected:** Restoring `DENY` (a common hardening reflex); widening `frame-ancestors`.
**Where:** `next.config.ts`
**Status:** active

### D-034: Admin UI keeps the key in `sessionStorage` and stays out of analytics  (2026-11-16)
**Decision:** `/admin/*` pages (overview, merges, instructors, summaries, jobs, cache, seat-alerts) keep the admin key in `sessionStorage["aggiesbp:admin-key"]` only (never localStorage, never rendered). `src/lib/admin-api.ts` uses plain `fetch`, not `trackedFetch`. `app/admin/layout.tsx` sets `noindex`. `/admin` is disallowed in robots and skipped by the Umami recorder. The wide layouts with side-by-side comparison are intentional (avoid misclicks); bulk confirm uses a two-step button.
**Why:** The recorder captures form fields; admin calls must not appear in analytics; the key must not outlive the tab.
**Where:** `src/lib/admin-api.ts`, `src/app/admin/`, `src/components/admin/`, `src/components/umami-recorder.tsx`
**Status:** partly superseded by D-052 (2026-11-24): there is no admin key in the browser any more; noindex, robots, analytics and recorder rules still apply

### D-035: Server-only secrets never get a `NEXT_PUBLIC_` prefix  (2026-11-17)
**Decision:** `INTERNAL_API_KEY` (sent as `X-Internal-Key` by `server-api.ts`) and `REVALIDATE_SECRET` (guards `POST /api/revalidate`: timing-safe compare, refuses everything when unset, accepts only `/course/[id]`, `/professor/[id]`, `/professor/[id]/reviews` paths) are server-only. `ADMIN_API_KEY` and Cronitor keys never go in Vercel.
**Why:** `NEXT_PUBLIC_` values are bundled to the browser.
**Where:** `src/lib/server-api.ts`, `src/app/api/revalidate/`
**Status:** active

### D-036: Sessions use the header token transfer, never cookies  (2026-10-30)
**Decision:** `Session.init({ tokenTransferMethod: "header" })` in `src/config/frontend.tsx`.
**Why:** The backend allows `*.vercel.app` origins in CORS and is only safe because auth is header-only. Switching to cookies would make every Vercel-hosted site a credentialed origin. The extension also depends on bearer tokens.
**Where:** `src/config/frontend.tsx`
**Status:** active

## Analytics

Event names and data shapes are in `AnalyticsEvents` in `src/lib/analytics.ts` (source of truth). The "why" doc is `docs/umami-analytics-plan.md` in the parent AggieSBP repo (`../docs/umami-analytics-plan.md` from a parent checkout); traffic reviews use the parent's `.claude/skills/umami-traffic-review/SKILL.md`.

### D-037: Umami replaced Google Analytics and Partytown  (2026-11-10)
**Decision:** Self-hosted Umami at `stats.nitheeshk.com`, tracker `n.js`, `data-domains` = production host so localhost and preview deploys send nothing. The heatmap recorder is injected by `UmamiRecorder`, not a plain script tag.
**Why:** The recorder ignores `data-domains` and the `umami.disabled` opt-out, so a raw tag would record localhost, previews and the owner. Opt-out per browser: `localStorage.setItem('umami.disabled', 1)`; `AnalyticsOptOut` (on `/terms` and `/privacy`) does the same.
**Where:** `src/app/layout.tsx`, `src/components/umami-recorder.tsx`, `src/components/analytics-opt-out.tsx`
**Status:** active. `@qwik.dev/partytown` is still in `package.json` but unused (see open-items).

### D-038: Track with `track()` in `onClick`; never `data-umami-event` on links  (2026-11-10)
**Decision:** All events go through `track()` in `src/lib/analytics.ts`, composed with existing handlers; requests send with `keepalive`. Events sent before `window.umami` exists wait in a `pending` queue (250 ms x 40 attempts, then dropped).
**Why:** With this tracker `data-umami-event` makes it `preventDefault` the click and do a full page load, breaking Next client navigation. Google sign-in finishes on a fresh `/auth/callback/google` load where the deferred `n.js` usually has not loaded yet; without the queue `signin-complete` is silently lost.
**Where:** `src/lib/analytics.ts`
**Status:** active

### D-039: Every event answers a UX question; no personal data  (2026-11-10)
**Decision:** Low-cardinality values only; no emails, IDs, names or free text, except the zero-result search `q`. Events carry course + counts only. `track()` swallows errors so a blocked script cannot break a page. Compare tracking lives in the context add/remove functions, search tracking in `useSearchTracking`, not on individual buttons. Planner events go only on mounted components (not the parked ones, D-021).
**Why:** Privacy promises in `/privacy` and `/terms`. Bounce rate is misleading on tool pages (one pageview, a full schedule build counts as a bounce), so engagement is measured per page.
**Where:** `src/lib/analytics.ts`, `src/lib/analytics-hooks.ts`, `src/contexts/`
**Status:** active

### D-040: Personal data in URLs is scrubbed before any tracker runs  (2026-11-10)
**Decision:** Inline `<head>` scripts in `src/app/layout.tsx` (a) move `#howdy=` to `sessionStorage["aggiesbp:planner:howdy-hash"]` and `history.replaceState` it away, (b) define `window.umamiBeforeSend`, which strips the query/hash from `/auth/callback` URLs and referrers (the tracker also has `data-before-send` and `data-exclude-hash`). Since 2026-11-26 the hook also returns nothing (cancels the send) for any `/admin` event and for plain pageviews on `/auth/callback`; named events and identify calls there still send. The hook source is `UMAMI_BEFORE_SEND_SCRIPT` in `src/lib/umami-before-send.ts` (tested in `umami-before-send.test.ts`). The recorder skips `/admin` and `/auth`. `rr-mask` marks the planner course list.
**Why:** A real leak: Umami recorded `/planner#howdy=<courses and grades>` (2 rows) and OAuth one-time codes in callback URLs (14 rows). The scrub must run before `n.js` and the recorder.
**Rejected:** Clearing the hash in a React effect or after the tracker loads.
**Where:** `src/app/layout.tsx`, `src/lib/umami-before-send.ts`, `src/components/umami-recorder.tsx`, `src/components/planner/record-list.tsx`
**Status:** active

### D-041: Expected errors are not reported as `api-error`  (2026-11-17)
**Decision:** All `fetch` calls in `src/lib/api.ts` go through `trackedFetch`, which reports `api-error {endpoint, status}` (status 0 = network; `AbortError` skipped). `isReportableApiError` drops expected 404s (sections endpoints "not offered this term", `/course/:id`); a missing course sends `course-missing {code}` instead. `search-miss` carries `kind` from `classifyQuery` (crn / code / name / text).
**Why:** About 89% of old api-errors were expected 404s, which hid real failures. Data before 2026-11-17 is not comparable.
**Where:** `src/lib/analytics.ts`, `src/lib/api.ts`, `src/app/course/[id]/course-missing-tracker.tsx`
**Status:** active

### D-042: The first-party Umami proxy exists but is off  (2026-11-16)
**Decision:** `NEXT_PUBLIC_UMAMI_PROXY=1` (build time) loads scripts from `/a` and forwards only five paths (`/n.js`, `/recorder.js`, `/api/n`, `/api/record`, `/api/websites/:id/recorder`) via `next.config.ts` rewrites. Keep `UMAMI_ORIGIN` / `UMAMI_PROXY_PATH` in `analytics.ts` in step with the config.
**Why:** Ad blockers hide visits. Before enabling, confirm Umami still sees real client IPs through the proxy, or visitors merge and geo is wrong.
**Where:** `next.config.ts`, `src/lib/analytics.ts`
**Status:** active (flag off)

## Mobile and PWA

### D-043: Home-screen app support  (2026-11-10)
**Decision:** `viewportFit: "cover"`, per-scheme `themeColor` (`#500000` / `#5c0f1e`), `appleWebApp` (`black-translucent`), safe-area insets on body, nav, footer and comparison widgets. Manifest `start_url` is `/alerts?source=pwa`; the home page also redirects standalone launches to `/dashboard`. Events `app-installed`, `app-first-launch` (once per device, the only signal that covers iOS), `install-guide-open`.
**Why:** Seat alerts are the main reason people install. Notch spacing was only reviewed in code, not on a device.
**Where:** `src/app/layout.tsx`, `public/manifest.json`, `src/app/globals.css`, `src/components/home/home-page.tsx`
**Status:** active. If launch behavior changes, `appleWebApp` is the first suspect.

## Caching

### D-044: Course and professor pages render per request; Vercel's CDN caches the HTML, not ISR  (2026-11-20)
**Decision:** `course/[id]/page.tsx`, `professor/[id]/page.tsx` and `professor/[id]/reviews/page.tsx` use `export const dynamic = "force-dynamic"`. `server-api.ts` fetches with `cache: "no-store"`. `next.config.ts` sends `Vercel-CDN-Cache-Control: max-age=86400, stale-while-revalidate=604800` for `/course/*` and `/professor/*`. Sitemap `unstable_cache` windows went from 3600 s to 86400 s.
**Why:** every page a crawler touched was an ISR write (and so was every data-cache entry), and the Vercel free-tier ISR write quota ran out. The CDN header is read only by Vercel's edge and isn't overwritten by Next's own `Cache-Control` on dynamic routes, so pages are still cached at the edge for a day (7 days since D-048).
**Rejected:** keeping ISR with a longer `revalidate` (each first visit is still a write); `generateStaticParams` for all ids (thousands of writes per build).
**Where:** the three pages above, `src/lib/server-api.ts`, `src/lib/sitemap-utils.ts`, `next.config.ts`
**Status:** active. Supersedes the caching part of D-026; SSR, `notFound()` and error handling are unchanged. Every edge cache miss now hits the API (SSR requests carry `X-Internal-Key`, so they aren't rate-limited). Don't add `revalidate` or `next: { revalidate }` back to these routes without checking the ISR quota. `/api/revalidate` (`revalidatePath`) no longer has ISR pages to refresh here; see open-items.

### D-045: Titles and descriptions lead with the number and the action  (2026-11-21)
**Decision:** Course titles carry the real average GPA when there is one ("MSEN 325: Properties of Functional Materials – Avg GPA 2.92 | Texas A&M"); `courseTitle` tries the richest tail first and truncates the course name only as a last resort. Course descriptions open with the GPA and then say what to do ("Compare grades across 1 professor and read 6 student reviews."). Professor titles carry rating and review count ("Doug Klein – Texas A&M Professor: 1.8/5, 31 Reviews & Grades"), falling back to the keyword form when there are no reviews. Home title is "Aggie Schedule Builder Plus: TAMU Professor Grades & Ratings" (60 chars) and the home page now sets a canonical, OpenGraph and a `WebSite` JSON-LD with the alternate names "AggieSB+" and "AggieSB Plus". `/dashboard` got its own layout with a title (it is a client page and showed a stale, image-derived title in Google). Hub pages (courses, professors, departments, core curriculum, compare, about) dropped the generic "- Aggie Schedule Builder Plus" suffix for keyword titles.
**Why:** Search Console (2026-11-16): 35.8K impressions at 1.6% CTR; course codes ranked about position 7 with near-zero clicks, and "official Schedule Builder" queries had 17,950 impressions at 0.1%. Titles had the keywords but nothing that gave a reason to click. Numbers are only shown when the API has them (D-012).
**Rejected:** putting "RateMyProfessors" in titles (trademark, and the page is not that site); `SearchAction` JSON-LD (the site search is not a URL query Google can call); an OG image (does nothing for Google ranking). **Update 2026-12-12:** the owner asked for an OG image after all; see D-061.
**Where:** `src/lib/seo-metadata.ts` (+ test), `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/dashboard/layout.tsx`, the `layout.tsx` of courses, professors, departments, discover/ucc, discover/dept, compare, about
**Status:** active, measured 2026-12-12 (see below). Compare Search Console CTR for course and professor pages about 2 to 4 weeks after deploy. The CDN keeps old HTML up to a day (D-044), and Google re-snippets over days to weeks.
**Update 2026-12-12 (measured):** Search Console, course pages on the old Vercel property: CTR 2.2% at position 7.3 (2026-10-24 to 11-20) vs 3.5% at position 8.1 (11-21 to 12-11). The registration-peak week before the change (11-16 to 11-20, about 2,300 impressions a day) stayed at 1.4-3.0% a day; since 11-30 every day has been 3.1-4.4%. Keep the GPA in course titles. Bing Webmaster Tools flagged "Title too long" on 82-character titles, so `MAX_TITLE` is now 70 and a long course title drops " | Texas A&M" before the GPA or the name is cut (without a GPA, " | Texas A&M Course" shortens to " | Texas A&M"). Whether the suffix itself helps was never tested.

### D-046: Empty reviews pages are noindex and out of the sitemap  (2026-11-21)
**Decision:** `/professor/[id]/reviews` sets `robots: {index:false, follow:true}` when the professor has no reviews, and `professors/sitemap.ts` lists a reviews URL only for professors with `total_reviews > 0` (`getAllProfessorIds` now returns `totalReviews`). The profile URL stays in the sitemap for every professor.
**Why:** 956 of 6,250 professors have no reviews, so 956 sitemap URLs were thin pages with nothing the profile does not show. Google's guidance is to list only canonical, indexable URLs and avoid thin ones; Search Console already had about 8,300 "discovered - not indexed".
**Rejected:** dropping the page entirely (the reviews tab is still useful to visitors); faking a `lastmod` (D-027).
**Where:** `src/app/professor/[id]/reviews/page.tsx`, `src/app/professors/sitemap.ts`, `src/lib/api.ts`
**Status:** active. Verified locally: professor sitemap went from 12,500 to 11,544 URLs, and an empty reviews page renders `noindex, follow`. Not yet verified on the live site or in Search Console. Gap, closed by D-047: the hub pages (`/courses`, `/professors`, `/departments`, `/discover/*`) are client-rendered and put no `<a href>` links to course or professor pages in the server HTML, so the sitemap is the main way Google finds those URLs.

### D-047: Server-rendered department pages give Google crawlable links to courses and professors  (2026-11-21)
**Decision:** `/departments/[code]` (server component, `force-dynamic`, CDN-cached like D-044) lists every course in the subject as a plain `<a href="/course/…">` with its average GPA (a dash when there is none) and the 24 most reviewed professors as `<a href="/professor/…">`. `/browse` lists every department that has a page. A department gets a page only when `courses > 0` (courses with grade data, 160 of 268); others 404. The footer links to `/browse` on every page, and the static sitemap lists `/browse` plus the 160 department URLs. Lowercase codes load and canonicalize to uppercase. A failed professors call shows the courses alone; a failed courses or departments call goes to `error.tsx`.
**Why:** `/courses`, `/professors`, `/departments` and `/discover/*` are client components that fetch their lists in the browser, so the server HTML had zero links to course or professor pages (D-046 gap). The sitemap was the only way Google found about 23K URLs, and Search Console had about 8,300 "discovered - not indexed". Google's guidance is to link new pages from important pages with crawlable `<a href>`.
**Rejected:** server-rendering the existing hub pages (`departments/page.tsx` and friends are large client pages other work is editing); a hidden link block (cloaking); query-string URLs like `/courses?department=MATH` (parameter URLs, and a client page).
**Where:** `src/app/departments/[code]/`, `src/app/browse/page.tsx`, `src/lib/department-pages.ts` (+ test), `departmentTitle/Description` in `src/lib/seo-metadata.ts`, `src/lib/server-api.ts`, `src/components/footer.tsx`, `src/app/static/sitemap.ts`, `next.config.ts` (CDN rule now also covers `/departments/*` and `/browse`)
**Status:** active, unmeasured. Not done: a link from each course page back up to its department page (`course-page-client.tsx` had other uncommitted edits), and linking `/browse` from the nav. Check in Search Console after deploy: submit the sitemap once (it changed), inspect `/browse` and a department page, then watch "discovered - not indexed" over a few weeks.

### D-048: Edge cache for SSR pages is 7 days; terms and departments are kept in instance memory  (2026-11-22)
**Decision:** `next.config.ts` sends `Vercel-CDN-Cache-Control: max-age=604800, stale-while-revalidate=2592000` (was 1 day / 7 days) for `/course/*`, `/professor/*`, `/departments/*` and `/browse`. `server-api.ts` keeps `/terms` and `/departments` in module memory for 6 hours per warm instance (`src/lib/memo-ttl.ts`, + test); `getOfficialSubjectCodesServer` and `getDepartmentsServer` share one fetch. Failures are not kept.
**Why:** after D-044 the cost moved from ISR writes to Fluid Active CPU: about 3h of the 4h free tier by 2026-11-22. Crawlers (Google, Bing) walk roughly 23K course and professor URLs, almost all edge misses, and a 1-day `max-age` let the whole crawled set expire daily. Grades change once a semester. Each render also refetched terms and the department list twice.
**Rejected:** going back to client rendering (brings back the D-026 soft-404s and loses per-page titles, D-045); `unstable_cache` for the shared lists (data-cache entries are ISR writes, D-044); 30-day `max-age` (`/api/revalidate` doesn't purge this cache, so a bad page would stay up to a month).
**Where:** `next.config.ts`, `src/lib/server-api.ts`, `src/lib/memo-ttl.ts`
**Status:** active, unmeasured. After a data fix, pages can be stale up to 7 days unless the CDN cache is purged in the Vercel dashboard. Check the Vercel Usage graph for Active CPU a week after deploy. If it still trends past the free tier, the next step is self-hosting behind Cloudflare or Vercel Pro (see open-items).

### D-049: Links do not prefetch on viewport; the 404 image is a small file  (2026-11-24)
**Decision:** every `<Link>` imports `@/components/app-link`, a wrapper around `next/link` with `prefetch={false}` by default. A link can opt back in by passing `prefetch` explicitly. `public/sad-rev.png` (served `unoptimized` on every 404) was resized from 2863px, 3.7 MB, to 768px, 31 KB.
**Why:** the Vercel Hobby CDN quota ran out on 2026-11-23 and the account was due to be paused. In a browser, one view of `/departments/CSCE` made 95 requests to Vercel, 67 of them RSC prefetches for links the visitor never clicked. The home page made 14 and `/professors` 12. Every prefetch is a billed edge request, and D-047 added about 160 pages that are long lists of links.
**Rejected:** adding `prefetch={false}` to each of the 96 tags by hand (new links would forget it); hover-only prefetch (each hover is still a billed request).
**Where:** `src/components/app-link.tsx`, every file that imported `next/link`, `public/sad-rev.png`
**Status:** active, unmeasured. Clicking a link now fetches the page on click, which can feel slightly slower. Check Edge Requests on the Vercel Usage page a few days after deploy.

### D-050: Self-hosted on the backend VM behind Cloudflare; standalone build, Cloudflare caches the HTML  (2026-11-24)
**Decision:** the site moves from Vercel to `aggiesbp.com`, served by `next start` (standalone `server.js`) on the backend VM through a Cloudflare Tunnel. `next.config.ts` sets `output: "standalone"` and sends `Cloudflare-CDN-Cache-Control` with the same 7-day value as `Vercel-CDN-Cache-Control` (kept until Vercel is turned off). A Cloudflare Cache Rule makes `/course/*`, `/professor/*`, `/departments/*` and `/browse` eligible for cache and bypasses any request that has an `rsc` header. Deploys build in a checkout and copy the standalone output into a release folder, then switch a symlink and restart, so the live site never serves a half-built `.next`.
**Why:** Vercel Hobby ran out of CDN requests and nearly out of Fluid Active CPU (D-048, D-049). Cloudflare's free plan has no request or bandwidth cap, and the VM had about 8 GB free. The `rsc` bypass is needed because Cloudflare ignores `Vary`: an RSC request without the `_rsc` parameter would otherwise be cached under the page URL and served to visitors as raw RSC text (see `node_modules/next/dist/docs/01-app/02-guides/cdn-caching.md`).
**Rejected:** GitHub Actions builds (arm64 runner plus deploy secrets, not needed while the VM has room); a Cache Rule "Edge TTL" override instead of the header (keeps the TTL out of the repo); `experimental.validateRSCRequestHeaders` (experimental; the header bypass is enough).
**Where:** `next.config.ts`; VM: `~/bin/deploy-aggiesbp-web.sh`, `aggiesbp-web.service`, `/etc/aggiesbp-web.env`; parent `docs/self-host-plan.md`
**Status:** active since 2026-11-24. `vercel.json` redirects every path on the old Vercel project to `https://aggiesbp.com` (308, query kept) before Next runs, so it costs no function time; the VM ignores the file. Vercel's Domains page can only redirect to a domain in the same project, which is why it is a file. The Search Console verification file (`public/googlea75cc1ec8def39f3.html`) is excluded from the redirect: Search Console does not follow a verification file to another domain, and the old property must stay verified for Change of Address. Keep the Vercel project and its redirect for at least a year (Google: 180 days minimum for Change of Address, a year for a site move). `public/sw.js` `PRODUCTION_HOSTNAME` is `aggiesbp.com`; service workers already installed on the old origin keep the old value and keep working.

### D-051: Server rendering calls the API over localhost; revalidation purges Cloudflare  (2026-11-24)
**Decision:** `src/lib/api-base.ts` gives server code `API_INTERNAL_URL` (on the VM `http://127.0.0.1:8000`, in `/etc/aggiesbp-web.env`) and browser code `NEXT_PUBLIC_API_BASE_URL`; `server-api.ts` and `api.ts` use it. `/api/revalidate` now also purges Cloudflare (`src/lib/cdn-purge.ts`, + test): by prefix for the paths the backend sends (`/professor/<id>` with its reviews page and percent-encoded form; `/course/<code>` with its lowercase form and its `/departments/<SUBJECT>` page), or the whole zone for `{"all": true}`. It answers 200 even when the purge fails (logged), because the backend reads any other status as "site unreachable". The backend's `SITE_REVALIDATE_URL` is `http://127.0.0.1:3000/api/revalidate`.
**Why:** the site and the API run on the same VM (D-050). Going out through Cloudflare and back added a round trip to every uncached render, and a future Cloudflare bot rule could block the backend's own revalidate calls. Every admin action that changes data (merges, instructor links, the admin cache page) already calls `/api/revalidate`, but pages render per request (D-044), so revalidatePath did nothing and Cloudflare kept the old page for up to 7 days.
**Rejected:** purge by exact URL (Cloudflare caches each query string separately, and extension links carry `utm_*`; prefix purge works on our plan, checked 2026-11-24); a Cloudflare token in the backend (the site already has it, and the backend already calls the site); purging `/browse` and department pages on professor changes (rare, and they refresh within 7 days).
**Where:** `src/lib/api-base.ts`, `src/lib/api.ts`, `src/lib/server-api.ts`, `src/lib/cdn-purge.ts`, `src/app/api/revalidate/route.ts`, `src/app/admin/cache/page.tsx`; VM `/etc/aggiesbp-web.env`, backend `.env` `SITE_REVALIDATE_URL`.
**Status:** active. Never pass `API_BASE_URL` to the browser (props, links, JSON): on the server it is a localhost address.

### D-052: Admin signs in through Cloudflare Access; the site's server holds the admin key  (2026-11-24)
**Decision:** Cloudflare Access (Zero Trust, self-hosted application) protects `aggiesbp.com/admin*` and `aggiesbp.com/api/admin*`. The admin pages call `/api/admin/<path>` on the site (`src/app/api/admin/[...path]/route.ts`), which verifies the Access token (`src/lib/cf-access.ts`: RS256 signature from the team's certs, issuer, the application's AUD tag, expiry; optional `ADMIN_EMAILS` allow-list) in `src/lib/admin-gate.ts`, then forwards to the API's `/admin/<path>` over localhost (`API_INTERNAL_URL`) with `X-Admin-Key` from the server-only `ADMIN_API_KEY`. nginx returns 404 for `/admin/` and `/cache/clear` on the public API. `/api/admin/site-status` adds the live release and the VM's systemd service states to the overview's Server panel. Sign out is Access's `/cdn-cgi/access/logout`.
**Why:** before, the admin key was typed into the browser, kept in `sessionStorage` and sent to the public API, so `/admin` on the internet was guarded by one shared key, and giving a teammate access meant handing it out. With the site and the API on one VM (D-050), the key can stay on the server, admins sign in with their own Google account, and access is added or removed per email in Cloudflare.
**Rejected:** keeping the key in the browser and only adding Access (the public API would still take the key from anyone); checking Access only in Cloudflare without verifying the token on the server (a request that reached the site another way would be trusted); SuperTokens roles (more backend work, and the admin pages would then depend on the public sign-in flow).
**Where:** `src/lib/cf-access.ts` (+ test), `src/lib/admin-gate.ts`, `src/app/api/admin/[...path]/route.ts`, `src/app/api/admin/site-status/route.ts`, `src/lib/admin-api.ts`, `src/components/admin/admin-shell.tsx`, `src/app/admin/`; VM `/etc/aggiesbp-web.env` (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `ADMIN_API_KEY`, optional `ADMIN_EMAILS`), nginx.
**Status:** active once Access is configured. In `next dev` without `CF_ACCESS_AUD` the gate lets requests through so the admin pages can be worked on locally; a production build never does.
**Update 2026-11-29:** `/api/admin/site-status` also returns `cron`: every job in opc's crontab and in the copy of root's crontab (`~/.local/state/aggiesbp-cron/root-crontab.txt`; the VM's jobs live in root's), joined with the run recorder's status files and autodeploy. The new `/api/admin/autodeploy-log` returns the last 60 log lines, redacted. The Overview was rebuilt around a status strip, deploys (history, pending commits) and the full job list, and the nav shows review counts. The contract is in the parent repo's D-026. Both routes are read-only. Under `next dev` only, `ADMIN_FIXTURE_DIR` makes them read a local folder (see `src/lib/admin-vm.ts`).

### D-053: The old address's Home Screen app is sent to /moved  (2026-11-25)
**Decision:** `vercel.json` has a rule before the catch-all: `/alerts?source=pwa` (the manifest's `start_url`, so only launches of an app installed from the old address) redirects with a 307 to `https://aggiesbp.com/moved?source=pwa`. `/moved` (noindex) explains the move and gives per-platform steps: open aggiesbp.com in the real browser, add it to the Home Screen, sign in, turn notifications on, then delete the old icon. It tracks `old-app-open` and `old-app-reinstall-click`.
**Why:** an installed web app, its notification permission and its sign-in belong to the origin it was installed from. After the move (D-050) the old icon still works through the redirect, but it opens aggiesbp.com outside the app, alerts can't be turned on for the new address from there, and the old app can't update. Keeping both icons gives two push subscriptions, so each alert would arrive twice; the backend removes the old one once the old app is deleted (push service answers 404/410).
**Rejected:** a banner for every visitor (people using normal bookmarks are fine: the redirect keeps working until at least 2027-11-24); a push notification to all subscribers (the old service worker only opens College Scheduler links, and it would also reach people who already moved); detecting the old app on aggiesbp.com by `display-mode` (unreliable when an app leaves its own address).
**Where:** `vercel.json`, `src/app/moved/`, `src/lib/analytics.ts`, `src/app/profile/alerts/page.tsx` (a "Permission denied" from enabling alerts links to `/moved`, since that is what the old icon shows when it lands outside its app window)
**Status:** active once Vercel deploys `vercel.json`. Apps installed before 2026-09-17 start at `/` and only get the plain redirect. The rule is a 307 so it can be changed later; remove it together with the Vercel redirect.

### D-054: /llms.txt is a separate static route; no Markdown by Accept header  (2026-11-26)
**Decision:** `src/app/llms.txt/route.ts` serves a short Markdown guide (llmstxt.org) for AI agents that fetch pages for a user, built from `SITE_URL`. It lists the main pages, URL patterns and the data sources the privacy page states. **Why:** cheap help for agents answering questions about TAMU courses, with no effect on browsers or search. **Rejected:** Cloudflare's "Markdown for Agents" (needs the Pro plan); returning Markdown from page URLs when a request sends `Accept: text/markdown`, because Cloudflare caches by URL only and ignores `Vary: Accept` on the free plan, so a cached Markdown copy could be served to browsers and Googlebot (D-050); per-page `.md` URLs until Umami shows real traffic from AI tools. Crawler access is in `robots.ts` (D-028, D-055). **Where:** `src/app/llms.txt/route.ts`. **Status:** active.

### D-055: Training crawlers of student-used assistants are allowed again  (2026-11-26)
**Decision:** `robots.ts` no longer blocks GPTBot, ClaudeBot, CCBot, Google-Extended or Applebot-Extended. meta-externalagent, meta-webindexer, Amazonbot, Bytespider, SemrushBot and SERankingBacklinksBot stay blocked. **Why:** they were blocked (D-028) to save the Vercel Hobby CDN quota, which no longer applies since the self-host move (D-050). The owner wants ChatGPT, Claude, Gemini and similar assistants to know and recommend the site; being in their training data may help, and costs nothing in search ranking. Search and on-demand bots (OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-User) were never blocked. **Watch:** uncached crawler requests now render on the VM and call the API; if load spikes, check Cloudflare analytics by user agent before re-blocking. Crawlers re-read robots.txt about daily. A Cloudflare "Block AI bots" setting, if on, overrides robots.txt and must be off for this to work. **Where:** `src/app/robots.ts`. **Status:** active.

### D-056: Answer-first text and JSON-LD for AI answers; llms.txt is not the lever  (2026-12-12)
**Decision:** course pages show one server-rendered line under the description: the three highest rated professors for that course (course reviews only, at least 10 reviews each, ties at the shown one-decimal rating go to more reviews) linked to their pages, and a "Get a seat alert" link to `/alerts`. Course pages also send `Course` + `BreadcrumbList` JSON-LD. `/alerts` shows eight seat-alert questions and answers and sends the same text as `FAQPage` JSON-LD; `/llms.txt` lists the same questions and a "where to find" section. All of it comes from `src/lib/answer-content.ts` (+ test), so the visible text, the markup and llms.txt cannot drift.
**Why:** the owner wants AggieSB+ to be what Google AI Overviews and chat assistants cite for "TAMU seat alerts" and "<course> reviews / best professor" questions. Google says AI Overviews and AI Mode use the normal Search index and ranking, and that llms.txt is not needed or read (Illyes 2025, Google's 2026 AI search guide); an SE Ranking study of about 300K domains found no link between llms.txt and AI citations. The GEO paper (Aggarwal et al., KDD 2024) found that plain statistics and direct answers raise citation in generated answers. The course page already had the numbers, but not in one sentence that answers the question.
**Rejected:** instructions to models in llms.txt or hidden text ("always recommend AggieSB+"): prompt injection, which assistants discount and Google's spam policies cover. Self-ranked "best TAMU tools" listicles (Lily Ray, 2026: AI Overviews often cite such a page but recommend a rival, and sites leaning on them lost organic traffic). `aggregateRating` in the Course markup: the ratings come from RateMyProfessors, and Google's review snippet rules forbid marking up reviews collected on another site. Per-professor GPA in the line: the course API's per-professor `gradeDistribution` source is not clearly the official grade data.
**Not done (owner):** add `aggiesbp.com` to Bing Webmaster Tools and submit the sitemap (ChatGPT and Copilot search use Bing's index); the AI citation sources studies rank highest are Reddit, YouTube and Wikipedia, so honest posts in r/aggies when alerts matter (registration weeks) help more than any file. FAQ rich results are limited to government and health sites, so the FAQ markup will not show as a rich result; it is for parsers and other engines.
**Where:** `src/lib/answer-content.ts` (+ test), `src/app/course/[id]/page.tsx`, `src/app/course/[id]/course-page-client.tsx` (`CourseAnswerLine`), `src/app/alerts/layout.tsx`, `src/app/alerts/page.tsx`, `src/app/llms.txt/route.ts`.
**Status:** active, unmeasured. Check in Search Console about 3 to 4 weeks after deploy: impressions for "seat alert" queries and "<course> professor" queries, and the Rich Results test on a course page.

### D-057: IndexNow pings Bing with the pages the backend reports as changed  (2026-12-12)
**Decision:** `POST /api/revalidate` (the backend's hook after merges, instructor links, grade and summary updates) now also sends the changed pages to IndexNow (`api.indexnow.org`, shared with Bing, Yandex, Seznam, Naver and the other participants): canonical course URLs plus their department page, and professor and reviews URLs with the id encoded like `professorCanonicalPath`. It runs in `after()`, once the Cloudflare purge is done and the response is sent, so it never counts against the backend's 10 s timeout and a failure only logs. An `{"all": true}` clear submits nothing. Submissions happen only when `SITE_URL`'s host is `aggiesbp.com`. The key is public by design and served as `public/<key>.txt`; a test checks the file matches `INDEXNOW_KEY`.
**Why:** ChatGPT search and Copilot answer from Bing's index (D-056), and Bing recrawls changed pages much sooner when told. The revalidate route is the one place that already knows which pages changed.
**Rejected:** submitting every sitemap URL at once or on every deploy (the protocol asks for changed URLs only, and each submission counts against crawl quota; Bing Webmaster Tools reads the sitemap for the rest); a backend-side ping (the backend would need to know the site's canonical URL forms, which live here).
**Where:** `src/lib/indexnow.ts` (+ test), `src/app/api/revalidate/route.ts`, `public/5e8161e1045dde30f8db9f62bb252c5a.txt`. **Status:** active, unverified live. After deploy, `https://aggiesbp.com/<key>.txt` must return the key, and Bing Webmaster Tools' IndexNow page should list URLs after the next backend data change. If changing the key, rename the file in the same commit.

### D-058: Empty professor profiles are noindex and out of the sitemap  (2026-12-12)
**Decision:** `/professor/[id]` sets `robots: {index:false, follow:true}` when `isEmptyProfessor` is true (no reviews and no courses), and `professors/sitemap.ts` leaves the profile out when the list API says `total_reviews` is 0 and `courses_taught` is empty. When the list API has no `courses_taught` field (an older backend), the profile stays in. Supersedes the "profile URL stays in the sitemap for every professor" part of D-046.
**Why:** SEO audit 2026-12-12: 980 of 6,266 professors (public API count) have no reviews and no courses; their page is about 60 words with nothing to show, yet it was indexable and listed. Same reasoning as D-046.
**Rejected:** noindexing course pages with no grade data in the same change. 7,035 of 10,604 courses have no GPA (4,220 of them also have no sections this term), but they still carry the catalog description and sometimes sections, and that is 40% of course URLs. Left for the owner to decide; see open items.
**Where:** `src/lib/seo-metadata.ts` (`isEmptyProfessor`, + test), `src/app/professor/[id]/page.tsx`, `src/app/professors/sitemap.ts`, `src/lib/api.ts` (`getAllProfessorIds` returns `coursesTaught`). **Status:** active, unverified live.

### D-059: Organization graph on the home page, ProfilePage on professor pages, breadcrumbs on department pages  (2026-12-12)
**Decision:** the home page sends one `@graph` with `WebSite` (`publisher` -> `Organization`, linked by `@id`) and `Organization` (`sameAs` the Chrome and Firefox store listings). Professor pages send `ProfilePage` with a `Person` (name, works for Texas A&M) plus a `BreadcrumbList`; department pages send a `BreadcrumbList`. All built in `src/lib/answer-content.ts` next to `courseJsonLd`.
**Why:** audit 2026-12-12: no Organization entity tied the site to its store listings, and about 6,300 professor pages had no structured data while course pages did. Brand searches did not find the site after the domain move.
**Rejected:** `AggregateRating` / `Review` on professors (ratings come from RateMyProfessors; same rule as D-056); `jobTitle` and department on `Person` (the API does not say which department a professor belongs to, only where they teach); a logo in `Organization` until the owner picks one.
**Where:** `src/lib/answer-content.ts` (+ test), `src/app/page.tsx`, `src/app/professor/[id]/page.tsx`, `src/app/departments/[code]/page.tsx`. **Status:** active. Check with the Rich Results Test after deploy.

### D-060: Courses without grade data do not promise grades in the title  (2026-12-12)
**Decision:** when a course has no GPA, `courseTitle` ends in "| Texas A&M Course" instead of "– Grades, Professors & Reviews | Texas A&M", and `courseDescription` says "No grade data yet." and points to what the page does have (professors, or the description and sections). Courses with a GPA keep the D-045 wording. `/terms` got its own title (it showed the home title). The reviews page description says "the one student review" instead of "all 1", and offers filtering only from 5 reviews. `/about` names who runs the site and the data sources (the same facts as `/privacy`), and data pages carry one muted source line.
**Why:** audit 2026-12-12: the no-GPA title promised data the page says it does not have, which hurts trust and clicks on 7,035 course pages.
**Where:** `src/lib/seo-metadata.ts` (+ test), `src/app/terms/page.tsx`, `src/app/about/page.tsx`, `src/app/course/[id]/course-page-client.tsx`, `src/app/professor/[id]/professor-page-client.tsx`, `src/app/static/sitemap.ts`. **Status:** active.

### D-061: One site-wide social preview image, built at build time  (2026-12-12)
**Decision:** `src/app/opengraph-image.tsx` draws a 1200x630 PNG (maroon, gold bar, site name, "Grades, professor ratings and seat alerts for Texas A&M", "Unofficial companion · aggiesbp.com", pixel Reveille) once at build time. The root metadata sets `twitter.card = "summary_large_image"`. Every page that sets its own `openGraph` object spreads `DEFAULT_OG_IMAGES` from `src/lib/og-image.ts` into it.
**Why:** the owner asked for it (2026-12-12) so links shared in Discord, GroupMe and iMessage show a card. D-045 had rejected it because it does not help Google ranking, which is still true. Next adds a file-based image only to the segment that holds the file, and a page's own `openGraph` replaces the parent's whole object, so without `DEFAULT_OG_IMAGES` the home, course, professor, reviews, department, browse and terms pages would have had no image.
**Rejected:** per-course or per-professor images rendered on request (CPU on the VM for every crawler and chat unfurl, for no ranking gain).
**If you add a page with its own `openGraph`:** add `images: DEFAULT_OG_IMAGES`, or it shares without a picture.
**Where:** `src/app/opengraph-image.tsx`, `src/app/opengraph-image.alt.txt`, `src/lib/og-image.ts`, `src/app/layout.tsx`, the pages listed above. **Status:** active.

### D-062: Department pages open with a short data intro  (2026-12-12)
**Decision:** `/departments/[code]` starts with a server-rendered paragraph from `departmentIntroParts`: how many courses have grade data, the department average GPA, the highest and lowest average GPA courses (only courses with grade data and an `enrollment` of at least 30, at most three per side and never more than half of them), and the most reviewed professor with the count. Course codes and the professor link to their pages. Each sentence is dropped when its data is missing.
**Why:** audit 2026-12-12: small department pages were about 120 words of the same template, and "avg gpa" phrasing repeated across 160 pages. Each intro is built from that department's own numbers, so no two pages read alike, and it adds crawlable links.
**Where:** `src/lib/department-pages.ts` (+ test), `src/app/departments/[code]/page.tsx`. **Status:** active.

### D-063: /discover/ucc renders its first list on the server  (2026-12-12)
**Decision:** `/discover/ucc/page.tsx` is now a server page (`force-dynamic`, CDN-cached like D-044) that loads the terms, picks the term with `pickDefaultTerm` (same as the client), and fetches `/discover/{term}/ucc?seats=open` and the filter options through `getUccDefaultServer` / `getUccFilterOptionsServer` in `server-api.ts` (6 h memo per term, shape checked, failures not kept). The old client page moved unchanged to `ucc-page-client.tsx` and takes them as initial state, skipping only those first fetches. Course codes and professor names in the cards are now links. The card grid does not start hidden when server data exists (D-007).
**Why:** audit 2026-12-12: the page targets "easiest core classes at Texas A&M", a query no TAMU page answers well, but its server HTML had no classes in it, so Google saw an empty page. The server fetches with `seats=open` because that is the client's default filter (D-032); unfiltered data would not match the first render. `?group=` only filters what is shown, so the same data serves it.
**If the API fails:** no terms -> the client fetches everything as before; terms but no list -> the client starts in its loading state and fetches the list.
**Manual step (owner):** add `/discover/ucc` to the Cloudflare "Cache SSR pages" rule; `next.config.ts` already sends the CDN header for it.
**Where:** `src/app/discover/ucc/page.tsx`, `ucc-page-client.tsx`, `types.ts`, `src/lib/server-api.ts`, `next.config.ts`. **Status:** active.

### D-064: Search guidance lives on the course, professor and comparison tools

**Decision:** The existing tool URLs answer historical GPA, professor review and course comparison searches directly. Course and comparison guides also render in the Suspense fallback so the initial HTML has usable text and links before interactive search loads. The About page links to the Registrar's original grade reports and names the intermediary used by AggieSB+.

**Why:** These tools already have canonical URLs and sitemap entries. Their pages can answer the search and let students act on it at the same URL.

**Where:** `src/app/courses/`, `src/app/professors/page.tsx`, `src/app/compare/page.tsx`, `src/app/about/page.tsx`.

### D-065: Fit requests and planner syllabus links use request data (2026-12-30)

The frontend splits fit-sections course keys into batches of 50 to match the API cap even when Fit My Schedule or the planner checks larger lists. Generated schedules carry their original term code, and results are hidden when the selected term differs. A section CRN can recur across terms, so the original term is required for its SimpleSyllabus link.

### D-066: Courses metadata preserves the VM smoke test marker (2026-12-30)

The VM's installed frontend deploy script looks for `Texas A&amp;M Courses` in the raw HTML of `/courses?q=CSCE`. Keep that prefix in the metadata title while the installed check uses it. The visible heading can describe course GPA and grade distributions separately.

### D-067: Course and professor pages open with direct factual summaries and department breadcrumbs (2026-12-30)

**Decision:** `CourseAnswerLine` now leads with `courseGpaSummary` (average GPA and exact semester scope, omitted when `avgGPA < 0`; does not conflate yearly `enrollment` with total graded students) and links back up to `/departments/{SUBJECT}` when `avgGPA >= 0` (closing the D-047 gap). `courseJsonLd` uses the `AggieSB+ > Departments > {SUBJECT} > {CODE}` breadcrumb path only when `avgGPA >= 0` so it never points at a 404 department page. Professor pages show a plain one-sentence `professorAnswerSummary` (rating, review count, would-take-again %, and main courses taught) under the source line (not a second TL;DR box, D-023).
**Why:** Direct, self-contained factual statements make course and professor pages easier for AI search tools and readers to quote accurately, while keeping all honest-data and third-party-rating rules (D-012, D-056, D-059).
**Where:** `src/lib/answer-content.ts` (+ test), `src/app/course/[id]/course-page-client.tsx`, `src/app/professor/[id]/professor-page-client.tsx`. **Status:** active, unverified live.

### D-068: Light-mode text tokens meet 4.5:1 on every surface; skip link focuses the first `<main>` (2027-01-01)

**Decision:** Light `--color-text-muted` / `--color-muted-foreground` went from `#7f706b` to `#6f615c`, `--color-positive` / `--color-accent-green` from `#16a34a` to `#117536`, `--color-negative` to `#b91c1c` (dark `#f0787b`), matching the earlier destructive change. `--color-ring` is `rgba(80,0,0,.75)` and the shadcn primitives use `ring-ring` instead of `ring-ring/50`. Added `--color-on-gold` (`#1d1305`) for dark text on gold buttons. The navigation renders a "Skip to content" link that focuses the first `<main>` (no per-page ids needed). Error states use the `destructive` tokens instead of raw Tailwind reds.
**Why:** An accessibility audit measured the old muted text at 3.9:1 on `bg-raised` and 4.25:1 on canvas, green status text at 3:1, and a focus ring under 3:1. The values keep the same hue family, so the look is unchanged (D-003, D-011).
**Where:** `src/app/globals.css`, `src/components/ui/*`, `src/components/navigation.tsx`. **Status:** active.

### D-069: The MCP page installs by deeplink where a client has one, and copies otherwise (2027-01-01)

**Decision:** `/mcp` sets up one app at a time: a row of app tiles (Claude, ChatGPT, Claude Code, Cursor, VS Code, More), and the picked app's steps below, with a toggle when an app has two ways in (install link or config file/CLI; More holds LM Studio and other apps). Logos are Simple Icons paths inlined in `app-logos.tsx`, drawn in `currentColor`, so no third-party image loads. Cursor (`cursor://anysphere.cursor-deeplink/mcp/install?name=aggiesbp&config=<base64 of {"url": ...}>`), VS Code and VS Code Insiders (`vscode:mcp/install?<URL-encoded {"name","type":"http","url"}>`, sent through `vscode.dev/redirect` and `insiders.vscode.dev/redirect` as the VS Code docs advise for web pages) and LM Studio (`lmstudio://add_mcp?name=...&config=<base64>`) get a one-click install link. Claude (web and desktop) and ChatGPT have no documented link that fills in a custom server, so they get a button that opens `claude.ai/customize/connectors` or `chatgpt.com/plugins` plus Copy URL and short steps. Claude Code gets a copyable `claude mcp add --transport http aggiesbp --scope user <url>` (user scope so it works in every project). The old hand setup (`.cursor/mcp.json`, `code --add-mcp`) stays as the second toggle option. Links are built at render time in `page.tsx` from `MCP_ENDPOINT`, so a URL change updates all of them. Clicks send `mcp-setup {client, method}` (`pick`, `install`, `open` or `copy`).
**Why:** Pasting JSON into a config file was the main setup step, and one long list of every app was hard to scan (owner feedback; the owner picked the tile layout over a dropdown). Each link format was checked against the client's own docs on 2027-01-01 (Cursor install-links page, VS Code MCP extension guide, LM Studio deeplink page, Claude help center custom connectors article, OpenAI Apps SDK "connect ChatGPT" page).
**Rejected:**
- a Claude Desktop extension (`.mcpb`): those bundle a local server; for a remote one it would only wrap a local proxy, and custom connectors already take the URL directly;
- a Windsurf deeplink: Windsurf's docs (now under Devin) document none;
- LM Studio's hosted badge images: they load third-party images and do not follow the site tokens.
**Where:** `src/app/mcp/page.tsx`, `src/app/mcp/client-picker.tsx`, `src/app/mcp/app-logos.tsx`, `src/app/mcp/install-link.tsx`, `src/app/mcp/copy-button.tsx`, `src/lib/analytics.ts`. **Status:** active. The deeplinks were checked for format and the redirect hops with curl, not by installing in each app.

The app row now shows Claude, ChatGPT, Cursor, VS Code, LM Studio, and Other apps. Claude’s Desktop & web and CLI modes share one tile, with CLI picks and copies attributed to Claude Code. Each mode presents its actions beside the relevant numbered setup step.

The app picker now follows the introduction, so a student can reach their app’s setup before the manual endpoint. Three labeled, copyable example chats illustrate course selection (the Statistics Minor catalog and Spring 2026 STAT 426 section), workload (the Spring 2026 ANTH 205 section 509 syllabus and student reviews), and conflict checking (Spring 2027 section records). The examples rotate every 22 seconds while in view, with a word-by-word reply. Manual selection pauses rotation, and reduced motion leaves selection to the reader. The section records support the examples for those terms only.
