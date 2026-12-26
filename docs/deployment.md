# Demo hosting and IT decisions

## Running this version

Run a single Node process on an isolated, access-controlled demonstration host with a writable, persistent filesystem. Install from the lockfile, run npm run build and start with npm start. Supply DEMO_ENABLED=1 only in this isolated environment and set DEMO_DB to an absolute path on the private volume, never under public. Keep the source, generated builds and SQLite files separate. Stop the process before a reset. Use localhost for a laptop presentation. Do not expose the role picker as an authenticated service.

The attached private preview uses npm run preview:build to bundle the React client in preview-build and a private proxy to the Next.js API on port 5000. The preview deployer replaces the port marker in index.html. This static wrapper uses hash paths, an in-memory session key and server-side checks. Refresh asks for sign-in again and returns to the requested route. All demo visitors share one sandbox database. SQLite survives reloads and restarts with the same disk, not sandbox deletion or replacement. There is no managed database or uptime guarantee. Use the repository for repeatable presentations. Generic public assets contain no study files.

## Data and media boundaries

The first request adds revision, draft-bookmark and attachment tables to the demo database. Back up any existing demo file before an upgrade. A draft bookmark contains only the activity row key and current stage. An editor can restore earlier content into the working copy. Uploaded media are stored as SQLite blobs separated by project and module, and draft files are available only to editors and administrators. Other members can request only the current published attachments. The server validates file size and type, parses PDF structure and normalizes images. These checks do not replace a file safety service or human review. Historical or unlinked demo files remain until reset.

Use a recent browser. The private preview bundles the PDF renderer with the application. A restrictive browser may suppress native print or download actions. For a repeatable review use the local Next.js build, not a copied static preview directory.

## Before any institutional pilot

- Ask Pantheon IT whether the proposed environment supports the required Node version, dynamic Next.js routes, POST endpoints, process lifecycle, private network controls and durable storage. A static export alone cannot run this application.
- For AWS, confirm account ownership, approved region, network and TLS boundary, logging, secrets management, compute runtime, database and backup policies before selecting services. No AWS or Pantheon resources were created.
- Replace demo login and session issuance with approved identity, invite and offboarding controls. Enforce project membership, session expiry, revocation, CSRF protection, least privilege and audited changes. Validate cross-project access independently.
- If storage is ephemeral or more than one replica is needed, replace the SQLite implementation in lib/store.ts with an approved managed relational adapter, migrations, transaction tests and tested backups. Do not run independent copies of the local database.
- Confirm handling of coded study IDs, allowed fields, retention, export permissions, incident response and approved documentation systems. Require study review of every curriculum expansion, safety text and escalation reference. Conduct accessibility and usability testing with representative staff and stakeholders.
- Keep media limited to curated demo assets until private storage, authorization, malware scanning, file limits, captioning and retention are approved. Do not put restricted materials under public. Keep production data out of this repository and preview.
