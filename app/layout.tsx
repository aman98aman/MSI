import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import FloatingActionDock from "@/components/ui/FloatingActionDock";
import CustomCursor from "@/components/ui/CustomCursor";
import SplashScreen from "@/components/ui/SplashScreen";
import { ThemeProvider } from "@/components/glass/ThemeProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// Self-hosted Playfair Display (serif) — avoids Google Fonts network dependency
const playfair = localFont({
  src: [
    { path: "../public/fonts/playfair-display-500.ttf", weight: "500", style: "normal" },
    { path: "../public/fonts/playfair-display-600.ttf", weight: "600", style: "normal" },
    { path: "../public/fonts/playfair-display-700.ttf", weight: "700", style: "normal" },
    { path: "../public/fonts/playfair-display-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-playfair",
  display: "swap",
  preload: true,
});

// Self-hosted Plus Jakarta Sans (sans-serif)
const jakarta = localFont({
  src: [
    { path: "../public/fonts/plus-jakarta-sans-400.ttf", weight: "400", style: "normal" },
    { path: "../public/fonts/plus-jakarta-sans-500.ttf", weight: "500", style: "normal" },
    { path: "../public/fonts/plus-jakarta-sans-600.ttf", weight: "600", style: "normal" },
    { path: "../public/fonts/plus-jakarta-sans-700.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-jakarta",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: "MSI Group of Institutes | Crafting Legal Brilliance, Creating a Better Nation",
    template: "%s | MSI Group of Institutes",
  },
  description:
    "MSI Group of Institutes is Kharar & Mohali's premier law coaching institute for PCS (Judicial Services), CLAT (UG & PG), PU Law Entrance, AILET, AIBE, and UGC NET Law. Over 300+ selections.",
  keywords: [
    "MSI Group of Institutes",
    "MSI Law Institute",
    "PCS J Coaching Mohali",
    "CLAT Coaching Kharar",
    "PU Law Entrance Coaching",
    "Judicial Services Coaching Punjab",
    "AILET Coaching",
    "UGC NET Law Coaching",
    "Law Entrance Institute Mohali",
    "Best Law Coaching Chandigarh",
  ],
  authors: [{ name: "MSI Group of Institutes" }],
  creator: "MSI Group of Institutes",
  publisher: "MSI Group of Institutes",
  metadataBase: new URL("https://msiinstitutes.com"),
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://msiinstitutes.com",
    siteName: "MSI Group of Institutes",
    title: "MSI Group of Institutes | Crafting Legal Brilliance, Creating a Better Nation",
    description:
      "Premier coaching institute for PCS (Judicial Services), CLAT (UG & PG), PU Law Entrance, AILET, and UGC NET Law in Kharar, Mohali.",
    images: [
      {
        url: "/images/msi-crest.png",
        width: 1200,
        height: 630,
        alt: "MSI Group of Institutes Official Seal",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@MSIInstitutes",
    title: "MSI Group of Institutes | Crafting Legal Brilliance, Creating a Better Nation",
    description:
      "Premier coaching institute for PCS (Judicial Services), CLAT (UG & PG), PU Law Entrance, AILET, and UGC NET Law in Kharar, Mohali.",
    images: ["/images/msi-crest.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=msi3" },
      { url: "/icon.png?v=msi3", type: "image/png", sizes: "32x32" },
      { url: "/images/msi-official-logo.png?v=msi3", type: "image/png", sizes: "640x640" },
    ],
    apple: [
      { url: "/apple-icon.png?v=msi3", sizes: "180x180" },
      { url: "/images/msi-official-logo.png?v=msi3", sizes: "640x640" },
    ],
    shortcut: "/favicon.ico?v=msi3",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Google Search Console Verification */}
        <meta name="google-site-verification" content="rwFKFx2I04J9e9hy-886CPLt1pvqgObbIa4386AfYBg" />
        {/* Google Tag Manager (GTM-TPNLF9HQ) */}
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TPNLF9HQ" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
          }}
        />
        {/* Google Tag (G-D2WPY06XWQ) */}
        <script async src="https://www.googletagmanager.com/gtm.js?id=G-D2WPY06XWQ" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-[#FFF9EF] dark:bg-[#0B1020] text-[#10233F] dark:text-[#F8FAFC] antialiased selection:bg-[#EFC988] selection:text-[#89190E]">
        <ThemeProvider>
          <SplashScreen />
          <CustomCursor />
          {children}
          <FloatingActionDock />
        </ThemeProvider>
      </body>
    </html>
  );
}
