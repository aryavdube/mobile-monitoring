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
import { Directory } from "./Library";
import { Upload } from "./Media";
import { ask, useGuard } from "./guard";
import type { Lesson } from "../lib/model";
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
            onSubmit={async (e) => {
              e.preventDefault();
              const value = new FormData(e.currentTarget).get("role");
              if (value === role) return;
              if (
                role !== "Unassigned" &&
                !(await ask(
                  "Replace " +
                    name +
                    "’s " +
                    role +
                    " assignment with " +
                    value +
                    "?",
                ))
              )
                return;
              run({
                action: "member",
                user,
                role: value,
              });
            }}
          >
            <strong>{name}</strong>
            <label>
              Current role · {role}
              <select
                aria-label={"Role for " + name}
                name="role"
                defaultValue={role}
              >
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
const groups: [string, (keyof typeof fields)[]][] = [
  ["Overview", ["title", "description", "objectives", "prep"]],
  ["Conversation", ["check", "monitor", "question"]],
  ["Practice", ["intro", "invite", "exercise", "debrief"]],
  ["Plan & safety", ["goal", "example", "wrap", "safety"]],
  ["Veteran handout", ["handout"]],
  ["Media", []],
  ["History", []],
];
export function Editor({
  data,
  run,
  selected,
}: Props & { selected: string | null }) {
  if (selected === null || !data.modules[Number(selected)])
    return <Directory data={data} index={-1} editor />;
  return <Edit data={data} run={run} id={Number(selected)} />;
}
function Edit({ data, run, id }: Props & { id: number }) {
  const m = data.modules[id],
    slug = data.project.slug;
  const [c, set] = useState(m.draft || m.content),
    [group, choose] = useState(0),
    [preview, view] = useState(false),
    [dirty, mark] = useState(false),
    [notice, notify] = useState(""),
    [pending, wait] = useState(false);
  const version = m.revisions[0]?.version || 1;
  useGuard(dirty);
  function change(patch: Partial<Lesson>) {
    set((old) => ({ ...old, ...patch }));
    mark(true);
    notify("");
  }
  async function save(action: string) {
    for (const [index, [, keys]] of groups.entries()) {
      const missing = keys.find((k) => !c[k].trim() || c[k].length > 4000);
      if (missing) {
        choose(index);
        view(false);
        notify("Complete " + fields[missing] + " using 1–4,000 characters.");
        return;
      }
    }
    if (c.imageFile && !c.imageAlt?.trim()) {
      choose(5);
      view(false);
      notify("Add an image description before saving.");
      return;
    }
    if (
      action === "publish" &&
      !(await ask(
        "Publish this edition to all demo members? It will replace the current manual entry.",
      ))
    )
      return;
    wait(true);
    if (await run({ action, lesson: id, content: c, version })) mark(false);
    wait(false);
  }
  return (
    <>
      <Link href={"/projects/" + slug + "/admin/modules"}>
        ← Module catalog
      </Link>
      <div className="between">
        <div>
          <div className="cap">
            {domains[domain(id)]} · Module {num(id)}
          </div>
          <h1>{m.content.title}</h1>
        </div>
        <Link href={"/projects/" + slug + route(id)}>Open manual ↗</Link>
      </div>
      <div className="bar">
        <span>
          {m.published ? "Live v" + m.liveVersion : "Preliminary edition"}
          {m.draft ? " · Draft v" + version : ""}{" "}
          {dirty && " · Unsaved changes"}
        </span>
        <button onClick={() => view(!preview)}>
          {preview ? "Back to editor" : "Preview"}
        </button>
        <button disabled={pending} onClick={() => save("draft")}>
          Save draft
        </button>
        <button
          disabled={pending}
          className="primary"
          onClick={() => save("publish")}
        >
          Publish edition
        </button>
      </div>
      {notice && (
        <p role="alert" className="validation">
          {notice}
        </p>
      )}
      {preview ? (
        <Guide
          data={data}
          run={run}
          moduleData={{ ...m, content: c }}
          preview
        />
      ) : (
        <div className="editLayout">
          <nav aria-label="Editor sections">
            {groups.map(([name], i) => (
              <button
                key={i}
                aria-current={group === i ? "page" : undefined}
                onClick={() => choose(i)}
              >
                {name}
              </button>
            ))}
          </nav>
          <section>
            <h2>{groups[group][0]}</h2>
            {group === 4 && (
              <p>
                This section is visible to Veterans. Leave out staff
                instructions and participant details. The PDF and print preview
                use this text unless you replace the PDF.
              </p>
            )}
            {groups[group][1].map((k) => (
              <label key={k}>
                {fields[k]}
                {["prep", "objectives"].includes(k) && " · One per line"}
                <textarea
                  required
                  disabled={pending}
                  maxLength={4000}
                  rows={k === "title" ? 1 : k === "handout" ? 7 : 4}
                  value={c[k]}
                  onChange={(e) => change({ [k]: e.target.value })}
                />
              </label>
            ))}
            {group === 5 && (
              <>
                <p>
                  Fictional materials only. Uploaded files stay in this project.
                  Attaching a PDF replaces the generated PDF, not the readable
                  web text. Save a draft or publish to retain the link.
                </p>
                <Upload
                  slug={slug}
                  lesson={id}
                  c={c}
                  kind="pdf"
                  change={change}
                />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={c.pdf}
                    onChange={(e) => change({ pdf: e.target.checked })}
                  />
                  Include the original practice worksheet as a second PDF
                </label>
                <Upload
                  slug={slug}
                  lesson={id}
                  c={c}
                  kind="image"
                  change={change}
                />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={c.image}
                    onChange={(e) => change({ image: e.target.checked })}
                  />
                  Include the lake illustration on the web handout
                </label>
              </>
            )}
            {group === 6 && (
              <>
                <p>
                  Load a saved edition into the editor to review or republish
                  it. No live content changes until you publish.
                </p>
                {!m.revisions.length && (
                  <p>Version 1 · Original edition. No subsequent edits.</p>
                )}
                {m.revisions.map((r) => (
                  <div className="line" key={r.version}>
                    <span>
                      v{r.version} · {r.state}
                      {m.liveVersion === r.version ? " · Live" : ""}
                      <small>
                        {r.date
                          ? staff[r.editor] +
                            " · " +
                            new Date(r.date).toLocaleString()
                          : "Original edition"}
                      </small>
                      {r.content.title}
                    </span>
                    <button
                      onClick={async () => {
                        if (
                          !dirty ||
                          (await ask(
                            "Replace unsaved edits with this version?",
                          ))
                        ) {
                          change(r.content);
                          choose(0);
                        }
                      }}
                    >
                      Load v{r.version}
                    </button>
                  </div>
                ))}
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
