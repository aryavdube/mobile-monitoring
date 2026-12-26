# Demo hosting and IT decisions

## Running this version

Run a single Node process on an isolated, access-controlled demonstration host with a writable, persistent filesystem. Install from the lockfile, run npm run build and start with npm start. Supply DEMO_ENABLED=1 only in this isolated environment and set DEMO_DB to an absolute path on the private volume, never under public. Keep the source, generated builds and SQLite files separate. Stop the process before a reset. Use localhost for a laptop presentation. Do not expose the role picker as an authenticated service.

The attached private preview uses npm run preview:build to bundle the React client in preview-build and a private proxy to the Next.js API on port 5000. The preview deployer replaces the port marker in index.html. This static wrapper uses hash paths, an in-memory session key and server-side checks. Refresh asks for sign-in again and returns to the requested route. All demo visitors share one sandbox database. SQLite survives reloads and restarts with the same disk, not sandbox deletion or replacement. There is no managed database or uptime guarantee. Use the repository for repeatable presentations. Generic public assets contain no study files.

## Before any institutional pilot

- Ask Pantheon IT whether the proposed environment supports the required Node version, dynamic Next.js routes, POST endpoints, process lifecycle, private network controls and durable storage. A static export alone cannot run this application.
- For AWS, confirm account ownership, approved region, network and TLS boundary, logging, secrets management, compute runtime, database and backup policies before selecting services. No AWS or Pantheon resources were created.
- Replace demo login and session issuance with approved identity, invite and offboarding controls. Enforce project membership, session expiry, revocation, CSRF protection, least privilege and audited changes. Validate cross-project access independently.
- If storage is ephemeral or more than one replica is needed, replace the SQLite implementation in lib/store.ts with an approved managed relational adapter, migrations, transaction tests and tested backups. Do not run independent copies of the local database.
- Confirm handling of coded study IDs, allowed fields, retention, export permissions, incident response and approved documentation systems. Require study review of every curriculum expansion, safety text and escalation reference. Conduct accessibility and usability testing with representative staff and stakeholders.
- Keep media limited to curated demo assets until private storage, authorization, malware scanning, file limits, captioning and retention are approved. Do not put restricted materials under public. Keep production data out of this repository and preview.
