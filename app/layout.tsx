import "./style.css";
export const metadata = { title: "Mobile Monitoring | Peer coaching demo" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
