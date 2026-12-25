import type { Metadata } from "next";
import { Inter, Space_Grotesk, Sora, Syne, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { getPublishedPortfolio } from "@/lib/data";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await getPublishedPortfolio();
  const seo = data.settings.seo_data;
  const favicon = data.settings.favicon_url;

  return {
    title: seo.title || `${data.settings.brand_name} — Portfolio`,
    description: seo.description || data.settings.brand_tagline,
    keywords: seo.keywords || undefined,
    icons: favicon ? { icon: favicon } : undefined,
    openGraph: {
      title: seo.title || data.settings.brand_name,
      description: seo.description || data.settings.brand_tagline,
      images: seo.og_image_url ? [seo.og_image_url] : undefined,
      type: "website",
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${sora.variable} ${syne.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-portfolio-space_grotesk bg-[#050505] text-[16px] text-white antialiased">
        {children}
        <Toaster
          position="bottom-right"
          theme="dark"
          richColors
          toastOptions={{
            style: {
              background: "#0D110D",
              border: "1px solid #1F2A1F",
              color: "#fff",
            },
          }}
        />
      </body>
    </html>
  );
}
