import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { handle, Problem } from "../../lib/store";
import App from "../../components/App";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const path = "/" + ((await params).path || []).join("/");
  if (path === "/") redirect("/projects/mobile-monitoring");
  if (path !== "/login" && process.env.DEMO_ENABLED === "1") {
    try {
      handle(
        { action: "read", slug: path.split("/")[2], path },
        (await cookies()).get("demo")?.value || "",
      );
    } catch (e) {
      if (e instanceof Problem && e.status === 401)
        redirect("/login?next=" + encodeURIComponent(path));
      return (
        <main>
          <h1>Access restricted</h1>
          <p>This project or page is unavailable to your current demo role.</p>
          <a href={"/login?next=" + encodeURIComponent(path)}>
            Switch account
          </a>{" "}
          · <a href="/projects">Projects</a>
        </main>
      );
    }
  }
  return <App />;
}
