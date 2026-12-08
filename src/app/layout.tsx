export const dynamic = 'force-dynamic';
import nextDynamic from "next/dynamic";
import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import localFont from "next/font/local";
import { ShopProvider } from "@/context/ShopContext";

// Fonts are self-hosted (latin subset from Google Fonts, in ./fonts) so the build never
// downloads from Google: its CSS sometimes returns extension-less URLs that crash next/font.
const dmSans = localFont({
  src: './fonts/dm-sans-latin-var.woff2',
  // Site typography uses 400/500 (body) and 600 (bold); 300 is used by the footer bar
  weight: '300 600',
  variable: '--font-montserrat',
  display: 'swap',
});
// Footer typography (matches the approved footer design)
const inter = localFont({
  src: './fonts/inter-latin-var.woff2',
  weight: '400 800',
  variable: '--font-inter',
  display: 'swap',
});
const dmSerif = localFont({
  src: './fonts/dm-serif-display-latin-400.woff2',
  weight: '400',
  variable: '--font-cormorant',
  display: 'swap',
});
const playfair = localFont({
  src: './fonts/playfair-display-latin-var.woff2',
  weight: '400 900',
  variable: '--font-playfair',
  display: 'swap',
});

import { Header, type HeaderContent } from "@/components/layout/Header";
import { getAdvancedSeo } from "@/lib/api/seo";
import { getComponentContent } from "@/lib/api/api";
import { HeadScripts, FooterScripts } from "@/components/CustomScripts";
const Footer = nextDynamic(() => import("@/components/layout/Footer").then((mod) => mod.Footer));
const SocialSidebar = nextDynamic(() => import("@/components/layout/SocialSidebar").then((mod) => mod.default));
const WhatsAppFloat = nextDynamic(() => import("@/components/ui/WhatsAppFloat").then((mod) => mod.default));
// Saumya, the chat assistant (copied from Moksha Voyage: components/chatbot)
const ChatbotLauncher = nextDynamic(() => import("@/components/chatbot/ChatbotLauncher").then((mod) => mod.ChatbotLauncher));
const ToastProvider = nextDynamic(() => import("@/components/ui/ToastProvider").then((mod) => mod.default));


// export const metadata: Metadata = {
//   title: "Ensis - Premium Panchkarma & Wellness Spaces",
//   description: "Leading manufacturer of Ayurvedic, Spa & Wellness equipments. Crafting premium solutions for a healthier & better tomorrow.",
// };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [advSeo, headerLayout] = await Promise.all([
    getAdvancedSeo(),
    // Header logo + navigation are rendered on the server so the admin logo and menu
    // order show on first paint
    getComponentContent<HeaderContent>("layout.header", {}),
  ]);

  const analytics = advSeo?.analytics || {};
  const gaId = analytics.gaId || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_ID || "G-RH0WQSM7R4";
  const searchConsole = advSeo?.searchConsole || {};
  const headerScripts = advSeo?.headerScripts || "";
  const footerScripts = advSeo?.footerScripts || "";
  const allowIndex = advSeo?.allowIndex !== false;
  const allowFollow = advSeo?.allowFollow !== false;

  return (
    <html lang="en" className={`${dmSans.variable} ${dmSerif.variable} ${playfair.variable} ${inter.variable}`}>
      <head>
        {(!allowIndex || !allowFollow) && (
          <meta name="robots" content={`${allowIndex ? "index" : "noindex"}, ${allowFollow ? "follow" : "nofollow"}`} />
        )}
        {/* Search Console Verification */}
        {searchConsole.googleVerification && (
          <meta name="google-site-verification" content={searchConsole.googleVerification} />
        )}
        {searchConsole.bingVerification && (
          <meta name="msvalidate.01" content={searchConsole.bingVerification} />
        )}
        <HeadScripts html={headerScripts} />

        {/* Google Tag Manager */}
        {analytics.gtmId && (
          <Script id="gtm-head" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${analytics.gtmId}');`}
          </Script>
        )}

        {/* Google Analytics 4 */}
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');`}
            </Script>
          </>
        )}

        {/* Meta (Facebook) Pixel */}
        {analytics.fbPixelId && (
          <Script id="fb-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${analytics.fbPixelId}');
            fbq('track', 'PageView');`}
          </Script>
        )}

        {/* Microsoft Clarity */}
        {analytics.clarityId && (
          <Script id="ms-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${analytics.clarityId}");`}
          </Script>
        )}
      </head>
      <body className="bg-white">
        {/* GTM noscript fallback */}
        {analytics.gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${analytics.gtmId}`}
              title="Google Tag Manager noscript fallback"
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        <ShopProvider>
          <Header initialHeader={headerLayout} />
          <main className="pt-22">{children}</main>
          <Footer />          {/* <Footer image={footerTop1} />
          <Footer image={footerTop2} />
          <Footer image={footerTop3} />
          <Footer image={footerTop4} />
          <Footer image={footerTop5} />
          <Footer image={footerTop6} /> */}
          <SocialSidebar />
          <WhatsAppFloat />
          {/* Saumya, the chat assistant ("May I help you?" robot, bottom right) */}
          <ChatbotLauncher />
          <ToastProvider />
        </ShopProvider>
        <FooterScripts html={footerScripts} />
      </body>
    </html>
  );
}