import { useQuery } from '@tanstack/react-query';
import { siteConfigAPI } from '../lib/api';
import { API_URL } from '../lib/constants';

export interface SiteConfig {
  site_title: string;
  meta_description: string | null;
  meta_keywords: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  logo_url: string | null;
  favicon_url: string | null;
  social_links: Record<string, string> | null;
}

function fullUrl(path: string | null): string | null {
  if (!path) return null;
  const base = API_URL.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

export function useSiteConfig() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['site-config'],
    queryFn: async () => {
      const res = await siteConfigAPI.getConfig();
      return res.data as SiteConfig;
    },
    staleTime: 5 * 60 * 1000, // 5 min
  });

  const logoUrl = data?.logo_url ? fullUrl(data.logo_url) : null;
  const faviconUrl = data?.favicon_url ? fullUrl(data.favicon_url) : null;

  return {
    config: data,
    isLoading,
    refetch,
    logoUrl,
    faviconUrl,
    siteTitle: data?.site_title ?? 'SastoHo',
    metaDescription: data?.meta_description ?? null,
    metaKeywords: data?.meta_keywords ?? null,
    contact: {
      email: data?.contact_email ?? null,
      phone: data?.contact_phone ?? null,
      address: data?.contact_address ?? null,
    },
    socialLinks: data?.social_links ?? {},
  };
}
