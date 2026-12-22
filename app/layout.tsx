import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://courseit.xyz"),
  title: { default: "CourseIt: finish the ten-hour tutorial", template: "%s | CourseIt" },
  description: "Turn a long YouTube video or playlist into a daily course with short lessons, quizzes and a streak.",
};
export const viewport: Viewport = { themeColor: "#c5cbd1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
