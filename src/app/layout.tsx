import React, { JSX } from 'react';

import type { Metadata, Viewport } from 'next';
import { Arimo } from 'next/font/google';

import { SITE } from '@/content/site';
import { PORTFOLIO_APPEARANCE_BOOTSTRAP } from '@/lib/appearance';
import { GOOGLE_SITE_VERIFICATION, keywords, structuredData } from '@/lib/seo';
import { getSiteOrigin, siteDescription } from '@/lib/site';

import './globals.css';

/** Plain caps lettering of a technical drawing (Arimo, metric-compatible with Helvetica/Arial). */
const arimo = Arimo({
    variable: '--font-arimo',
    subsets: ['latin'],
    weight: ['400', '700'],
});

/** Same origin as `sitemap.xml` / `robots.txt` (`@/lib/site`). */
const siteUrl = getSiteOrigin();

/** Same resume-backed tagline as About + SOURCE_OF_TRUTH.md (search / OG / Twitter). */
const defaultDescription = siteDescription();

/** Google Search Console HTML tag; set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Vercel to override. */
const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? GOOGLE_SITE_VERIFICATION;

/** Both themes are supported. CSS and the before-paint preference script choose the actual appearance. */
export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    colorScheme: 'light dark',
};

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        default: 'Aditya Raj — Senior Software Development Engineer',
        template: '%s · Aditya Raj',
    },
    description: defaultDescription,
    authors: [{ name: 'Aditya Raj', url: siteUrl }],
    creator: 'Aditya Raj',
    /** Resume-backed terms for search / discovery (subset of SOURCE_OF_TRUTH.md). */
    keywords: keywords(SITE),
    alternates: {
        canonical: '/',
    },
    openGraph: {
        title: 'Aditya Raj — Senior Software Development Engineer',
        description: defaultDescription,
        url: '/',
        siteName: 'Aditya Raj',
        locale: 'en_IN',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Aditya Raj — Senior Software Development Engineer',
        description: defaultDescription,
    },
    icons: {
        icon: [
            { url: '/icon.svg', type: 'image/svg+xml' },
            { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
            { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
        ],
        apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    /** Installed on iOS: full-screen, white status bar over the white paper. */
    appleWebApp: { capable: true, title: 'Aditya Raj', statusBarStyle: 'default' },
    robots: {
        index: true,
        follow: true,
    },
    verification: {
        google: googleSiteVerification,
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>): JSX.Element {
    return (
        <html lang="en-IN" className="motion-safe:scroll-smooth" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: PORTFOLIO_APPEARANCE_BOOTSTRAP }} />
                {/* Before first paint: lets CSS hide what the driver will draw (see globals.css). */}
                <script
                    dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
                />
                <link rel="preconnect" href="https://opengraph.githubassets.com" crossOrigin="anonymous" />
                <link
                    rel="alternate"
                    type="text/plain; charset=utf-8"
                    href="/llms.txt"
                    title="Plain-text site index for AI and tools (Aditya Raj)"
                />
            </head>
            <body className={`${arimo.variable} font-sans antialiased`}>
                <a
                    href="#main-content"
                    className="fixed left-4 top-0 z-[200] -translate-y-full border border-t-0 border-ink bg-paper px-4 py-2.5 text-sm uppercase tracking-[0.08em] text-ink outline-none transition-transform duration-200 ease-out focus:translate-y-0 motion-reduce:transition-none"
                >
                    Skip to main content
                </a>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(SITE, siteUrl)) }}
                />
                {children}
            </body>
        </html>
    );
}
