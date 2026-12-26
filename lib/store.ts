import { DatabaseSync } from "node:sqlite";
import { seed } from "../data/seed";
import {
  primary,
  ids,
  fields,
  roles,
  staff,
  statuses,
  Project,
  Lesson,
} from "./model";
let connection: DatabaseSync;
function database() {
  if (connection) return connection;
  const db = new DatabaseSync(process.env.DEMO_DB || "monitoring.sqlite");
  db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS projects(slug TEXT PRIMARY KEY,name TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS members(slug TEXT,user INTEGER,role TEXT,PRIMARY KEY(slug,user));
 CREATE TABLE IF NOT EXISTS tokens(token TEXT PRIMARY KEY,user INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS modules(slug TEXT,id INTEGER,live TEXT,draft TEXT,PRIMARY KEY(slug,id));
 CREATE TABLE IF NOT EXISTS revisions(slug TEXT,lesson INTEGER,version INTEGER,editor INTEGER,date TEXT,state TEXT,content TEXT,PRIMARY KEY(slug,lesson,version));
 CREATE TABLE IF NOT EXISTS bookmarks(record INTEGER PRIMARY KEY,step INTEGER);
 CREATE TABLE IF NOT EXISTS assets(key TEXT PRIMARY KEY,slug TEXT,lesson INTEGER,kind TEXT,bytes BLOB);
 CREATE TABLE IF NOT EXISTS records(id INTEGER PRIMARY KEY,slug TEXT,study TEXT,coach INTEGER,lesson INTEGER,date TEXT,status TEXT,UNIQUE(slug,study,coach,lesson,date));
 BEGIN IMMEDIATE;`);
  if (!db.prepare("SELECT slug FROM projects LIMIT 1").get()) {
    db.prepare("INSERT INTO projects VALUES (?,?),(?,?)").run(
      primary,
      "Mobile Monitoring",
      "harbor",
      "Harbor Pilot · Fictional",
    );
    [0, 0, 1, 2].forEach((r, i) =>
      db
        .prepare("INSERT INTO members VALUES (?,?,?)")
        .run(primary, i, roles[r]),
    );
    db.exec("INSERT INTO members VALUES ('harbor',2,'Investigator')");
    seed.forEach((lesson, i) =>
      db
        .prepare("INSERT INTO modules VALUES (?,?,?,?)")
        .run(
          primary,
          i,
          i === 3 ? JSON.stringify(lesson) : null,
          i === 3 ? null : JSON.stringify(lesson),
        ),
    );
    [0, 19, 38, 1, 20, 39, 2, 21, 40, 5, 22, 41, 6, 23, 42, 3].forEach(
      (lesson, i) =>
        db
          .prepare(
            "INSERT INTO records(slug,study,coach,lesson,date,status) VALUES (?,?,?,?,?,?)",
          )
          .run(
            primary,
            ids[i === 15 ? 0 : i % 6],
            i === 15 ? 0 : i % 2,
            lesson,
            "2026-12-" + (10 + i),
            statuses[[15, 13, 10].includes(i) ? 0 : i === 9 ? 2 : 1],
          ),
    );
  }
  // Update untouched review copies from the original release, never a staff edit.
  if (db.prepare("PRAGMA user_version").get()?.user_version === 0) {
    const update = db.prepare(
      "UPDATE modules SET draft=? WHERE slug=? AND id=? AND live IS NULL AND draft=?",
    );
    seed.forEach((item, id) => {
      if (id === 3) return;
      const old = {
        ...item,
        question:
          "What fits your memory of the week? What did the device miss?",
        intro: item.description,
        invite:
          "Would it be helpful to try this together or just talk it through?",
        example:
          "This week I could try this once. " +
          item.exercise.split(/(?<=\.) /)[0],
        safety: seed[0].safety,
      };
      update.run(JSON.stringify(item), primary, id, JSON.stringify(old));
    });
    db.exec("PRAGMA user_version=1");
  }
  db.exec("COMMIT");
  connection = db;
  return db;
}
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
function requireAccess(ok: boolean) {
  if (!ok)
    throw new Problem(
      "This account does not have access. Switch roles or choose another project.",
      403,
    );
}
export function handle(body: Record<string, unknown>, token: string) {
  const db = database();
  const { action, path, user, slug, role, lesson, date, study, status, id } =
    body;
  if (action === "login") {
    if (typeof user !== "number" || !staff[user])
      throw new Problem("Choose a demo account.");
    const key = crypto.randomUUID();
    db.prepare("DELETE FROM tokens WHERE token=? OR expires<?").run(
      token,
      Date.now(),
    );
    db.prepare("INSERT INTO tokens VALUES (?,?,?)").run(
      key,
      user,
      Date.now() + 8 * 3600000,
    );
    return { key };
  }
  const me = db
    .prepare("SELECT user FROM tokens WHERE token=? AND expires>?")
    .get(token, Date.now())?.user;
  if (typeof me !== "number") throw new Problem("Sign in to continue.", 401);
  if (action === "logout") {
    db.prepare("DELETE FROM tokens WHERE token=?").run(token);
    return {};
  }
  const admin = me === 4;
  const projects = (admin
    ? db.prepare("SELECT *, 'Site administrator' role FROM projects").all()
    : db
        .prepare(
          "SELECT slug,name,role FROM projects JOIN members USING(slug) WHERE user=?",
        )
        .all(me)) as unknown as Project[];
  if (action === "create") {
    requireAccess(admin);
    const name = String(body.name || "").trim();
    const code = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!code || name.length > 60 || projects.some((p) => p.slug === code))
      throw new Problem("Use a unique project name with letters or numbers.");
    db.prepare("INSERT INTO projects VALUES (?,?)").run(code, name);
    return {};
  }
  if (action === "read" && (path === "/projects" || path === "/demo"))
    return { user: me, projects };
  const project = projects.find((p) => p.slug === slug);
  if (!project || typeof slug !== "string")
    throw new Problem("Project unavailable to this account.", 403);
  const edit = admin || project.role === roles[2],
    coach = project.role === roles[0],
    report = admin || project.role === roles[1];
  if (action === "member") {
    requireAccess(admin);
    if (
      typeof user !== "number" ||
      !Number.isInteger(user) ||
      user < 0 ||
      user > 3 ||
      typeof role !== "string" ||
      ![...roles, "Unassigned"].includes(role)
    )
      throw new Problem("Invalid assignment.");
    if (role === "Unassigned")
      db.prepare("DELETE FROM members WHERE slug=? AND user=?").run(slug, user);
    else
      db.prepare("INSERT OR REPLACE INTO members VALUES (?,?,?)").run(
        slug,
        user,
        role,
      );
    return {};
  }
  if (action === "read") {
    const base = "/projects/" + slug;
    if (
      typeof path !== "string" ||
      !(path === base || path.startsWith(base + "/"))
    )
      throw new Problem("Invalid path.");
    const sub = path.slice(base.length);
    if (sub.startsWith("/admin"))
      requireAccess(sub === "/admin/modules" ? edit : admin);
    else if (sub.startsWith("/reports")) requireAccess(report);
    else if (sub.startsWith("/sessions")) requireAccess(coach);
    else requireAccess(!sub || sub.startsWith("/manuals"));
    const history = edit
      ? db
          .prepare("SELECT * FROM revisions WHERE slug=? ORDER BY version DESC")
          .all(slug)
      : [];
    const modules = db
      .prepare("SELECT * FROM modules WHERE slug=? ORDER BY id")
      .all(slug)
      .map((row) => ({
        id: row.id,
        content: row.live ? JSON.parse(String(row.live)) : seed[Number(row.id)],
        liveVersion: edit
          ? (history.find((h) => h.lesson === row.id && h.state === "Published")
              ?.version ?? (row.live ? 1 : 0))
          : 0,
        revisions: history
          .filter((h) => h.lesson === row.id)
          .map((h) => ({ ...h, content: JSON.parse(String(h.content)) })),
        published: !!row.live,
        draft: edit && row.draft ? JSON.parse(String(row.draft)) : null,
      }));
    const records =
      report || coach
        ? db
            .prepare(
              "SELECT id,study,coach,lesson,date,status,CASE WHEN coach=? THEN (SELECT step FROM bookmarks WHERE record=records.id) END step FROM records WHERE slug=? AND (coach=? OR ?) ORDER BY date DESC,id DESC",
            )
            .all(me, slug, me, Number(report))
        : [];
    const members = admin
      ? db.prepare("SELECT user,role FROM members WHERE slug=?").all(slug)
      : [];
    return { user: me, projects, project, modules, records, members };
  }
  if (action === "session") requireAccess(coach);
  else if (action !== "asset") requireAccess(edit);
  if (
    typeof lesson !== "number" ||
    !Number.isInteger(lesson) ||
    !db
      .prepare("SELECT id FROM modules WHERE slug=? AND id=?")
      .get(slug, lesson)
  )
    throw new Problem("Select a project module.");
  if (action === "upload") {
    // Only the API route can supply a validated binary, never a JSON client.
    if (
      !(body.bytes instanceof Uint8Array) ||
      !["pdf", "image"].includes(String(body.kind))
    )
      throw new Problem("Invalid media.");
    const file = crypto.randomUUID();
    db.prepare("INSERT INTO assets VALUES (?,?,?,?,?)").run(
      file,
      slug,
      lesson,
      String(body.kind),
      body.bytes,
    );
    return { file };
  }
  if (action === "asset") {
    const file = String(body.file);
    const live = JSON.parse(
      String(
        db
          .prepare("SELECT live FROM modules WHERE slug=? AND id=?")
          .get(slug, lesson)?.live || "{}",
      ),
    );
    requireAccess(edit || live.pdfFile === file || live.imageFile === file);
    const asset = db
      .prepare(
        "SELECT bytes,kind FROM assets WHERE key=? AND slug=? AND lesson=?",
      )
      .get(file, slug, lesson);
    if (!asset) throw new Problem("Attachment unavailable.", 404);
    return {
      payload: Buffer.from(asset.bytes as Uint8Array).toString("base64"),
      kind: asset.kind,
    };
  }
  if (action === "session") {
    if (
      typeof study !== "string" ||
      !ids.includes(study) ||
      typeof status !== "string" ||
      !statuses.includes(status) ||
      typeof date !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      throw new Problem("Check the study ID, status and date.");
    const result =
      id === undefined
        ? db
            .prepare(
              "INSERT OR IGNORE INTO records(slug,study,coach,lesson,date,status) VALUES (?,?,?,?,?,?)",
            )
            .run(slug, study, me, lesson, date, status)
        : db
            .prepare(
              "UPDATE OR IGNORE records SET study=?,lesson=?,date=?,status=? WHERE slug=? AND id=? AND coach=? AND status='Draft'",
            )
            .run(study, lesson, date, status, slug, Number(id), me);
    if (!result.changes)
      throw new Problem(
        "Duplicate session or closed draft. Check your session log before saving again.",
        409,
      );
    const recordId =
      id === undefined ? Number(result.lastInsertRowid) : Number(id);
    if (
      status === "Draft" &&
      typeof body.step === "number" &&
      Number.isInteger(body.step) &&
      body.step >= 0 &&
      body.step < 6
    ) {
      db.prepare("INSERT OR REPLACE INTO bookmarks VALUES (?,?)").run(
        recordId,
        body.step,
      );
    } else if (status !== "Draft")
      db.prepare("DELETE FROM bookmarks WHERE record=?").run(recordId);
    return { recordId };
  }
  if (action === "publish" || action === "draft") {
    const input = body.content as Lesson;
    const clean: Partial<Lesson> = {
      image: input?.image === true,
      pdf: input?.pdf === true,
    };
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
      const value = input?.[key];
      if (typeof value !== "string" || !value.trim() || value.length > 4000)
        throw new Problem(
          "Complete " + fields[key] + " (up to 4,000 characters).",
        );
      clean[key] = value.trim();
    }
    for (const kind of ["pdf", "image"] as const) {
      const field = kind === "pdf" ? "pdfFile" : "imageFile";
      const key = input[field];
      if (key) {
        if (
          typeof key !== "string" ||
          !db
            .prepare(
              "SELECT key FROM assets WHERE key=? AND slug=? AND lesson=? AND kind=?",
            )
            .get(key, slug, lesson, kind)
        )
          throw new Problem("Choose a valid module attachment.");
        clean[field] = key;
      }
    }
    if (clean.imageFile) {
      if (
        typeof input.imageAlt !== "string" ||
        !input.imageAlt.trim() ||
        input.imageAlt.length > 160
      )
        throw new Problem("Provide a short description of the image.");
      clean.imageAlt = input.imageAlt.trim();
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      const previous = db
        .prepare("SELECT * FROM modules WHERE slug=? AND id=?")
        .get(slug, lesson)!;
      const newest = Number(
        db
          .prepare(
            "SELECT MAX(version) v FROM revisions WHERE slug=? AND lesson=?",
          )
          .get(slug, lesson)?.v || 1,
      );
      if (body.version !== undefined && body.version !== newest)
        throw new Problem(
          "Another editor saved changes. Reload before publishing.",
          409,
        );
      const revision = db.prepare(
        "INSERT OR IGNORE INTO revisions VALUES (?,?,?,?,?,?,?)",
      );
      revision.run(
        slug,
        lesson,
        1,
        -1,
        "",
        previous.live ? "Published" : "Draft",
        previous.live || previous.draft,
      );
      revision.run(
        slug,
        lesson,
        newest + 1,
        me,
        new Date().toISOString(),
        action === "publish" ? "Published" : "Draft",
        JSON.stringify(clean),
      );
      db.prepare(
        action === "publish"
          ? "UPDATE modules SET live=?,draft=NULL WHERE slug=? AND id=?"
          : "UPDATE modules SET draft=? WHERE slug=? AND id=?",
      ).run(JSON.stringify(clean), slug, lesson);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    return {};
  }
  throw new Problem("Unknown operation.");
}
