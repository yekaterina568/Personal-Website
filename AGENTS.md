# AGENTS.md

Rules for AI coding agents (GitHub Copilot and others) in this repository. Read before changing code. If a request conflicts with this file, say so instead of guessing.

## Project
Personal website of a KBTU Software Engineering student (course TSIS #01). Owner: Идрисова Екатерина (Yekaterina Idrissova), KBTU, Information Systems. The owner is responsible for every line and claim; generated code is a draft until reviewed.

## Stack
- Java 26, Spring Boot 4.0.x (Spring MVC), Thymeleaf, Maven Wrapper (`./mvnw`)
- Semantic HTML5, plain CSS (mobile-first), small vanilla JS
- Tests: JUnit 5, Spring Boot Test, MockMvc
- Output: the pages are rendered to a **static site** (HTML/CSS/JS/images). No database, no login, no server-side logic needed by the public site.
- Add a dependency only if clearly needed. Keep third-party license notices with vendored assets.

## Languages (all mandatory)
Russian `ru`, English `en`, Tatar `tt`.
- Canonical URL pattern: `/{lang}/index.html`; sections use URL hashes (for example `/{lang}/index.html#chess`)
- All visible text (nav, buttons, validation messages, `alt`, page title, meta description) lives in `messages_ru.properties`, `messages_en.properties`, `messages_tt.properties`. No hard-coded text in templates or Java.
- Every key must exist in all three files (enforced by `MessageBundleParityTest`).
- UTF-8 everywhere. Write Tatar letters directly (Ә ә, Ө ө, Ү ү, Җ җ, Ң ң, Һ һ), no `\u` escapes.
- Set `<html lang="...">` on every page. Add `hreflang` alternates.
- A language switcher on every page links to the **same page** in the other languages.
- Machine translation is only a draft; the owner reviews every string. Keep terminology consistent.

## Pages
One scrollable landing page per language with `home`, `about`, `education` (KBTU, major, previous high school), `subjects`, `projects`, `interests`, `chess`, `music`, `plans`, and `contact` sections. A localized 404 page is also available.

## Commands
```bash
./mvnw spring-boot:run          # dev server, http://localhost:8080
./mvnw clean verify             # build + all tests (must pass before "done")
./mvnw spring-boot:run -Dspring-boot.run.arguments="--site.export.enabled=true --site.export.dir=target/site"   # static export
```
Never claim a command works unless it was run.

## Structure
```
src/main/java/kz/kbtu/portfolio/{config,web,export}
src/main/resources/{templates,static/{css,js,img},messages*.properties}
src/test/java/...
diagrams/   (PlantUML source diagrams)
```

## Code conventions
- Constructor injection only. Thin controllers. SLF4J, no `System.out`. No unused imports or dead code.
- Thymeleaf: one layout + fragments; `th:text="#{key}"`; avoid `th:utext`.
- Key names: `section.element`, e.g. `nav.education`, `contact.form.error.email`.
- CSS: custom properties, `min-width` media queries, WCAG AA contrast, visible focus, touch targets ≥ 44px, respect `prefers-reduced-motion`. Animations welcome but subtle.
- JS: vanilla, no inline handlers, no `eval`, `textContent` instead of `innerHTML`. Site must stay readable without JS.
- Use relative links so the exported site works from any URL.

## Accessibility
One `<h1>` per page, skip link, `<nav>/<main>/<footer>`, unique `<title>` per page and language, `alt` text in the current language, labelled form fields, keyboard-operable navigation.

## Privacy and content
- Never publish: phone, home address, student ID, grades, documents, private photos, other people's data without permission.
- Contact via a public professional email alias and/or LinkedIn/GitHub only.
- Do not invent achievements, projects, quotes, links or statistics. Missing fact → `TODO(owner)` and ask. No placeholder or Lorem ipsum in a release.
- Every image/icon/font has a recorded source, owner and license.

## Security
- HTTPS for the public site. No secrets in the repo (`.env`, `target/` in `.gitignore`).
- No inline scripts. Client-side input validation with translated error messages. Custom `404.html` in all languages.
- No authentication. No cosmetic login pages.

## Testing
Automated: every localized landing page returns 200; correct `lang`, title, one `h1`; key parity across bundles; language links preserve section hashes; no broken internal links/assets in the export; 404 page; chess rules smoke checks.
Manual: 360/768/1280 px layouts, keyboard-only pass, Lighthouse/axe, Chrome + Firefox + Edge/Safari, forms and errors, Tatar/Cyrillic rendering on the live site, test with one other person.
Name tests after criteria, e.g. `AC03_languageSwitchKeepsSamePage()`.

## Definition of done
1. `./mvnw clean verify` passes.
2. All content exists in `ru`, `en`, `tt`.
3. All required pages and content present; desktop and mobile work.
4. No broken links, missing assets, placeholders, fabricated claims, secrets or unused packages.
5. Keep `README.md`, this file, and PlantUML source diagrams (`diagrams/`) accurate.

## Git
Small commits, Conventional Commits with IDs, e.g. `feat(i18n): add Tatar bundle for education page (FR-03, AC-07)`. Work on short branches, merge when `verify` passes. Tag the release (`v1.0.0`). Never commit `target/` or secrets.

## How the agent works
1. Plan first: list files and requirement IDs affected.
2. Read this file and relevant code before editing.
3. Make minimal, focused changes; no unrelated refactors, renames or deletions.
4. Run build and tests; report real results and what could not be verified.
5. Say when unsure (translation, license, fact). Do not invent URLs, versions or personal data.
6. Report the changes and verification results clearly.

## Out of scope
Databases, accounts, login, payments, personal-tracking analytics, paid tools.