"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChartColumn,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Users,
  PenLine,
  ShieldCheck,
  MessagesSquare,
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
  route,
  Action,
} from "../lib/model";
import Landscape from "./Landscape";
import { allowLeave, release } from "./guard";
import { Launch, Directory } from "./Library";
import { ChevronDown, BookOpenText } from "lucide-react";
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
export async function request(body: Record<string, unknown>) {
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
      <BookOpenText size={26} />
      Peer Coaching
    </div>
  );
}
function Login({ next, run }: { next: string; run: Action }) {
  const [who, select] = useState(0);
  return (
    <div className="entrance">
      <header className="mast">
        <Brand />
        <span className="demo">Demo environment</span>
      </header>
      <main className="access">
        <div className="still" aria-hidden="true">
          <div className="book">
            <div className="bookTop">
              Veteran wellness <span>Field guide</span>
            </div>
            <div className="bookTitle">
              Mobile
              <br />
              Monitoring
            </div>
            <div className="bookSub">Peer coaching manual</div>
            <Landscape />
            <i />
          </div>
        </div>
        <form
          className="roles"
          onSubmit={(e) => {
            e.preventDefault();
            run({ action: "login", user: who }, next);
          }}
        >
          <div className="cap">Research workspace</div>
          <h1>Choose your role</h1>
          <p>Sign in to Mobile Monitoring with a demo account.</p>
          <fieldset aria-label="Demo role">
            {[0, 2, 3, 4].map((n, i) => {
              const Icon = [MessagesSquare, ChartColumn, PenLine, ShieldCheck][
                  i
                ],
                chosen = who === n || (who === 1 && !i);
              return (
                <label key={i} className={chosen ? "selected" : ""}>
                  <Icon size={21} />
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
                    <small>
                      {
                        [
                          "Run sessions and manage your log",
                          "Review activity and export reports",
                          "Revise and publish manual content",
                          "Manage projects, access and content",
                        ][i]
                      }
                    </small>
                  </span>
                  <input
                    type="radio"
                    name="role"
                    checked={chosen}
                    onChange={() => select(n)}
                  />
                </label>
              );
            })}
          </fieldset>
          <div className="identity">
            Demo account{" "}
            {who < 2 ? (
              <select
                aria-label="Coach account"
                value={who}
                onChange={(e) => select(+e.target.value)}
              >
                {staff.slice(0, 2).map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            ) : (
              <strong>{staff[who]}</strong>
            )}
          </div>
          <button className="primary full">
            Sign in as{" "}
            {["coach", "coach", "investigator", "editor", "administrator"][who]}{" "}
            <ArrowRight size={18} />
          </button>
          <small className="privacy">
            <Info size={15} />
            Fictional data only. Do not enter participant information.
          </small>
        </form>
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
    let previous = current();
    async function sync() {
      if (previous !== current() && !(await allowLeave())) {
        history.replaceState(null, "", "#" + previous);
        return;
      }
      previous = current();
      window.scrollTo(0, 0);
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
        release();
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
      ] as [string, string, typeof BookOpen][])
    : [];
  const index = slugs.indexOf(sub.split("/")[2]),
    lesson = modules?.find((m) => route(m.id) === sub);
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
    if (sub === "/admin/modules")
      return <Editor data={data!} run={run} selected={params.get("module")} />;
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
              {params.get("saved") === "1"
                ? "Session saved"
                : params.get("saved")}{" "}
              · Saved to your activity log.
            </p>
          )}
          <Log data={data!} report={report} />
        </>
      );
    if (
      lesson &&
      coach &&
      params.has("draft") &&
      !records.some(
        (r) =>
          r.lesson === lesson.id &&
          r.id === Number(params.get("draft")) &&
          r.status === "Draft",
      )
    )
      return (
        <>
          <h1>Draft unavailable</h1>
          <p>This draft was closed or is not in your session log.</p>
          <Link href={base + "/sessions"}>Return to my sessions</Link>
        </>
      );
    if (lesson)
      return (
        <Guide
          data={data!}
          run={run}
          moduleData={lesson}
          studyId={params.get("study") || ""}
          draft={records.find(
            (r) =>
              coach &&
              r.status === "Draft" &&
              r.id === Number(params.get("draft")) &&
              r.lesson === lesson.id,
          )}
        />
      );
    if (
      sub === "/manuals" ||
      (index >= 0 && sub === "/manuals/" + slugs[index])
    )
      return <Directory data={data!} index={index} />;
    if (sub) return <h1>Page not found</h1>;
    return (
      <>
        <div className="between">
          <div>
            <div className="cap">{role} workspace</div>
            <h1>{project.name}</h1>
          </div>
          {coach && (
            <Link className="button" href={base + "/sessions/new"}>
              <Plus size={16} /> Log past session
            </Link>
          )}
        </div>
        {coach ? (
          <Launch data={data!} />
        ) : (
          <div className="summary">
            <div>
              <strong>{modules.length}</strong>Manual entries
            </div>
            <div>
              <strong>{modules.filter((m) => m.published).length}</strong>
              Published
            </div>
            {report && (
              <div>
                <strong>{records.length}</strong>Sessions logged
              </div>
            )}
            <Link
              className="primary"
              href={base + (report ? "/reports" : "/admin/modules")}
            >
              {report ? "View report" : "Manage content"}{" "}
              <ArrowRight size={16} />
            </Link>
          </div>
        )}
        <div className="shelf">
          <section>
            {coach || report ? (
              <Log data={data!} compact />
            ) : (
              <Directory data={data!} index={-1} editor />
            )}
          </section>
          <section>
            <h2>Coaching manuals</h2>
            {domains.map((name, i) => {
              const Icon = [Wind, Moon, Footprints][i];
              return (
                <Link
                  key={name}
                  className="volume"
                  href={base + "/manuals/" + slugs[i]}
                >
                  <Icon size={24} />
                  <span>
                    {name}
                    <small>19 modules</small>
                  </span>
                  <ChevronRight size={18} />
                </Link>
              );
            })}
            {coach && (
              <>
                <h3>My activity</h3>
                {["Completed", "Draft", "Not completed"].map((v) => (
                  <div className="line" key={v}>
                    {v}
                    <b>{records.filter((r) => r.status === v).length}</b>
                  </div>
                ))}
              </>
            )}
          </section>
        </div>
      </>
    );
  }
  return (
    <div className={"shell " + (lesson ? "paper" : "")}>
      {feedback}
      <header className="mast">
        <Brand />
        <Link href="/projects" className="switch">
          {project?.name || "Projects"} <ChevronDown size={16} />
        </Link>
        <span className="demo">Demo · Fictional data</span>
        <button
          className="plain user"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <span>
            {staff[user]
              .split(" ")
              .map((v) => v[0])
              .join("")}
          </span>
          <b>
            {staff[user]}
            <small>{role || "Demo account"}</small>
          </b>
          <ChevronDown size={15} />
        </button>
        {open && (
          <div className="accountmenu">
            <small>
              {role} · {staff[user]}
            </small>
            <Link href="/projects">Switch project</Link>
            <Link href="/demo">Demo links</Link>
            <Link href="/login">Switch account</Link>
          </div>
        )}
      </header>
      <nav className="global">
        {nav.map(([s, n]) => (
          <Link
            key={n}
            href={base + s}
            className={active === n ? "active" : ""}
          >
            {n}
          </Link>
        ))}
        {!project && <Link href={home}>Mobile Monitoring</Link>}
        <Link href="/demo">Demo links</Link>
        <Link href="/login">Switch account</Link>
      </nav>
      <main key={url}>{screen()}</main>
    </div>
  );
}
