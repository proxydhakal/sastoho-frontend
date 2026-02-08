import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteConfig } from '../store/siteConfigStore';

/** Updates document title, meta description, meta keywords, and favicon dynamically from site config. */
export default function DocumentHead() {
  const { siteTitle, metaDescription, metaKeywords, faviconUrl } = useSiteConfig();
  const location = useLocation();

  useEffect(() => {
    document.title = siteTitle || 'SastoHo';
  }, [siteTitle, location.pathname]);

  useEffect(() => {
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', metaDescription || 'Modern ecommerce platform');
  }, [metaDescription]);

  useEffect(() => {
    let metaKw = document.querySelector('meta[name="keywords"]');
    if (!metaKw) {
      metaKw = document.createElement('meta');
      metaKw.setAttribute('name', 'keywords');
      document.head.appendChild(metaKw);
    }
    metaKw.setAttribute('content', metaKeywords || '');
  }, [metaKeywords]);

  useEffect(() => {
    let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = faviconUrl || '/vite.svg';
  }, [faviconUrl]);

  return null;
}
