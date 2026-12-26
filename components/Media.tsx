import { ask } from "./guard";
import { createPortal } from "react-dom";
import { useEffect, useState, useRef } from "react";
import { Download, FileText, Minus, Plus, X, Printer } from "lucide-react";
import type { Lesson } from "../lib/model";
import { request } from "./App";
import { generateHandout } from "../lib/handout";
type MediaProps = { slug: string; lesson: number; c: Lesson };
async function asset(slug: string, lesson: number, file: string) {
  const data = await request({ action: "asset", slug, lesson, file });
  return Uint8Array.from(atob(data.payload), (c) => c.charCodeAt(0));
}
export function Photo({ slug, lesson, c }: MediaProps) {
  const [src, set] = useState("");
  useEffect(() => {
    let url = "",
      active = true;
    asset(slug, lesson, c.imageFile!)
      .then((bytes) => {
        if (active) {
          url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" }));
          set(url);
        }
      })
      .catch(() => {
        if (active) set("error");
      });
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [slug, lesson, c.imageFile]);
  if (!src || src === "error")
    return <small>{src ? "Image unavailable" : "Loading image…"}</small>;
  return (
    <figure>
      <picture>
        <img src={src} alt={c.imageAlt || ""} />
      </picture>
    </figure>
  );
}
export function PdfButton(props: MediaProps & { worksheet?: boolean }) {
  const [open, show] = useState(false);
  return (
    <>
      <button onClick={() => show(true)}>
        <FileText size={16} />
        {props.worksheet
          ? "Practice worksheet PDF"
          : props.c.pdfFile
            ? "View attached PDF"
            : "View PDF"}
      </button>
      {open && <Viewer {...props} close={() => show(false)} />}
    </>
  );
}
function Viewer({
  slug,
  lesson,
  c,
  worksheet,
  close,
}: MediaProps & { worksheet?: boolean; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pages, set] = useState<string[]>([]),
    [index, move] = useState(0),
    [scale, zoom] = useState(100),
    [download, link] = useState(""),
    [error, fail] = useState(""),
    [total, count] = useState(0);
  useEffect(() => {
    const modal = dialog.current!;
    if (!modal.open) modal.showModal();
    let active = true,
      url = "";
    async function load() {
      const bytes = worksheet
        ? new Uint8Array(
            await (
              await fetch(
                window.demoBase ? "./worksheet.pdf" : "/worksheet.pdf",
              )
            ).arrayBuffer(),
          )
        : c.pdfFile
          ? await asset(slug, lesson, c.pdfFile)
          : await generateHandout(c, lesson === 3);
      if (!active) return;
      url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
      );
      link(url);
      await import("pdfjs-dist/build/pdf.worker.mjs");
      const { getDocument } = await import("pdfjs-dist");
      const doc = await getDocument({
        data: new Uint8Array(bytes),
        isEvalSupported: false,
        useSystemFonts: true,
      }).promise;
      if (active) count(doc.numPages);
      try {
        for (let n = 1; n <= doc.numPages && active; n++) {
          const page = await doc.getPage(n),
            natural = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: Math.min(1240 / natural.width, 1720 / natural.height),
          });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvas, viewport }).promise;
          if (active)
            set((prev) => [...prev, canvas.toDataURL("image/jpeg", 0.94)]);
        }
      } finally {
        await doc.destroy();
      }
    }
    load().catch((e) => {
      if (active)
        fail(
          e.message || "PDF unavailable. Use the printable handout instead.",
        );
    });
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [slug, lesson, c, worksheet]);
  return (
    <>
      {createPortal(
        <section className="printPages" aria-hidden="true">
          {pages.map((src, i) => (
            <picture key={i}>
              <img alt="" src={src} />
            </picture>
          ))}
        </section>,
        document.body,
      )}
      <dialog
        ref={dialog}
        className="pdfbox"
        onClose={close}
        aria-label="PDF handout"
      >
        <div className="between">
          <strong>
            {worksheet ? "Practice worksheet" : "Veteran handout"} · PDF
          </strong>
          <button
            aria-label="Close PDF"
            onClick={() => dialog.current?.close()}
          >
            <X size={17} />
          </button>
        </div>
        <div className="pdfcontrols">
          <button disabled={!index} onClick={() => move(index - 1)}>
            Prev
          </button>
          <span>{total ? index + 1 + " / " + total : "…"}</span>
          <button
            disabled={index + 1 >= pages.length}
            onClick={() => move(index + 1)}
          >
            Next
          </button>
          <button
            aria-label="Zoom out"
            disabled={scale <= 75}
            onClick={() => zoom(scale - 25)}
          >
            <Minus size={15} />
          </button>
          <button onClick={() => zoom(100)}>{scale}%</button>
          <button
            aria-label="Zoom in"
            disabled={scale >= 225}
            onClick={() => zoom(scale + 25)}
          >
            <Plus size={15} />
          </button>
          <button
            disabled={!total || pages.length !== total}
            onClick={() => window.print()}
          >
            <Printer size={15} />
            Print
          </button>
          {download && (
            <a download="practice-handout.pdf" href={download}>
              <Download size={15} /> Save
            </a>
          )}
        </div>
        <div className="viewport" key={index}>
          {error ? (
            <p role="alert">{error}</p>
          ) : !pages.length ? (
            <p role="status">Preparing PDF…</p>
          ) : (
            pages.map((p, i) => (
              <picture key={i} className={i === index ? "current" : ""}>
                <img
                  style={{ width: scale + "%" }}
                  src={p}
                  alt={"Handout page " + (i + 1)}
                />
              </picture>
            ))
          )}
        </div>
      </dialog>
    </>
  );
}
export function Upload({
  slug,
  lesson,
  c,
  kind,
  change,
}: {
  slug: string;
  lesson: number;
  c: Lesson;
  kind: "image" | "pdf";
  change: (patch: Partial<Lesson>) => void;
}) {
  const [state, status] = useState("");
  const key = kind === "pdf" ? "pdfFile" : "imageFile";
  const desc =
    kind === "pdf" ? "PDF · 1–12 pages" : "JPEG or PNG · up to 12 megapixels";
  async function upload(file: File) {
    if (
      file.size > 2097152 ||
      !file.size ||
      !(kind === "pdf"
        ? file.type === "application/pdf"
        : ["image/png", "image/jpeg"].includes(file.type))
    ) {
      status("Choose a " + desc + " file up to 2 MB.");
      return;
    }
    if (c[key] && !(await ask("Replace this attachment in the working copy?")))
      return;
    status("Uploading and validating…");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let raw = "";
      for (let i = 0; i < bytes.length; i += 8192)
        raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
      const result = await request({
        action: "upload",
        slug,
        lesson,
        kind,
        payload: btoa(raw),
      });
      change({ [key]: result.file });
      status("Uploaded · " + file.name + " · Save the module to attach.");
    } catch (e) {
      status((e as Error).message);
    }
  }
  return (
    <section className="upload">
      <label>
        {c[key] ? "Replace" : "Add"} {desc} · 2 MB maximum
        <input
          type="file"
          disabled={state === "Uploading and validating…"}
          accept={kind === "pdf" ? "application/pdf" : "image/png,image/jpeg"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </label>
      <small role="status">{state}</small>
      {c[key] && (
        <>
          {kind === "pdf" ? (
            <PdfButton slug={slug} lesson={lesson} c={c} />
          ) : (
            <>
              <Photo slug={slug} lesson={lesson} c={c} />
              <label>
                Image description
                <input
                  value={c.imageAlt || ""}
                  maxLength={160}
                  onChange={(e) => change({ imageAlt: e.target.value })}
                />
              </label>
            </>
          )}{" "}
          <button
            onClick={async () => {
              if (await ask("Remove this file from the working copy?")) {
                change({ [key]: undefined });
                status("Removed from working copy.");
              }
            }}
          >
            Remove file
          </button>
        </>
      )}
    </section>
  );
}
