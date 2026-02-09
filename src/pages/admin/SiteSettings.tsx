import { useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { siteConfigAPI } from '../../lib/api';
import { useSiteConfig } from '../../store/siteConfigStore';
import { API_URL } from '../../lib/constants';

interface SiteConfigForm {
  site_title: string;
  meta_description: string;
  meta_keywords: string;
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  facebook: string;
  twitter: string;
  instagram: string;
  linkedin: string;
  youtube: string;
}

function fullUrl(path: string | null): string | null {
  if (!path) return null;
  const base = API_URL.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

export default function AdminSiteSettings() {
  const queryClient = useQueryClient();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const { config } = useSiteConfig();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SiteConfigForm>();

  const { data: siteConfig = config, isLoading } = useQuery({
    queryKey: ['site-config'],
    queryFn: async () => {
      const res = await siteConfigAPI.getConfig();
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<SiteConfigForm>) => {
      const social_links = {
        facebook: data.facebook || null,
        twitter: data.twitter || null,
        instagram: data.instagram || null,
        linkedin: data.linkedin || null,
        youtube: data.youtube || null,
      };
      return siteConfigAPI.updateConfig({
        site_title: data.site_title,
        meta_description: data.meta_description || undefined,
        meta_keywords: data.meta_keywords || undefined,
        contact_email: data.contact_email || undefined,
        contact_phone: data.contact_phone || undefined,
        contact_address: data.contact_address || undefined,
        social_links,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-config'] });
    },
  });

  const logoMutation = useMutation({
    mutationFn: (file: File) => siteConfigAPI.uploadLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-config'] });
    },
  });

  const faviconMutation = useMutation({
    mutationFn: (file: File) => siteConfigAPI.uploadFavicon(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-config'] });
    },
  });

  const onSubmit = (data: SiteConfigForm) => {
    updateMutation.mutate(data);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) logoMutation.mutate(file);
    e.target.value = '';
  };

  const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) faviconMutation.mutate(file);
    e.target.value = '';
  };

  const logoUrl = siteConfig?.logo_url ? fullUrl(siteConfig.logo_url) : null;
  const faviconUrl = siteConfig?.favicon_url ? fullUrl(siteConfig.favicon_url) : null;
  const sl = siteConfig?.social_links ?? {};

  const defaultValues = {
    site_title: siteConfig?.site_title ?? 'SastoHo',
    meta_description: siteConfig?.meta_description ?? '',
    meta_keywords: siteConfig?.meta_keywords ?? '',
    contact_email: siteConfig?.contact_email ?? '',
    contact_phone: siteConfig?.contact_phone ?? '',
    contact_address: siteConfig?.contact_address ?? '',
    facebook: sl.facebook ?? '',
    twitter: sl.twitter ?? '',
    instagram: sl.instagram ?? '',
    linkedin: sl.linkedin ?? '',
    youtube: sl.youtube ?? '',
  };

  useEffect(() => {
    if (siteConfig) {
      reset({
        site_title: siteConfig.site_title ?? 'SastoHo',
        meta_description: siteConfig.meta_description ?? '',
        meta_keywords: siteConfig.meta_keywords ?? '',
        contact_email: siteConfig.contact_email ?? '',
        contact_phone: siteConfig.contact_phone ?? '',
        contact_address: siteConfig.contact_address ?? '',
        facebook: (siteConfig.social_links ?? {}).facebook ?? '',
        twitter: (siteConfig.social_links ?? {}).twitter ?? '',
        instagram: (siteConfig.social_links ?? {}).instagram ?? '',
        linkedin: (siteConfig.social_links ?? {}).linkedin ?? '',
        youtube: (siteConfig.social_links ?? {}).youtube ?? '',
      });
    }
  }, [siteConfig, reset]);

  if (isLoading && !siteConfig) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900">Site Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your site title, meta tags, contact info, social links, logo and favicon.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* General */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">General</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Site Title</label>
              <input
                {...register('site_title', { required: 'Site title is required' })}
                defaultValue={defaultValues.site_title}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
              {errors.site_title && <p className="text-red-500 text-xs mt-1">{errors.site_title.message}</p>}
            </div>
          </div>
        </div>

        {/* SEO */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">SEO (Meta Tags)</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Meta Description</label>
              <textarea
                {...register('meta_description')}
                defaultValue={defaultValues.meta_description}
                rows={3}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Meta Keywords (comma-separated)</label>
              <input
                {...register('meta_keywords')}
                defaultValue={defaultValues.meta_keywords}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Contact Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Email</label>
              <input
                {...register('contact_email')}
                type="email"
                defaultValue={defaultValues.contact_email}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Phone</label>
              <input
                {...register('contact_phone')}
                defaultValue={defaultValues.contact_phone}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Address</label>
              <textarea
                {...register('contact_address')}
                defaultValue={defaultValues.contact_address}
                rows={2}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
          </div>
        </div>

        {/* Logo & Favicon */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Logo & Favicon</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Website Logo</label>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center bg-slate-50 overflow-hidden">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">No logo</span>
                  )}
                </div>
                <div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/svg+xml"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={logoMutation.isPending}
                    className="px-4 py-2 bg-[#2A7B9B] text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {logoMutation.isPending ? 'Uploading...' : 'Upload Logo'}
                  </button>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Favicon</label>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center bg-slate-50 overflow-hidden">
                  {faviconUrl ? (
                    <img src={faviconUrl} alt="Favicon" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">No favicon</span>
                  )}
                </div>
                <div>
                  <input
                    ref={faviconInputRef}
                    type="file"
                    accept="image/png,image/x-icon,image/svg+xml"
                    onChange={handleFaviconChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => faviconInputRef.current?.click()}
                    disabled={faviconMutation.isPending}
                    className="px-4 py-2 bg-[#2A7B9B] text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {faviconMutation.isPending ? 'Uploading...' : 'Upload Favicon'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Social Media Links */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Social Media Links</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Facebook</label>
              <input
                {...register('facebook')}
                type="url"
                defaultValue={defaultValues.facebook}
                placeholder="https://facebook.com/..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Twitter / X</label>
              <input
                {...register('twitter')}
                type="url"
                defaultValue={defaultValues.twitter}
                placeholder="https://twitter.com/..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Instagram</label>
              <input
                {...register('instagram')}
                type="url"
                defaultValue={defaultValues.instagram}
                placeholder="https://instagram.com/..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">LinkedIn</label>
              <input
                {...register('linkedin')}
                type="url"
                defaultValue={defaultValues.linkedin}
                placeholder="https://linkedin.com/..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">YouTube</label>
              <input
                {...register('youtube')}
                type="url"
                defaultValue={defaultValues.youtube}
                placeholder="https://youtube.com/..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="px-8 py-3 bg-[#2A7B9B] text-white rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
