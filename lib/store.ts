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
    const modules = db
      .prepare("SELECT * FROM modules WHERE slug=? ORDER BY id")
      .all(slug)
      .map((row) => ({
        id: row.id,
        content: JSON.parse(String(row.live || row.draft)),
        published: !!row.live,
        draft: edit && row.draft ? JSON.parse(String(row.draft)) : null,
      }));
    const records =
      report || coach
        ? db
            .prepare(
              "SELECT id,study,coach,lesson,date,status FROM records WHERE slug=? AND (coach=? OR ?) ORDER BY date DESC,id DESC",
            )
            .all(slug, me, Number(report))
        : [];
    const members = admin
      ? db.prepare("SELECT user,role FROM members WHERE slug=?").all(slug)
      : [];
    return { user: me, projects, project, modules, records, members };
  }
  if (action === "session") requireAccess(coach);
  else requireAccess(edit);
  if (
    typeof lesson !== "number" ||
    !Number.isInteger(lesson) ||
    !db
      .prepare("SELECT id FROM modules WHERE slug=? AND id=?")
      .get(slug, lesson)
  )
    throw new Problem("Select a project module.");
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
    return {};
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
    db.prepare(
      action === "publish"
        ? "UPDATE modules SET live=?,draft=NULL WHERE slug=? AND id=?"
        : "UPDATE modules SET draft=? WHERE slug=? AND id=?",
    ).run(JSON.stringify(clean), slug, lesson);
    return {};
  }
  throw new Problem("Unknown operation.");
}
