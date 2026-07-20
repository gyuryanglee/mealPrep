import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./personal.css";

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const image = `${protocol}://${host}/og-home-flow.png`;
  return {
    title: "밀프랩 — 잘 먹고, 잘 사는 대학생활",
    description: "식비와 영양을 한 번에 관리하는 대학생 밀프랩 대시보드",
    openGraph: { title: "밀프랩", description: "오늘 먹은 만큼, 정확하게 기록", images: [image] },
    twitter: { card: "summary_large_image", title: "밀프랩", description: "오늘 먹은 만큼, 정확하게 기록", images: [image] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
