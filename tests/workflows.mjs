import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const folder = mkdtempSync(join(tmpdir(), "coaching-"));
process.env.DEMO_DB = join(folder, "test.sqlite");
const file = join(folder, "store.mjs");
await build({
  entryPoints: ["lib/store.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: file,
});
const { handle } = await import(file);
const slug = "mobile-monitoring",
  path = "/projects/" + slug;
const keys = [0, 1, 2, 3, 4].map(
  (user) => handle({ action: "login", user }, "").key,
);
function call(i, body = {}, fn = handle) {
  return fn({ slug, path, action: "read", ...body }, keys[i]);
}
const entry = {
  action: "session",
  study: "MM-1155",
  lesson: 3,
  date: "2026-12-26",
  status: "Draft",
};
test("All 57 modules have distinct practice and complete content", () => {
  const list = call(0).modules;
  assert.equal(list.length, 57);
  assert.equal(new Set(list.map((m) => m.content.exercise)).size, 57);
  for (const m of list)
    for (const v of Object.values(m.content))
      assert.ok(typeof v === "boolean" || v?.trim());
});
test("Role and project separation", () => {
  assert.throws(() => handle({ action: "read", path, slug }, ""), /Sign in/);
  for (const sub of ["/admin/modules", "/admin/members", "/reports"])
    assert.throws(() => call(0, { path: path + sub }), /access/);
  assert.throws(
    () => call(0, { slug: "harbor", path: "/projects/harbor" }),
    /unavailable/,
  );
  assert.throws(() => call(0, { action: "publish", lesson: 3 }), /access/);
  assert.throws(() => call(2, entry), /access/);
  assert.equal(call(3).records.length, 0);
  assert.equal(
    call(2, { slug: "harbor", path: "/projects/harbor" }).modules.length,
    0,
  );
});
test("Coach saves only allowed fields, resumes one draft and updates report", () => {
  const before = call(2).records.length;
  call(0, { ...entry, coach: 1, goal: "not saved", step: 3 });
  const draft = call(0).records[0];
  assert.equal(draft.step, 3);
  assert.equal(call(2).records[0].step, null);
  assert.equal(draft.coach, 0);
  assert.equal(draft.goal, undefined);
  assert.throws(() => call(0, entry), /Duplicate/);
  assert.throws(() => call(1, { ...entry, id: draft.id }), /closed/);
  assert.ok(!call(1).records.find((r) => r.id === draft.id));
  call(0, { ...entry, id: draft.id, status: "Completed" });
  assert.throws(() => call(0, { ...entry, id: draft.id }), /closed/);
  assert.equal(call(2).records.length, before + 1);
  assert.equal(call(2).records[0].status, "Completed");
});
test("Unpublished revisions are private and publication updates the investigator view", () => {
  const original = call(2).modules[3].content;
  const edit = { lesson: 3, content: { ...original, title: "Changed" } };
  call(3, { ...edit, action: "draft" });
  assert.equal(call(2).modules[3].content.title, original.title);
  assert.equal(call(2).modules[3].draft, null);
  call(3, { ...edit, action: "publish" });
  assert.equal(call(2).modules[3].content.title, "Changed");
  assert.equal(call(3).modules[3].liveVersion, 3);
  assert.equal(call(3).modules[3].revisions.length, 3);
  assert.deepEqual(call(0).modules[3].revisions, []);
  assert.throws(
    () => call(3, { ...edit, action: "draft", version: 2 }),
    /Another editor/,
  );
});
test("Unpublished review copies and uploads are private until published", () => {
  const content = call(3).modules[9].content;
  const upload = {
    action: "upload",
    lesson: 9,
    kind: "pdf",
    bytes: new Uint8Array([1, 2, 3]),
  };
  assert.throws(() => call(0, upload), /access/);
  const { file } = call(3, upload);
  const request = { action: "asset", lesson: 9, file };
  const draft = {
    lesson: 9,
    content: { ...content, title: "Revised title", pdfFile: file },
  };
  call(3, { action: "draft", ...draft });
  assert.equal(call(0).modules[9].content.title, content.title);
  assert.throws(() => call(0, request), /access/);
  assert.throws(() => call(3, { ...request, lesson: 10 }), /unavailable/);
  call(3, { action: "publish", ...draft });
  assert.equal(call(0, request).payload, "AQID");
  assert.throws(() => call(2, { ...request, slug: "harbor" }), /module/);
});
test("Admin assigns and removes membership", () => {
  call(4, { action: "create", name: "Sample Project" });
  const target = { slug: "sample-project", path: "/projects/sample-project" };
  call(4, { ...target, action: "member", user: 0, role: "Investigator" });
  assert.equal(call(0, target).project.role, "Investigator");
  call(4, { ...target, action: "member", user: 0, role: "Unassigned" });
  assert.throws(() => call(0, target), /unavailable/);
});
test("Database survives reopen and reset reseeds", async () => {
  const reopened = await import(file + "?again");
  assert.equal(call(2, {}, reopened.handle).records.length, 17);
  execFileSync(process.execPath, ["scripts/reset.mjs"]);
  const fresh = await import(file + "?fresh");
  keys[2] = fresh.handle({ action: "login", user: 2 }, "").key;
  assert.equal(call(2, {}, fresh.handle).records.length, 16);
  rmSync(folder, { force: true, recursive: true });
});
