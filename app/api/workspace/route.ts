import { NextRequest, NextResponse } from "next/server";
import { handle, Problem } from "../../../lib/store";
export async function POST(req: NextRequest) {
  try {
    if (process.env.DEMO_ENABLED !== "1")
      throw new Problem(
        "Demo disabled. Set DEMO_ENABLED=1 in .env.local.",
        403,
      );
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length")) > 100000
    )
      throw new Problem("Invalid request.");
    const body = await req.json();
    const result = handle(
      body,
      body.preview
        ? String(body.key || "")
        : req.cookies.get("demo")?.value || "",
    );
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
