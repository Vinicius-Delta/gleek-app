import type { Metadata, Viewport } from "next";
import { Lilita_One, Poppins } from "next/font/google";
import { ListenProvider } from "@/components/listen-context";
import { MotionProvider } from "@/components/motion-provider";
import { TabBar } from "@/components/home/TabBar";
import "./globals.css";

const lilita = Lilita_One({ weight: "400", subsets: ["latin"], variable: "--font-lilita", display: "swap" });
const poppins = Poppins({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "gleek — which episode is that Glee song from?",
  description: "Unofficial Glee fan project. Find the episode, the singer and where to listen across all 6 seasons.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF6E9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lilita.variable} ${poppins.variable}`}>
      <body>
        <MotionProvider>
          <ListenProvider>
            <main className="mx-auto min-h-screen w-full max-w-[430px] px-4 pb-[104px] pt-3">{children}</main>
            <TabBar />
          </ListenProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
