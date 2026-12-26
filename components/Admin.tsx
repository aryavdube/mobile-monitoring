import { useState } from "react";
import {
  Workspace,
  Action,
  staff,
  roles,
  fields,
  domain,
  domains,
  num,
  route,
} from "../lib/model";
import Guide from "./Guide";
import { Link } from "./App";
type Props = { data: Workspace; run: Action };
export function Members({ data, run }: Props) {
  return (
    <>
      <h1>Project members</h1>
      <p>
        {data.project.name} · Change a fictional staff assignment to grant or
        remove access. The site administrator always has access.
      </p>
      <Link href="/projects">Manage projects →</Link>
      {staff.slice(0, 4).map((name, user) => {
        const role =
          data.members.find((m) => m.user === user)?.role || "Unassigned";
        return (
          <form
            className="card between"
            key={user + role}
            onSubmit={(e) => {
              e.preventDefault();
              run({
                action: "member",
                user,
                role: new FormData(e.currentTarget).get("role"),
              });
            }}
          >
            <strong>{name}</strong>
            <label>
              Project role
              <select name="role" defaultValue={role}>
                {[...roles, "Unassigned"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <button>Save role</button>
          </form>
        );
      })}
    </>
  );
}
export function Editor({ data, run }: Props) {
  const [id, set] = useState(3),
    [preview, view] = useState(false),
    [dirty, mark] = useState(false);
  const m = data.modules[id];
  const [c, change] = useState(m.draft || m.content);
  function save(action: string) {
    run({ action, lesson: id, content: c }).then((ok) => {
      if (ok) mark(false);
    });
  }
  return (
    <>
      <h1>Content editor</h1>
      <p>
        Fictional content only. Published edits are visible to project members.
        For preliminary modules without a published edition, members see the
        current review draft.
      </p>
      <label>
        Choose a module
        <select
          value={id}
          onChange={(e) => {
            if (dirty && !confirm("Discard unsaved edits?")) return;
            const next = data.modules[Number(e.target.value)];
            set(next.id);
            change(next.draft || next.content);
            mark(false);
            view(false);
          }}
        >
          {data.modules.map((l) => (
            <option key={l.id} value={l.id}>
              {domains[domain(l.id)]} · {num(l.id)} {l.content.title}
            </option>
          ))}
        </select>
      </label>
      <div className="between">
        <strong>
          {m.published ? "Published" : "Preliminary"}
          {m.draft ? " · Draft available" : ""}
          {dirty ? " · Unsaved" : ""}
        </strong>
        <Link href={"/projects/" + data.project.slug + route(id)}>
          Open manual →
        </Link>
      </div>
      <div className="row bar">
        <button onClick={() => view(!preview)}>
          {preview ? "Back to editor" : "Preview"}
        </button>
        <button onClick={() => save("draft")}>Save draft</button>
        <button className="primary" onClick={() => save("publish")}>
          Save and publish
        </button>
      </div>
      {preview ? (
        <Guide
          key={id}
          data={data}
          run={run}
          moduleData={{ ...m, content: c }}
          preview
        />
      ) : (
        <section className="card">
          <label className="check">
            <input
              type="checkbox"
              checked={c.pdf}
              onChange={(e) => {
                mark(true);
                change({ ...c, pdf: e.target.checked });
              }}
            />
            Attach practice worksheet PDF
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={c.image}
              onChange={(e) => {
                mark(true);
                change({ ...c, image: e.target.checked });
              }}
            />
            Add lake landscape image to handout
          </label>
          <small>
            Use Preview → Veteran handout to inspect local demo assets.
          </small>
          {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
            <label key={k}>
              {fields[k]}
              {["prep", "objectives"].includes(k) && " · One per line"}
              <textarea
                rows={k === "title" ? 1 : 3}
                value={c[k]}
                onChange={(e) => {
                  mark(true);
                  change({ ...c, [k]: e.target.value });
                }}
              />
            </label>
          ))}
        </section>
      )}
    </>
  );
}
