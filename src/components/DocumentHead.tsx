import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteConfig } from '../store/siteConfigStore';

interface DocumentHeadProps {
  title?: string;
  description?: string;
}

/** Updates document title, meta description, meta keywords, and favicon dynamically from site config or optional props. */
export default function DocumentHead({ title: pageTitle, description: pageDescription }: DocumentHeadProps = {}) {
  const { siteTitle, metaDescription, metaKeywords, faviconUrl } = useSiteConfig();
  const location = useLocation();
  const title = pageTitle ?? siteTitle ?? 'SastoHo';
  const description = pageDescription ?? metaDescription ?? 'Modern ecommerce platform';

  useEffect(() => {
    document.title = title;
  }, [title, location.pathname]);

  useEffect(() => {
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);
  }, [description]);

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
