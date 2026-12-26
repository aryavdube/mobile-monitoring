import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import {
  domains,
  domain,
  ids,
  Workspace,
  route,
  num,
  ModuleData,
  slugs,
} from "../lib/model";
import { Link } from "./App";
export function Launch({ data }: { data: Workspace }) {
  const { modules, records } = data;
  const [study, choose] = useState(
    records.find((r) => r.status === "Draft")?.study || ids[0],
  );
  const [custom, set] = useState<number>();
  const past = records.filter((r) => r.study === study);
  const recent = past.find((r) => r.status === "Completed");
  const open = past.find((r) => r.status === "Draft");
  const id =
    custom ??
    open?.lesson ??
    (recent ? recent.lesson + (recent.lesson % 19 === 18 ? 0 : 1) : 0);
  const draft = past.find((r) => r.status === "Draft" && r.lesson === id);
  const path =
    "/projects/" +
    data.project.slug +
    route(id) +
    (draft ? "?draft=" + draft.id : "?study=" + study);
  return (
    <section className="launch">
      <div className="between">
        <h2>Coaching session</h2>
        <small>
          {draft
            ? "Draft · " +
              draft.date +
              " · Step " +
              ((draft.step || 0) + 1) +
              " of 6"
            : recent
              ? "Last completed · " +
                num(recent.lesson) +
                " " +
                modules[recent.lesson].content.title
              : "No previous sessions for this ID"}
        </small>
      </div>
      <div className="choices">
        <label>
          Study ID
          <select
            value={study}
            onChange={(e) => {
              choose(e.target.value);
              set(undefined);
            }}
          >
            {ids.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Manual
          <select
            value={domain(id)}
            onChange={(e) => {
              const d = +e.target.value;
              set(
                past.find((a) => a.status === "Draft" && domain(a.lesson) === d)
                  ?.lesson ?? d * 19,
              );
            }}
          >
            {domains.map((v, i) => (
              <option key={i} value={i}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Module
          <select value={id} onChange={(e) => set(+e.target.value)}>
            {modules
              .filter((m) => domain(m.id) === domain(id))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {num(m.id)} · {m.content.title}
                </option>
              ))}
          </select>
        </label>
        <Link className="primary" href={path}>
          {draft ? "Resume session" : "Start session"} <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}
export function Directory({
  data,
  index,
  editor = false,
}: {
  data: Workspace;
  index: number;
  editor?: boolean;
}) {
  const [q, search] = useState(""),
    [area, choose] = useState(index),
    [status, filter] = useState(""),
    [order, sort] = useState("sequence");
  const base = "/projects/" + data.project.slug;
  function title(m: ModuleData) {
    return editor && m.draft ? m.draft.title : m.content.title;
  }
  const rows = data.modules.filter(
    (m) =>
      (area === -1 || domain(m.id) === area) &&
      (!status ||
        (status === "Published"
          ? m.published
          : editor
            ? m.draft
            : !m.published)) &&
      (
        num(m.id) +
        " " +
        title(m) +
        " " +
        domains[domain(m.id)] +
        " " +
        m.content.description
      )
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (order === "edited")
    rows.sort((a, b) =>
      (b.revisions[0]?.date || "").localeCompare(a.revisions[0]?.date || ""),
    );
  if (order === "title") rows.sort((a, b) => title(a).localeCompare(title(b)));
  return (
    <section>
      <h1>
        {editor
          ? "Module catalog"
          : index < 0
            ? "Manual library"
            : domains[index]}
      </h1>
      <p>
        {editor
          ? "Manage review drafts and published editions."
          : "Preliminary curriculum for stakeholder review. Each module includes a coach guide and a printable handout."}
      </p>
      {!editor && (
        <nav className="tabs">
          <Link className={index < 0 ? "active" : ""} href={base + "/manuals"}>
            All manuals
          </Link>
          {domains.map((name, i) => (
            <Link
              key={i}
              className={i === index ? "active" : ""}
              href={base + "/manuals/" + slugs[i]}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}
      <div className="filters">
        <label>
          Search modules
          <input
            type="search"
            placeholder="Title, topic or number"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {editor && (
          <label>
            Domain
            <select value={area} onChange={(e) => choose(+e.target.value)}>
              <option value={-1}>All domains</option>
              {domains.map((v, i) => (
                <option key={i} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Publication
          <select value={status} onChange={(e) => filter(e.target.value)}>
            <option value="">All states</option>
            <option>Published</option>
            <option>Draft</option>
          </select>
        </label>
        <label>
          Sort by
          <select value={order} onChange={(e) => sort(e.target.value)}>
            <option value="sequence">Sequence</option>
            <option value="title">Title</option>
            {editor && <option value="edited">Last edited</option>}
          </select>
        </label>
        <button
          onClick={() => {
            search("");
            choose(index);
            filter("");
            sort("sequence");
          }}
        >
          Reset
        </button>
      </div>
      <div className="cap">{rows.length} modules</div>
      {!rows.length ? (
        <p role="status">
          No matching modules. Reset filters to see the full list.
        </p>
      ) : (
        <div className="table">
          <table className="catalog">
            <thead>
              <tr>
                <th>No.</th>
                <th>Module title</th>
                <th>Domain</th>
                <th>Publication</th>
                {editor && <th>Last edited</th>}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const href =
                  base +
                  (editor ? "/admin/modules?module=" + m.id : route(m.id));
                return (
                  <tr key={m.id}>
                    <td>{num(m.id)}</td>
                    <td>
                      <Link href={href}>{title(m)}</Link>
                      {[6, 12, 18].includes(m.id % 19) && (
                        <span className="review">Review</span>
                      )}
                      {!editor && <small>{m.content.description}</small>}
                    </td>
                    <td>{domains[domain(m.id)]}</td>
                    <td>
                      {m.published ? "Published" : "Draft"}
                      {editor && m.published && m.draft && (
                        <small>New draft</small>
                      )}
                    </td>
                    {editor && (
                      <td>
                        {m.revisions[0]?.date?.slice(0, 10) || "Original"}
                      </td>
                    )}
                    <td>
                      <Link href={href}>
                        {editor ? "Edit" : "Open"} <ArrowUpRight size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
