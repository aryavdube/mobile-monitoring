import { NextRequest, NextResponse } from "next/server";
import { handle, Problem } from "../../../lib/store";
import { PDFDocument, PDFDict } from "pdf-lib";
import sharp from "sharp";
async function validate(kind: unknown, encoded: unknown) {
  if (typeof encoded !== "string" || encoded.length > 2800000)
    throw new Problem("Choose a file under 2 MB.");
  const bytes = Buffer.from(encoded, "base64");
  if (!bytes.length || bytes.length > 2097152)
    throw new Problem("Files must be between 1 byte and 2 MB.");
  try {
    if (kind === "pdf" && bytes.subarray(0, 5).toString() === "%PDF-") {
      const doc = await PDFDocument.load(bytes, { throwOnInvalidObject: true });
      if (doc.getPageCount() < 1 || doc.getPageCount() > 12) throw Error();
      for (const [, obj] of doc.context.enumerateIndirectObjects()) {
        if (
          obj instanceof PDFDict &&
          obj
            .keys()
            .some((k) =>
              [
                "/JS",
                "/JavaScript",
                "/OpenAction",
                "/AA",
                "/EmbeddedFiles",
                "/Launch",
                "/XFA",
              ].includes(k.toString()),
            )
        )
          throw Error();
      }
      return bytes;
    }
    if (kind === "image") {
      const image = sharp(bytes, { limitInputPixels: 12000000 });
      const meta = await image.metadata();
      if (meta.format === "png" || meta.format === "jpeg")
        return await image
          .rotate()
          .resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
          .jpeg()
          .toBuffer();
    }
  } catch {
    throw new Problem(
      "Use a readable JPEG, PNG or unencrypted, static PDF of 1–12 pages.",
    );
  }
  throw new Problem("The file content does not match the selected type.");
}
export async function POST(req: NextRequest) {
  try {
    if (process.env.DEMO_ENABLED !== "1")
      throw new Problem(
        "Demo disabled. Set DEMO_ENABLED=1 in .env.local.",
        403,
      );
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length")) > 2900000
    )
      throw new Problem("Invalid request.");
    const raw = await req.text();
    if (raw.length > 2900000) throw new Problem("Request too large.");
    const body = JSON.parse(raw);
    const token = body.preview
      ? String(body.key || "")
      : req.cookies.get("demo")?.value || "";
    if (body.action === "upload") {
      handle(
        {
          action: "read",
          slug: body.slug,
          path: "/projects/" + body.slug + "/admin/modules",
        },
        token,
      );
      body.bytes = await validate(body.kind, body.payload);
    }
    const result = handle(body, token);
    const key = "key" in result ? result.key : "";
    const response = NextResponse.json(key && !body.preview ? {} : result, {
      headers: { "Cache-Control": "no-store" },
    });
    if (!body.preview && (key || body.action === "logout"))
      response.cookies.set("demo", key || "", {
        httpOnly: true,
        sameSite: "lax",
        maxAge: key ? 28800 : 0,
        path: "/",
      });
    return response;
  } catch (e) {
    return NextResponse.json(
      {
        error: e instanceof Problem ? e.message : "Unable to process request.",
      },
      { status: e instanceof Problem ? e.status : 400 },
    );
  }
}
