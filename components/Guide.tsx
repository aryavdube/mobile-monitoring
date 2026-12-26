import { useState } from "react";
import { Eye, Hand, Ear, Printer, ArrowRight } from "lucide-react";
import {
  Workspace,
  Activity,
  Action,
  ModuleData,
  domain,
  domains,
  route,
  slugs,
  num,
  stages,
  Lesson,
  ids,
} from "../lib/model";
import { Link } from "./App";
import { PdfButton, Photo } from "./Media";
import { ask, useGuard } from "./guard";
import { breathing, questions } from "../lib/handout";
import Landscape from "./Landscape";
function Senses() {
  return (
    <div className="grid senses">
      {[Eye, Hand, Ear].map((Icon, i) => (
        <div key={i}>
          <Icon />
          <h2>
            {3 - i} · {["See", "Feel", "Hear"][i]}
          </h2>
          {
            [
              "Objects around you",
              "Feet, chair or clothing",
              "A sound near or far",
            ][i]
          }
        </div>
      ))}
    </div>
  );
}
function Trend({ index }: { index: number }) {
  const values = [
    [72, 74, 71, 78, 75, 73, 72],
    [7, 6, 7, 5, 6, 7, 8],
    [3100, 4200, 3700, 5100, 4800, 3900, 4400],
  ][index];
  const low = Math.min(...values),
    high = Math.max(...values);
  const y = (n: number) => 125 - (90 * (n - low)) / (high - low);
  const points = values.map((v, i) => [30 + 85 * i, y(v)]);
  return (
    <figure>
      <strong>
        {
          [
            "Resting heart rate (bpm)",
            "Estimated sleep (hours)",
            "Steps per day",
          ][index]
        }
      </strong>
      <small>Dec 14–20, 2026 · Fictional estimates</small>
      <svg
        viewBox="0 0 570 170"
        role="img"
        aria-label={"Daily values " + values.join(", ")}
      >
        {[35, 80, 125].map((v) => (
          <path
            key={v}
            d={"M20 " + v + "h530"}
            stroke="#dae5e1"
            strokeDasharray="4 4"
          />
        ))}
        <polygon
          points={"30,137 " + points.join(" ") + " 540,137"}
          fill="#dbefea"
        />
        <polyline
          points={points.join(" ")}
          stroke="#16716b"
          fill="none"
          strokeWidth="3"
        />
        {points.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="5" fill="#14746f" stroke="white" />
            <text x={x} y={y - 12}>
              {values[i]}
            </text>
            <text x={x} y="158">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        Estimates ranged from {low} to {high},{" "}
        {index === 1 ? "lowest" : "highest"} on Thursday. Illustrative only, not
        diagnostic. No device can determine how someone feels or replace their
        experience.
      </figcaption>
    </figure>
  );
}
function GuidedSenses() {
  const [focus, set] = useState(0);
  return (
    <>
      <Senses />
      <div className="note" aria-live="polite">
        <h3>
          {
            [
              "Notice three things you can see.",
              "Notice two things you can feel.",
              "Listen for one sound.",
              "Pause and notice how you feel.",
            ][focus]
          }
        </h3>
        <p>
          {
            [
              "Look around and name three objects, silently or aloud.",
              "You might notice your feet on the floor or the fabric of a sleeve.",
              "It can be nearby or in the distance.",
              "There is no right or wrong way to feel.",
            ][focus]
          }
        </p>
        <div className="row">
          {focus > 0 && (
            <button onClick={() => set(focus - 1)}>Previous prompt</button>
          )}
          <button onClick={() => set((focus + 1) % 4)}>
            {focus === 3 ? "Start again" : "Next prompt"}
          </button>
        </div>
      </div>
    </>
  );
}
function GuidedActivity({ exercise }: { exercise: string }) {
  const parts = exercise.split(/(?<=[.?])\s+/);
  const [index, advance] = useState(0);
  return (
    <section className="note" aria-live="polite">
      <div className="cap">
        Optional activity · {index + 1} of {parts.length}
      </div>
      <p>{parts[index]}</p>
      {parts.length > 1 && (
        <div className="row">
          <button disabled={!index} onClick={() => advance(index - 1)}>
            Previous prompt
          </button>
          <button onClick={() => advance((index + 1) % parts.length)}>
            {index === parts.length - 1 ? "Start again" : "Next prompt"}
          </button>
        </div>
      )}
      <small>
        Pause whenever you wish. It’s fine to just discuss the idea.
      </small>
    </section>
  );
}
function Practice({
  c,
  flag,
  choice,
  pick,
}: {
  c: Lesson;
  flag: boolean;
  choice: string;
  pick: (s: string) => void;
}) {
  return (
    <>
      <div className="row">
        {[
          flag ? "3-2-1 grounding" : "Try the activity",
          ...(flag ? ["Comfortable breathing"] : []),
          "Talk it through",
          "Skip practice",
        ].map((v) => (
          <button key={v} aria-pressed={choice === v} onClick={() => pick(v)}>
            {v}
          </button>
        ))}
      </div>
      {choice === "Try the activity" ? (
        <GuidedActivity exercise={c.exercise} />
      ) : choice === "Comfortable breathing" ? (
        <p className="note">{breathing}</p>
      ) : choice === "Skip practice" ? (
        <p>Respect the choice to skip. Move on without asking for a reason.</p>
      ) : choice === "Talk it through" ? (
        <p>
          Discuss the options without practicing. What would feel most
          comfortable?
        </p>
      ) : (
        <>
          <p>{c.exercise}</p>
          {flag && (choice ? <GuidedSenses /> : <Senses />)}
        </>
      )}
    </>
  );
}
function Handout({
  c,
  flag,
  slug,
  lesson,
}: {
  c: Lesson;
  flag: boolean;
  slug: string;
  lesson: number;
}) {
  return (
    <article className="card handout">
      <div className="handhead">
        Veteran wellness / Take-home guide{" "}
        <small>Proposed material · Stakeholder review</small>
      </div>
      <div className="between">
        <h2>{flag ? "A Moment to Reset" : c.title}</h2>
        <div className="row">
          <PdfButton c={c} slug={slug} lesson={lesson} />
          <button onClick={() => window.print()}>
            <Printer size={16} /> Print handout
          </button>
        </div>
      </div>
      <p className="copy">{c.handout}</p>
      {flag && (
        <>
          <h3>Comfortable breathing</h3>
          <p>{breathing}</p>
          <h3>Grounding with your senses</h3>
          <p>{c.exercise}</p>
          <Senses />
        </>
      )}
      {c.imageFile && <Photo slug={slug} lesson={lesson} c={c} />}
      {c.image && (
        <div
          className="scene sample"
          role="img"
          aria-label="Pine trees and mountain ridges surrounding a lake at sunset"
        >
          <Landscape />
        </div>
      )}
      <h2>My practice plan</h2>
      <small>Optional · For printing only. Nothing here is saved.</small>
      {questions.map((t) => (
        <label key={t}>
          {t}
          <input autoComplete="off" />
        </label>
      ))}
      <p>
        Notice what works for you. Stop if uncomfortable and share what you
        discover with your coach.
      </p>
      {c.pdf && <PdfButton c={c} slug={slug} lesson={lesson} worksheet />}{" "}
    </article>
  );
}
type Props = {
  moduleData: ModuleData;
  data: Workspace;
  run: Action;
  draft?: Activity;
  preview?: boolean;
  studyId?: string;
};
export default function Guide({
  moduleData,
  data,
  run,
  draft,
  preview,
  studyId,
}: Props) {
  const { id, content: c, published } = moduleData,
    flag = id === 3,
    d = domain(id),
    base = "/projects/" + data.project.slug;
  const [step, set] = useState(draft?.step || 0),
    [hand, switchTab] = useState(false),
    [choice, pick] = useState(""),
    [goal, write] = useState(""),
    [confidence, rate] = useState("");
  const coach = !preview && data.project.role === "Coach";
  const [study, select] = useState(
      draft?.study || (studyId && ids.includes(studyId) ? studyId : ""),
    ),
    [date, day] = useState(
      draft?.date ||
        new Intl.DateTimeFormat("sv-SE", {
          timeZone: "America/Los_Angeles",
        }).format(new Date()),
    ),
    [dirty, mark] = useState(false),
    [saving, wait] = useState(false),
    [alert, note] = useState("");
  useGuard(!preview && dirty && (coach || hand));
  async function save(status: string) {
    if (!study || !date) {
      window.scrollTo(0, 0);
      note("Choose a fictional study ID and a session date before saving.");
      return;
    }
    if (saving) return;
    if (
      (choice || goal || confidence) &&
      !(await ask(
        "Save activity and leave this guide? Practice, confidence and goal text are temporary and will be cleared.",
      ))
    )
      return;
    wait(true);
    const ok = await run(
      {
        action: "session",
        id: draft?.id,
        study,
        date,
        lesson: id,
        status,
        step,
      },
      base + "/sessions?saved=" + encodeURIComponent(study + " · " + status),
    );
    if (!ok) wait(false);
  }
  function move(i: number) {
    if (coach) mark(true);
    set(i);
    requestAnimationFrame(() =>
      document.querySelector(".stepbar")?.scrollIntoView({ block: "start" }),
    );
  }
  return (
    <section
      className={"guide " + (hand ? "printing" : "")}
      onChangeCapture={() => mark(true)}
    >
      <div className="noprint">
        {!preview && (
          <Link href={base + "/manuals/" + slugs[d]}>← {domains[d]}</Link>
        )}
        <h1>{c.title}</h1>
        <p>
          Module {num(id)} of 19 {flag ? " · 25–35 minutes" : ""} ·{" "}
          {preview ? "Preview" : published ? "Published in demo" : "Draft"} ·
          Stakeholder review
        </p>
        {coach && !hand && (
          <div className="sessionmeta">
            <label>
              Study ID
              <select
                disabled={!!draft}
                value={study}
                onChange={(e) => {
                  select(e.target.value);
                  note("");
                }}
              >
                <option value="">Choose ID</option>
                {ids.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
            <label>
              Session date
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  day(e.target.value);
                  note("");
                }}
              />
            </label>
            <small>
              {dirty
                ? "Unsaved session"
                : draft
                  ? "Saved draft · Step " + ((draft.step || 0) + 1)
                  : "New session"}
            </small>
            <button disabled={saving} onClick={() => save("Draft")}>
              Save draft & exit
            </button>
          </div>
        )}
        {!hand && alert && (
          <p role="alert" className="validation">
            {alert}
          </p>
        )}
        <div className="tabs">
          <button aria-pressed={!hand} onClick={() => switchTab(false)}>
            Coach guide
          </button>
          <button aria-pressed={hand} onClick={() => switchTab(true)}>
            Veteran handout
          </button>
        </div>
      </div>
      <div hidden={!hand}>
        <Handout c={c} flag={flag} slug={data.project.slug} lesson={id} />
      </div>
      <div hidden={hand}>
        <div className="stepbar">
          <span>Step {step + 1} of 6</span>
          <progress value={step + 1} max={6} aria-label="Session progress" />
          <button disabled={!step} onClick={() => move(step - 1)}>
            Previous
          </button>
          {step < 5 ? (
            <button className="primary" onClick={() => move(step + 1)}>
              Next step <ArrowRight size={15} />
            </button>
          ) : coach ? (
            <button
              disabled={saving}
              className="primary"
              onClick={() => save("Completed")}
            >
              Complete session
            </button>
          ) : (
            <span>Wrap-up</span>
          )}
        </div>
        <div className="reading">
          <nav aria-label="Session steps">
            {stages.map((s, i) => (
              <button
                key={s}
                aria-current={step === i ? "step" : undefined}
                onClick={() => move(i)}
              >
                <span>{i + 1}</span>
                {s}
              </button>
            ))}
          </nav>
          <article className="card">
            <div className="cap">
              {
                [
                  "Opening conversation",
                  "Shared observation",
                  "Optional practice",
                  "Reflection",
                  "Planning",
                  "Closing conversation",
                ][step]
              }{" "}
              {flag &&
                " · " + ["4–5", "3–5", "5", "4–6", "5", "3–4"][step] + " min"}
            </div>
            <h2>{stages[step]}</h2>
            <div hidden={step !== 0}>
              <p>{c.description}</p>
              <details>
                <summary>Learning objectives</summary>
                <ul>
                  {c.objectives.split("\n").map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </details>
              <details>
                <summary>Prepare before the call</summary>
                {c.prep.split("\n").map((t, i) => (
                  <label className="check" key={i}>
                    <input type="checkbox" />
                    {t}
                  </label>
                ))}
              </details>
              <p>
                Ask permission, listen reflectively and affirm effort. Practice
                and goals are always optional.
              </p>
            </div>
            {step === 1 && (
              <>
                <p>{c.monitor}</p>
                <Trend index={d} />
              </>
            )}
            {step === 2 && <p>{c.intro}</p>}
            {step < 5 && (
              <blockquote>
                <span className="cap">Say aloud · Suggested language</span>“
                {
                  [
                    c.check,
                    c.question,
                    c.invite,
                    choice === "Skip practice"
                      ? "What, if anything, would you like to take away from our conversation?"
                      : c.debrief,
                    c.goal,
                  ][step]
                }
                ”
              </blockquote>
            )}
            {step === 2 && (
              <Practice
                c={c}
                flag={flag}
                choice={choice}
                pick={(value) => {
                  mark(true);
                  pick(value);
                }}
              />
            )}
            {step === 3 && (
              <p>
                {choice === "Skip practice"
                  ? "If practice was skipped, ask what they prefer instead."
                  : "Reflect back what you heard without expecting a particular result. Stop or adapt if uncomfortable."}
              </p>
            )}
            {step === 4 && (
              <>
                <p>Example · {c.example}</p>
                <label>
                  Optional goal · fictional examples only
                  <textarea
                    value={goal}
                    onChange={(e) => write(e.target.value)}
                    maxLength={400}
                  />
                </label>
                <label>
                  Confidence (optional)
                  <select
                    value={confidence}
                    onChange={(e) => rate(e.target.value)}
                  >
                    <option value="">Not discussed</option>
                    {Array.from({ length: 11 }, (_, i) => (
                      <option key={i}>{i} / 10</option>
                    ))}
                  </select>
                </label>
                <small>
                  Temporary only. Leaving or refreshing clears these entries.
                </small>
              </>
            )}
            {step === 5 && (
              <>
                <p>{c.wrap}</p>
                <div className="note">
                  <h3>Session summary</h3>
                  <p>Practice · {choice || "No selection"}</p>
                  <p>Goal · {goal || "No goal entered"}</p>Confidence ·{" "}
                  {confidence || "Not discussed"}
                  <small>These responses will not be saved.</small>
                </div>
                {coach ? (
                  <section className="finish">
                    <h3>Record activity</h3>
                    <p>
                      {study || "Select study ID above"} · {date} · {num(id)}{" "}
                      {c.title}
                    </p>
                    <small>
                      Only the activity record is saved. Use the approved study
                      system for documentation.
                    </small>
                    <div className="row">
                      <button disabled={saving} onClick={() => save("Draft")}>
                        Save draft & exit
                      </button>
                      <button
                        disabled={saving}
                        onClick={() => save("Not completed")}
                      >
                        Mark not completed
                      </button>
                      <button
                        className="primary"
                        disabled={saving}
                        onClick={() => save("Completed")}
                      >
                        Complete session
                      </button>
                    </div>
                  </section>
                ) : (
                  <p>Only a coach can save activity.</p>
                )}
              </>
            )}
            <div className="safety">
              <strong>Coach only · Scope and safety</strong>
              <p>{c.safety}</p>
            </div>
          </article>
        </div>
      </div>
      {!preview && (
        <div className="between noprint">
          {id % 19 > 0 && (
            <Link href={base + route(id - 1)}>← Previous module</Link>
          )}
          {id % 19 < 18 && (
            <Link href={base + route(id + 1)}>Next module →</Link>
          )}
        </div>
      )}
    </section>
  );
}
