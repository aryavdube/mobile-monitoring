"use client";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  ChartColumn,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Users,
  PenLine,
  Menu,
  ArrowLeftRight,
  ShieldCheck,
  MessagesSquare,
  Compass,
  Folder,
  Wind,
  Moon,
  Footprints,
  Info,
  Plus,
} from "lucide-react";
import {
  staff,
  Workspace,
  primary,
  domains,
  slugs,
  num,
  route,
  domain,
  Action,
} from "../lib/model";
import Landscape from "./Landscape";
import { Log, SessionForm } from "./Records";
import Guide from "./Guide";
import { Editor, Members } from "./Admin";
declare global {
  interface Window {
    demoBase?: string;
  }
}
const home = "/projects/" + primary;
function current() {
  return window.demoBase
    ? location.hash.slice(1) || home
    : location.pathname + location.search;
}
export function go(path: string) {
  if (window.demoBase) location.hash = path;
  else location.assign(path);
}
export function Link({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      className={className}
      href={
        typeof window !== "undefined" && window.demoBase ? "#" + href : href
      }
    >
      {children}
    </a>
  );
}
let previewKey = "";
async function request(body: Record<string, unknown>) {
  const preview = !!window.demoBase;
  if (preview && !previewKey && body.action === "read") {
    go("/login?next=" + encodeURIComponent(current()));
    throw Error("Please sign in.");
  }
  const res = await fetch(
    (window.demoBase || "").replace(/\/$/, "") + "/api/workspace",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...body,
        preview,
        key: preview ? previewKey : undefined,
      }),
    },
  );
  const data = await res.json();
  if (res.status === 401) {
    go("/login?next=" + encodeURIComponent(current()));
    throw Error("Please sign in.");
  }
  if (!res.ok) throw Error(data.error || "Unable to connect.");
  if (data.key) previewKey = data.key;
  return data;
}
function Brand() {
  return (
    <div className="brand">
      <span>
        <Activity size={25} />
      </span>
      Peer Coaching
    </div>
  );
}
function Login({ next, run }: { next: string; run: Action }) {
  const [who, pick] = useState(0);
  return (
    <div className="login">
      <section className="scene">
        <Landscape />
        <Brand />
        <div className="intro">
          <div className="cap">Research workspace</div>
          <h1>
            Mobile
            <br />
            Monitoring
          </h1>
          <p>
            Session guides and coaching tools for supporting Veterans in
            everyday life.
          </p>
        </div>
      </section>
      <main className="signin">
        <div>
          <div className="demo">
            <span />
            Demo environment
          </div>
          <h2>Sign in to the workspace</h2>
          <p>Select a fictional staff account to explore the platform.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run({ action: "login", user: who }, next);
            }}
          >
            {[0, 2, 3, 4].map((n, i) => {
              const Icon = [MessagesSquare, ChartColumn, PenLine, ShieldCheck][
                i
              ];
              return (
                <label
                  className={
                    "account " +
                    (([0, 1].includes(who) && !i) || who === n
                      ? "selected"
                      : "")
                  }
                  key={n}
                >
                  <span className="icon">
                    <Icon />
                  </span>
                  <span>
                    <strong>
                      {
                        [
                          "Peer coach",
                          "Investigator",
                          "Content editor",
                          "Site administrator",
                        ][i]
                      }
                    </strong>
                    <small>{staff[!i && who === 1 ? 1 : n]}</small>
                  </span>
                  <input
                    type="radio"
                    name="account"
                    checked={(!i && who === 1) || who === n}
                    onChange={() => pick(n)}
                  />
                </label>
              );
            })}
            {who <= 1 && (
              <button
                type="button"
                className="plain swap"
                onClick={() => pick(1 - who)}
              >
                <ArrowLeftRight size={15} /> Switch to {staff[1 - who]}
              </button>
            )}
            <button className="primary full">
              Sign in as{" "}
              {
                ["coach", "coach", "investigator", "editor", "administrator"][
                  who
                ]
              }{" "}
              <ArrowRight size={19} />
            </button>
          </form>
          <div className="hint">
            <Info size={17} />
            Fictional data only. Do not enter real participant information.
          </div>
        </div>
      </main>
    </div>
  );
}
export default function App() {
  const [url, set] = useState(""),
    [data, load] = useState<Workspace>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [open, toggle] = useState(false);
  useEffect(() => {
    function sync() {
      set(current());
      load(undefined);
      toggle(false);
      fail("");
      notify("");
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [path, query] = url.split("?"),
    params = new URLSearchParams(query),
    slug = path.split("/")[2],
    base = "/projects/" + slug,
    sub = path.slice(base.length);
  useEffect(() => {
    let active = true;
    if (path && path !== "/login")
      request({ action: "read", path, slug })
        .then((d) => {
          if (active) load(d);
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    return () => {
      active = false;
    };
  }, [path, slug, url]);
  const run: Action = async (body, destination) => {
    if (busy) return false;
    wait(true);
    fail("");
    notify("");
    try {
      await request({ slug, ...body });
      if (destination && destination !== url) {
        go(destination);
        return true;
      }
      load(await request({ action: "read", path, slug }));
      notify(
        body.action === "publish"
          ? "Published to the manual."
          : body.action === "draft"
            ? "Draft saved."
            : "Changes saved.",
      );
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    } finally {
      wait(false);
    }
  };
  const feedback = (
    <>
      {(error || busy || message) && (
        <div role="status" className={"toast " + (error ? "bad" : "")}>
          {error || (busy ? "Saving…" : message)}{" "}
          {!busy && (
            <button
              className="plain"
              onClick={() => {
                fail("");
                notify("");
              }}
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </>
  );
  if (path === "/login") {
    const dest = params.get("next") || home;
    return (
      <>
        {feedback}
        <Login
          run={run}
          next={/^\/(projects|demo)([/?]|$)/.test(dest) ? dest : home}
        />
      </>
    );
  }
  if (!data)
    return (
      <main role="status">
        {error ? (
          <>
            <h1>Page unavailable</h1>
            <p>{error}</p>
            <Link href={"/login?next=" + encodeURIComponent(url)}>
              Switch account
            </Link>{" "}
            · <Link href="/projects">All projects</Link>
          </>
        ) : (
          "Opening workspace…"
        )}
      </main>
    );
  const { user, projects, project, modules, records } = data,
    role = project?.role,
    coach = role === "Coach",
    admin = user === 4,
    edit = admin || role === "Content editor",
    report = admin || role === "Investigator";
  const nav = project
    ? ([
        ["", "Dashboard", LayoutDashboard],
        ["/manuals", "Manual library", BookOpen],
        ...(coach ? [["/sessions", "Session log", ClipboardList]] : []),
        ...(report ? [["/reports", "Reports", ChartColumn]] : []),
        ...(edit ? [["/admin/modules", "Content editor", PenLine]] : []),
        ...(admin ? [["/admin/members", "Members", Users]] : []),
      ] as [string, string, typeof Activity][])
    : [];
  const index = slugs.indexOf(sub.split("/")[2]),
    lesson = modules?.find((m) => route(m.id) === sub);
  const draft = records?.find((r) => r.status === "Draft"),
    next = coach && draft ? draft.lesson : 3;
  const manual = (
    <div className="grid">
      {domains.map((name, i) => {
        const Icon = [Wind, Moon, Footprints][i];
        return (
          <Link
            key={name}
            className={"card domain d" + i}
            href={base + "/manuals/" + slugs[i]}
          >
            <Icon size={28} />
            <h3>{name}</h3>
            <div className="between">
              19 modules <ArrowRight size={19} />
            </div>
          </Link>
        );
      })}
    </div>
  );
  const active = nav.find(([s]) => (s ? sub.startsWith(s) : !sub))?.[1];
  function screen() {
    if (path === "/projects")
      return (
        <>
          <h1>Projects</h1>
          {projects.map((p) => (
            <Link
              className="card between"
              key={p.slug}
              href={"/projects/" + p.slug}
            >
              <strong>{p.name}</strong>
              {p.role}
              <ChevronRight />
            </Link>
          ))}
          {!projects.length && <p>No project assigned.</p>}
          {admin && (
            <form
              className="card row"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.currentTarget;
                if (
                  await run({
                    action: "create",
                    name: new FormData(f).get("name"),
                  })
                )
                  f.reset();
              }}
            >
              <label>
                New fictional project
                <input name="name" required maxLength={60} />
              </label>
              <button className="primary">Create project</button>
            </form>
          )}
        </>
      );
    if (path === "/demo")
      return (
        <>
          <h1>Presentation links</h1>
          <p>Switch accounts when a screen requires a different role.</p>
          {[
            "",
            "/manuals",
            ...slugs.map((s) => "/manuals/" + s),
            route(3),
            "/sessions",
            "/sessions/new",
            "/reports",
            "/admin/modules",
            "/admin/members",
          ].map((s, i) => (
            <Link key={s} className="card between" href={home + s}>
              <strong>
                {
                  [
                    "Dashboard",
                    "Library",
                    ...domains,
                    "Breathing & Grounding",
                    "Session log",
                    "New session",
                    "Reports",
                    "Content editor",
                    "Members",
                  ][i]
                }
              </strong>
              {i < 6
                ? "Any member"
                : i < 8
                  ? "Coach"
                  : i === 8
                    ? "Investigator or admin"
                    : i === 9
                      ? "Editor or admin"
                      : "Site administrator"}
            </Link>
          ))}
        </>
      );
    if (sub === "/admin/members") return <Members data={data!} run={run} />;
    if (!modules.length)
      return (
        <>
          <h1>{project.name}</h1>
          <p>
            This fictional workspace has no curriculum or sessions. Its
            membership is separate.
          </p>
          {admin && <Link href={base + "/admin/members"}>Manage members</Link>}
        </>
      );
    if (sub === "/admin/modules") return <Editor data={data!} run={run} />;
    if (sub === "/sessions/new")
      return (
        <>
          <h1>Log a session</h1>
          <SessionForm data={data!} run={run} />
        </>
      );
    if (sub === "/sessions" || sub === "/reports")
      return (
        <>
          {params.has("saved") && (
            <p role="status" className="note">
              Session saved to your activity log.
            </p>
          )}
          <Log data={data!} report={report} />
        </>
      );
    if (lesson)
      return (
        <Guide
          data={data!}
          run={run}
          moduleData={lesson}
          draft={records.find(
            (r) =>
              coach &&
              r.status === "Draft" &&
              r.id === Number(params.get("draft")) &&
              r.lesson === lesson.id,
          )}
        />
      );
    if (sub === "/manuals")
      return (
        <>
          <h1>Manual library</h1>
          <p>
            Three domains · 57 sessions · Proposed curriculum for stakeholder
            review
          </p>
          {manual}
          <p>
            Each module pairs a coach guide with a printable Veteran handout.
            Publication is limited to this demo.
          </p>
        </>
      );
    if (index >= 0 && sub === "/manuals/" + slugs[index])
      return <Library data={data!} index={index} />;
    if (sub) return <h1>Page not found</h1>;
    return (
      <>
        <div className="between">
          <h1>{project.name}</h1>
          {coach && (
            <Link className="primary" href={base + "/sessions/new"}>
              <Plus size={18} /> Log session
            </Link>
          )}
        </div>
        <p>
          Peer coaching manuals and session activity for the Veteran wellness
          study.
        </p>
        <div className="overview">
          <section className="feature">
            <Landscape />
            <div className="cap">
              {coach && draft
                ? "Continue coaching · " + draft.study
                : "Featured session"}
            </div>
            <h2>{modules[next].content.title}</h2>
            <div>
              {domains[domain(next)]} · Module {num(next)}
            </div>
            <Link
              className="button"
              href={
                base +
                route(next) +
                (coach && draft ? "?draft=" + draft.id : "")
              }
            >
              {coach && draft ? "Resume session" : "Open guide"}{" "}
              <ArrowRight size={17} />
            </Link>
          </section>
          <section className="card stats">
            <h3>
              {edit && !admin
                ? "Manual status"
                : coach
                  ? "My activity"
                  : "Project activity"}
            </h3>
            {(edit && !admin
              ? [
                  ["Modules", modules.length],
                  ["Published", modules.filter((m) => m.published).length],
                  ["With drafts", modules.filter((m) => m.draft).length],
                ]
              : [
                  ["Sessions logged", records.length],
                  [
                    "Completed",
                    records.filter((r) => r.status === "Completed").length,
                  ],
                  [
                    "Drafts",
                    records.filter((r) => r.status === "Draft").length,
                  ],
                ]
            ).map(([k, v]) => (
              <div className="between" key={k}>
                {k}
                <strong>{v}</strong>
              </div>
            ))}
          </section>
        </div>
        <h2>Coaching manuals</h2>
        {manual}
        {coach || report ? (
          <Log data={data!} compact />
        ) : (
          <Link className="button" href={base + "/admin/modules"}>
            Edit curriculum
          </Link>
        )}
      </>
    );
  }
  return (
    <div className="shell">
      {feedback}
      <aside className={open ? "visible" : ""}>
        <Brand />
        <Link href="/projects" className="switch">
          <Folder size={17} />
          {project?.name || "Projects"}
          <ArrowLeftRight size={16} />
        </Link>
        <nav onClick={() => toggle(false)}>
          {nav.map(([s, n, Icon]) => (
            <Link
              key={n}
              href={base + s}
              className={active === n ? "active" : ""}
            >
              <Icon size={19} />
              {n}
            </Link>
          ))}
        </nav>
        <div className="bottom">
          <Link href="/demo">
            <Compass size={18} />
            Demo links
          </Link>
          <Link href="/login">
            <ArrowLeftRight size={18} />
            Switch account
          </Link>
          <div className="identity">
            {staff[user]}
            <small>{role || "Demo staff"}</small>
          </div>
        </div>
      </aside>
      <section className="work">
        <header>
          <button
            aria-label="Menu"
            className="plain mobile"
            onClick={() => toggle(!open)}
          >
            <Menu />
          </button>
          {active || "Workspace"}
          <div className="demo">
            <span />
            Demo · Fictional data
          </div>
        </header>
        <main key={url}>{screen()}</main>
      </section>
    </div>
  );
}
function Library({ data, index }: { data: Workspace; index: number }) {
  const [q, search] = useState("");
  const rows = data.modules.filter(
    (m) =>
      domain(m.id) === index &&
      (m.content.title + " " + num(m.id) + " " + m.content.description)
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <Link href={home + "/manuals"}>← Manual library</Link>
      <h1>{domains[index]}</h1>
      <p>19 modules · Preliminary materials for stakeholder review</p>
      <input
        type="search"
        aria-label="Search modules"
        placeholder="Search by number, title or topic"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {rows.map((m) => (
        <Link className="card module" href={home + route(m.id)} key={m.id}>
          <b>{num(m.id)}</b>
          <div>
            <h3>{m.content.title}</h3>
            <small>
              {m.published ? "Published" : "Draft"}
              {[6, 12, 18].includes(m.id % 19) && " · Review session"}
            </small>
            <p>{m.content.description}</p>
          </div>
          <ChevronRight />
        </Link>
      ))}
      {!rows.length && <p>No modules match your search.</p>}
    </>
  );
}
