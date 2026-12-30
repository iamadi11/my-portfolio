import type { SiteContent } from '@/content/types';

/**
 * Search metadata shared by the Next.js routes (`layout.tsx`) and the Blood home page (`blood/build.mjs`).
 * Type-only imports: the Blood build loads this file directly in Node, where `@/` paths do not resolve.
 */
export const PRODUCTION_ORIGIN = 'https://connectaditya.vercel.app';

/** Google Search Console tag; public by design. */
export const GOOGLE_SITE_VERIFICATION = 'eM2svU8p9XvFqeLLYk0a__eoFh452FmBXepRgsVef9g';

/** GitHub profile image, used as the Person image. */
const PERSON_IMAGE = 'https://avatars.githubusercontent.com/u/34628188?v=4&s=512';

/** Built from the content so it can never say more than the page does. */
export function describe({ profile }: SiteContent): string {
    return `${profile.role} · ${profile.location}. ${profile.statement}`;
}

/** Every skill the site lists, one entry each, as written there. */
function skillNames(site: SiteContent): string[] {
    return [...new Set((site.practice.skills ?? []).flatMap((s) => s.items.split(', ')))];
}

/** Search terms from content facts only: name, role, place, employers and the headline skills. */
export function keywords(site: SiteContent): string[] {
    return [
        ...new Set([
            site.profile.name,
            site.profile.role,
            site.profile.location.split(', ')[0],
            ...site.practice.experience.map((r) => r.org),
            ...skillNames(site).slice(0, 12),
        ]),
    ];
}

/** One linked graph: person, school and website. */
export function structuredData(site: SiteContent, origin: string): Record<string, unknown> {
    const { profile } = site;
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Person',
                '@id': `${origin}#person`,
                name: profile.name,
                url: origin,
                image: PERSON_IMAGE,
                jobTitle: profile.role,
                email: profile.email,
                telephone: profile.phone?.href.replace('tel:', ''),
                sameAs: [origin, ...profile.links.map((l) => l.href)],
                address: {
                    '@type': 'PostalAddress',
                    addressLocality: 'Bengaluru',
                    addressRegion: 'Karnataka',
                    addressCountry: 'IN',
                },
                worksFor: { '@type': 'Organization', name: 'Amby Tech', url: 'https://ambytech.com/' },
                alumniOf: { '@id': `${origin}#education-iiit` },
                knowsAbout: skillNames(site),
            },
            {
                '@type': 'EducationalOrganization',
                '@id': `${origin}#education-iiit`,
                name: 'IIIT Lucknow',
            },
            {
                '@type': 'WebSite',
                '@id': `${origin}#website`,
                name: profile.name,
                url: origin,
                description: describe(site),
                inLanguage: 'en-IN',
                publisher: { '@id': `${origin}#person` },
                mainEntity: { '@id': `${origin}#person` },
            },
        ],
    };
}
