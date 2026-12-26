import { useState } from "react";
import {
  Workspace,
  Activity,
  Action,
  domains,
  domain,
  num,
  ids,
  statuses,
  staff,
  route,
} from "../lib/model";
import { useGuard } from "./guard";
import { Link } from "./App";
import { Download, Plus } from "lucide-react";
type Props = {
  data: Workspace;
  run: Action;
  draft?: Activity;
  lesson?: number;
};
export function SessionForm({ data, run, draft, lesson }: Props) {
  const base = "/projects/" + data.project.slug;
  const [pending, set] = useState(false),
    [dirty, mark] = useState(false);
  useGuard(dirty);
  return (
    <form
      onChange={() => mark(true)}
      className="card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        const values = Object.fromEntries(new FormData(e.currentTarget));
        set(true);
        if (
          !(await run(
            {
              action: "session",
              id: draft?.id,
              study: values.study,
              lesson: lesson ?? Number(values.lesson),
              date: values.date,
              status: values.status,
            },
            base +
              "/sessions?saved=" +
              encodeURIComponent(values.study + " · " + values.status),
          ))
        )
          set(false);
      }}
    >
      <h3>{draft ? "Update draft" : "Session details"}</h3>
      <p>
        {data.project.name} · Coach {staff[data.user]}
      </p>
      {lesson === undefined ? (
        <label>
          Module
          <select required name="lesson" defaultValue="">
            <option value="" disabled>
              Choose a module
            </option>
            {data.modules.map((m) => (
              <option key={m.id} value={m.id}>
                {domains[domain(m.id)]} · {num(m.id)} {m.content.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <strong>
          {num(lesson)} · {data.modules[lesson].content.title}
        </strong>
      )}
      <div className="grid">
        <label>
          Study ID
          <select name="study" required defaultValue={draft?.study || ""}>
            <option value="" disabled>
              Select ID
            </option>
            {ids.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <label>
          Session date
          <input
            type="date"
            name="date"
            required
            defaultValue={
              draft?.date ||
              new Intl.DateTimeFormat("sv-SE", {
                timeZone: "America/Los_Angeles",
              }).format(new Date())
            }
          />
        </label>
        <label>
          Status
          <select name="status" defaultValue={draft?.status || "Completed"}>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Only the selected activity fields, project and coach are saved. Use the
        study-approved system for documentation.
      </p>
      <button disabled={pending} className="primary">
        Save session
      </button>
    </form>
  );
}
function exportRows(rows: string[][]) {
  const csv = rows
    .map((r) =>
      r
        .map(
          (s) =>
            '"' +
            (/^[\s=+@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.download = "fictional-activity.csv";
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Log({
  data,
  compact = false,
  report = false,
}: {
  data: Workspace;
  compact?: boolean;
  report?: boolean;
}) {
  const [from, start] = useState(""),
    [to, end] = useState(""),
    [area, choose] = useState(""),
    [coach, by] = useState(""),
    [study, which] = useState(""),
    [detail, show] = useState<Activity>();
  const { modules, records, project } = data,
    base = "/projects/" + project.slug;
  const filtered = records.filter(
    (r) =>
      (!from || r.date >= from) &&
      (!to || r.date <= to) &&
      (!area || domains[domain(r.lesson)] === area) &&
      (!coach || staff[r.coach] === coach) &&
      (!study || r.study === study),
  );
  const rows = compact ? filtered.slice(0, 5) : filtered;
  const done = (a: Activity[]) =>
    a.filter((r) => r.status === "Completed").length;
  function filter(
    name: string,
    list: string[],
    current: string,
    update: (v: string) => void,
  ) {
    return (
      <label>
        {name}
        <select value={current} onChange={(e) => update(e.target.value)}>
          <option value="">All</option>
          {list.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      <div className="between">
        {compact ? (
          <>
            <h2>Recent sessions</h2>
            <Link
              href={
                base + (project.role === "Coach" ? "/sessions" : "/reports")
              }
            >
              View all →
            </Link>
          </>
        ) : report ? (
          <>
            <h1>Investigator report</h1>
            <button
              disabled={!rows.length}
              onClick={() =>
                exportRows([
                  [
                    "Study ID",
                    "Date",
                    "Coach",
                    "Domain",
                    "Module",
                    "Title",
                    "Status",
                  ],
                  ...rows.map((r) => [
                    r.study,
                    r.date,
                    staff[r.coach],
                    domains[domain(r.lesson)],
                    num(r.lesson),
                    modules[r.lesson].content.title,
                    r.status,
                  ]),
                ])
              }
            >
              <Download size={16} /> Export CSV
            </button>
          </>
        ) : (
          <>
            <h1>My session log</h1>
            <Link className="primary" href={base + "/sessions/new"}>
              <Plus size={16} />
              Log session
            </Link>
          </>
        )}
      </div>
      {!compact && (
        <div className="filters">
          <label>
            From
            <input
              type="date"
              value={from}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </label>
          {filter("Domain", domains, area, choose)}
          {report &&
            filter(
              "Coach",
              [...new Set(records.map((r) => staff[r.coach]))],
              coach,
              by,
            )}
          {filter("Study ID", ids, study, which)}
          <button
            onClick={() => {
              start("");
              end("");
              choose("");
              by("");
              which("");
            }}
          >
            Reset filters
          </button>
        </div>
      )}
      {from && to && from > to && (
        <p className="validation" role="alert">
          The end date must be on or after the start date.
        </p>
      )}
      {report && (
        <section className="report">
          <div className="summary">
            {["Logged", ...statuses].map((s, i) => (
              <div key={s}>
                <strong>
                  {i ? rows.filter((r) => r.status === s).length : rows.length}
                </strong>
                {s}
              </div>
            ))}
          </div>
          <p>Completion by domain and module · Select a domain to expand</p>
          {domains.map((d, i) => {
            const items = rows.filter((r) => domain(r.lesson) === i);
            return items.length ? (
              <details key={d}>
                <summary>
                  {d} · {done(items)} of {items.length} completed
                </summary>
                {modules
                  .filter((m) => domain(m.id) === i)
                  .map((m) => {
                    const list = items.filter((r) => r.lesson === m.id);
                    return (
                      <p key={m.id}>
                        {num(m.id)} {m.content.title} ·{" "}
                        {list.length
                          ? done(list) + " / " + list.length
                          : "No sessions"}
                      </p>
                    );
                  })}
              </details>
            ) : null;
          })}
        </section>
      )}
      {!rows.length ? (
        <p className="card">
          No sessions found. Try a different date range or reset the filters.
        </p>
      ) : (
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Module</th>
                <th>Study ID</th>
                <th>Date</th>
                {report && <th>Coach</th>}
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={base + route(r.lesson)}>
                      {modules[r.lesson].content.title}
                    </Link>
                    <small>
                      {domains[domain(r.lesson)]} · {num(r.lesson)}
                    </small>
                  </td>
                  <td>{r.study}</td>
                  <td>{r.date}</td>
                  {report && <td>{staff[r.coach]}</td>}
                  <td>
                    <span className={"state s" + statuses.indexOf(r.status)}>
                      {r.status}
                    </span>
                  </td>
                  <td>
                    {r.status === "Draft" && project.role === "Coach" ? (
                      <Link href={base + route(r.lesson) + "?draft=" + r.id}>
                        Resume
                      </Link>
                    ) : (
                      <button className="plain" onClick={() => show(r)}>
                        Details
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {detail && (
        <dialog
          aria-label="Session details"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => show(undefined)}
        >
          <h2>Session #{detail.id}</h2>
          <p>
            {project.name} · {detail.study}
          </p>
          <h3>{modules[detail.lesson].content.title}</h3>
          <p>
            {domains[domain(detail.lesson)]} · Module {num(detail.lesson)}
          </p>
          <p>
            {staff[detail.coach]} · {detail.date} · {detail.status}
          </p>
          <button onClick={() => show(undefined)}>Close</button>
        </dialog>
      )}
    </>
  );
}
