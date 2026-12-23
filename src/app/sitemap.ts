import type { MetadataRoute } from 'next';
import { CATALOGO_HERRAMIENTAS, DEFAULT_REVIEW_DATE, SITE_URL } from '@/lib/catalogo';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseDate = new Date(`${DEFAULT_REVIEW_DATE}T00:00:00Z`);

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...CATALOGO_HERRAMIENTAS.map(tool => ({
      url: `${SITE_URL}/${tool.slug}`,
      lastModified: new Date(`${tool.reviewedDate}T00:00:00Z`),
      changeFrequency: 'monthly' as const,
      priority: tool.priority ? 0.9 : 0.7,
    })),
  ];

  return entries;
}
