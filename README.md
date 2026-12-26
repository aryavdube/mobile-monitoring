# Mobile Monitoring

A Next.js peer coaching demonstration for research staff. **Fictional accounts, study IDs, trends and records only.** No institutional approval, patient data, clinical decisions or wearable connection. Do not enter private information. This is not a medical record or an institutional login.

[Open the private preview](https://www.perplexity.ai/computer/a/mobile-monitoring-peer-coachin-F4e1TCyERmOo3KsoHiV0aQ) if granted access, or run the Next.js project locally. The preview needs a running sandbox backend and is not a permanent deployment. See the [presentation walkthrough](docs/demo.md) and [IT handoff](docs/deployment.md).

## Local setup

Use Node 22.13 or later with built-in node:sqlite and npm. Tested with Node 22. An experimental SQLite warning is expected on Node 22. Run these commands in a local, private environment.

```sh
git clone https://github.com/aryavdube/mobile-monitoring.git
cd mobile-monitoring
npm ci
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000/login). No passwords or external services are needed. The environment flag explicitly opts into a demo role picker. Never turn it on in a production service. The database seeds on first use.

To verify and run a production build, stop the development server first.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

To reset, stop the server, run `npm run reset`, then `npm run dev` or `npm start`. This deletes all demo changes and login sessions from the configured .sqlite file. The next request recreates the seed. Keep DEMO_DB pointed only at a disposable demo file. Tests use an isolated temporary database.

## Accounts

- Jordan Lee is the default coach. Choose Morgan Ellis from the Demo account menu to try a different coach's log. Each can view and update only their own drafts.
- Avery Patel is the investigator. This account can also open the empty fictional Harbor Pilot workspace.
- Casey Brooks edits and publishes curriculum but cannot see session records.
- Taylor Chen is the global site administrator and manages membership, projects, reports and content. Logging is reserved for a coach.
- Use Switch account in the top navigation or the account menu. Select the project name to switch workspaces. Roles can change by project. New projects start empty and do not inherit the Mobile Monitoring curriculum or records.

## Direct links

These are full Next.js routes for the local server. Substitute an approved host for localhost when available. Signed-out visitors return to the requested path after sign-in. An unauthorized account gets a restricted page, not a role override. The isolated preview instead uses the in-app Demo links page and hash navigation.

| Screen | Path | Required access |
| --- | --- | --- |
| [Sign in](http://localhost:3000/login) | `/login` | All fictional staff |
| [Presentation links](http://localhost:3000/demo) | `/demo` | Any signed-in account |
| [Project switcher](http://localhost:3000/projects) | `/projects` | Any staff, creation by admin |
| [Dashboard](http://localhost:3000/projects/mobile-monitoring) | `/projects/mobile-monitoring` | Project member |
| [Manual library](http://localhost:3000/projects/mobile-monitoring/manuals) | `/projects/mobile-monitoring/manuals` | Project member |
| [Stress Management](http://localhost:3000/projects/mobile-monitoring/manuals/stress-management) | `/projects/mobile-monitoring/manuals/stress-management` | Project member |
| [Breathing & Grounding](http://localhost:3000/projects/mobile-monitoring/manuals/stress-management/04) | `/projects/mobile-monitoring/manuals/stress-management/04` | Project member |
| [Sleep](http://localhost:3000/projects/mobile-monitoring/manuals/sleep) | `/projects/mobile-monitoring/manuals/sleep` | Project member |
| [Physical Activity](http://localhost:3000/projects/mobile-monitoring/manuals/physical-activity) | `/projects/mobile-monitoring/manuals/physical-activity` | Project member |
| [Session log](http://localhost:3000/projects/mobile-monitoring/sessions) | `/projects/mobile-monitoring/sessions` | Coach |
| [Log a session](http://localhost:3000/projects/mobile-monitoring/sessions/new) | `/projects/mobile-monitoring/sessions/new` | Coach |
| [Investigator report](http://localhost:3000/projects/mobile-monitoring/reports) | `/projects/mobile-monitoring/reports` | Investigator or admin |
| [Content editor](http://localhost:3000/projects/mobile-monitoring/admin/modules) | `/projects/mobile-monitoring/admin/modules` | Content editor or admin |
| [Members](http://localhost:3000/projects/mobile-monitoring/admin/members) | `/projects/mobile-monitoring/admin/members` | Site administrator |

Additional presentation shortcuts, for the local server:

- [Resume the seeded MM-1042 draft](http://localhost:3000/projects/mobile-monitoring/manuals/stress-management/04?draft=16) as Jordan Lee before completing it.
- [Edit the flagship guide](http://localhost:3000/projects/mobile-monitoring/admin/modules?module=3) as Casey Brooks or Taylor Chen. The catalog query uses a zero-based internal key, unlike the two-digit manual URL.
- [Verify project separation in Harbor Pilot](http://localhost:3000/projects/harbor) as Avery Patel or Taylor Chen.

Module paths use a two-digit suffix from 01 to 19. Each guide has six stages and a printable handout. The 57 proposed titles and descriptions are transcribed from the supplied manual outline, with the flagship title styled as in the coach guide. Module 04 in Stress Management adapts the supplied guide and take-home handout. Other guide and worksheet expansions are preliminary demonstration writing. Review markers identify modules 07, 13 and the final planning review. Published means released within this demo only.

## Working with this edition

- Coaching. Choose an ID, manual and module on the dashboard. A matching draft offers Resume instead of Start. Save draft & exit stores a step bookmark. Completion closes that row. The session log can also record a past session without opening the guide. In-app navigation warns before leaving unsaved changes. Browser refresh warnings depend on the host.
- Handouts. Switch to Veteran handout and select View PDF. The in-page dialog offers page selection, zoom, print and download. The readable web version has an optional temporary worksheet. Changes typed into that worksheet appear in web printing, not the generated PDF. The original generic worksheet is still available as an extra attachment. No activity fields or coach guidance are passed to the PDF layout.
- Editing. Search the catalog by title, topic or number, filter by publication or domain, then select an entry. Preview the same guide and handout components used by staff. Drafts stay private to authors and administrators. Other staff see the last published edition or the preliminary seed until publication. Original means the initial copy has no recorded edit timestamp. History can load a prior revision as a working copy. Publishing requires confirmation. Concurrent edits based on a stale version are rejected.
- Media. Use only synthetic assets. Choose a static, unencrypted PDF of 1–12 pages, or a JPEG/PNG up to 12 megapixels. Files are limited to 2 MiB each. Specify alt text for uploaded images. The editor stages each file in SQLite before attaching it on save. A replacement PDF overrides the generated download but not the web text. Review both formats for consistency. Images appear in the web handout and web print layout.
- Investigators. Date bounds are inclusive. Filters update all status counts, domain/module breakdowns, detail rows and CSV export. Reset filters restores the full project sample. Tables reflow into rows on phones.

## Architecture

- `app/[[...path]]/page.tsx` handles server-side route access and direct links. `app/api/workspace/route.ts` accepts JSON requests and checks the demo flag. The Next.js client uses an HTTP-only same-site cookie backed by expiring random server tokens. Every operation checks the current assignment.
- `lib/store.ts` owns SQLite, permissions, seeding and validation. Projects, memberships, login tokens, curriculum revisions and session records use separate tables. `lib/model.ts` holds shared types and identifiers. Staff and study IDs are a fixed fictional roster.
- `data/outline.json` and `data/seed.ts` provide curriculum and practice content. Drafts of published material are restricted to editors and administrators. Unpublished modules show the original review edition to members, not unpublished edits. New revision and media tables are created on first use. Existing edited copies are not reset.
- `components/` contains the shell, guide, activity/report screens, editor and landscape. `app/style.css` includes responsive and print rules. Fonts are bundled locally. The original demo PDF is a generic worksheet, not a private study attachment. The application generates topic-specific PDFs with pdf-lib, renders pages in the browser using PDF.js and validates and normalizes images with Sharp. Its optional regeneration script requires Python with reportlab, not needed to run the app.
- The server stores only project, study ID, module, date, coach and status plus an internal row ID for activity. Same coach, day, ID and module count as one session. Draft bookmarks use a separate table keyed by record ID. The bookmark is removed at completion. Goals, confidence, preparation checks, practice choices and worksheet responses do not persist. Reports use current module names, not historical title snapshots.
- `tests/handouts.mjs` generates and parses all 57 seed PDFs. `tests/workflows.mjs` covers all-module content completeness, permissions, activity lifecycle, publishing, membership, DB reopen and reset. `preview.tsx` and `scripts/preview.mjs` bundle the same React screens for an isolated preview, not for production hosting.

## Limits

This is a shared demo without identity verification. Any visitor with demo access can select an administrator. No real participant provisioning, clinical notes, SSO, notifications, automated alerts, production audit trail or multi-server concurrency management. The demo does not scan uploads for malware or purge unlinked assets until reset. Editors must verify that files contain only safe Veteran-facing material. Version history starts with this release, not prior activity. Generated PDFs use standard Latin fonts. Use web printing for unsupported characters. Some embedded browsers restrict printing or downloads. Run locally in a current desktop browser for full controls. The login session and review workflow are not production authentication or approval controls. See [deployment notes](docs/deployment.md) before considering any host.
