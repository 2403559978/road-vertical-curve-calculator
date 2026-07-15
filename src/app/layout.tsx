import type { Metadata } from "next";
import "./globals.css";

export function generateMetadata(): Metadata {
  const [owner, repository] = process.env.GITHUB_REPOSITORY?.split("/") ?? [];
  const origin =
    process.env.GITHUB_ACTIONS === "true" && owner && repository
      ? `https://${owner}.github.io/${repository}`
      : "https://road-vertical-curve-calculator.stevelee0220.chatgpt.site";
  const title = "道路竖曲线计算器";
  const description = "支持凸形、凹形竖曲线正算与半径反算的道路勘测设计教学计算工具。";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: `${origin}/og.png`, width: 1536, height: 1024, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${origin}/og.png`],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
