import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pagesAPI } from '../../lib/api';
import { API_BASE_URL } from '../../lib/constants';
import RichTextEditor from '../../components/RichTextEditor';
import Toast from '../../components/Toast';

interface Page {
  id: number;
  title: string;
  slug: string;
  content: string;
  meta_description?: string;
  is_published: boolean;
  show_in_footer: boolean;
  footer_order: number;
  page_type: string;
}

export default function AdminPages() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    meta_description: '',
    is_published: true,
    show_in_footer: false,
    footer_order: 0,
    page_type: 'page',
  });

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ['admin-pages', search],
    queryFn: async () => {
      const params: { published_only: boolean; search?: string } = { published_only: false };
      if (search.trim()) params.search = search.trim();
      const res = await pagesAPI.getPages(params);
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => pagesAPI.createPage(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      queryClient.invalidateQueries({ queryKey: ['footer-pages'] });
      setIsModalOpen(false);
      resetForm();
      setToast({ message: 'Page created successfully', type: 'success' });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      setToast({ message: typeof detail === 'string' ? detail : 'Failed to create page. Please try again.', type: 'error' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<typeof formData> }) =>
      pagesAPI.updatePage(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      queryClient.invalidateQueries({ queryKey: ['footer-pages'] });
      setIsModalOpen(false);
      setEditingPage(null);
      resetForm();
      setToast({ message: 'Page updated successfully', type: 'success' });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      setToast({ message: typeof detail === 'string' ? detail : 'Failed to update page. Please try again.', type: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => pagesAPI.deletePage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      queryClient.invalidateQueries({ queryKey: ['footer-pages'] });
      setToast({ message: 'Page deleted successfully', type: 'success' });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      setToast({ message: typeof detail === 'string' ? detail : 'Failed to delete page. Please try again.', type: 'error' });
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      slug: '',
      content: '',
      meta_description: '',
      is_published: true,
      show_in_footer: false,
      footer_order: 0,
      page_type: 'page',
    });
    setEditingPage(null);
  };

  const handleOpenModal = (page?: Page) => {
    if (page) {
      setEditingPage(page);
      setFormData({
        title: page.title,
        slug: page.slug,
        content: page.content,
        meta_description: page.meta_description || '',
        is_published: page.is_published,
        show_in_footer: page.show_in_footer,
        footer_order: page.footer_order,
        page_type: page.page_type,
      });
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPage) {
      updateMutation.mutate({ id: editingPage.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this page?')) {
      deleteMutation.mutate(id);
    }
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <h1 className="text-3xl font-black text-gray-900">Page Management</h1>
        <div className="flex items-center gap-3">
          <input
            type="search"
            placeholder="Search by title or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none min-w-[200px]"
          />
          <button
          onClick={() => handleOpenModal()}
          className="bg-[#2A7B9B] text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200"
        >
          + Create New Page
        </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">Title</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">Slug</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">Type</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">Status</th>
              <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">Footer</th>
              <th className="px-6 py-4 text-right text-sm font-bold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {pages.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  No pages found. Create your first page to get started.
                </td>
              </tr>
            ) : (
              pages.map((page: Page) => (
                <tr key={page.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">{page.title}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">/{page.slug}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 capitalize">{page.page_type}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                        page.is_published
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {page.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {page.show_in_footer && (
                      <span className="text-xs text-[#2A7B9B] font-semibold">✓ In Footer</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleOpenModal(page)}
                        className="text-[#2A7B9B] hover:text-blue-700 font-semibold text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(page.id)}
                        className="text-red-500 hover:text-red-700 font-semibold text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto my-8">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-gray-900">
                  {editingPage ? 'Edit Page' : 'Create New Page'}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setFormData((prev) => ({
                          ...prev,
                          title,
                          ...(!editingPage && { slug: generateSlug(title) }),
                        }));
                      }}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Slug *</label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      required
                      pattern="[a-z0-9-]+"
                      placeholder="page-slug"
                    />
                    <p className="text-xs text-gray-500 mt-1">URL-friendly slug (lowercase, hyphens only)</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Content *</label>
                  <RichTextEditor
                    value={formData.content}
                    onChange={(content) => setFormData({ ...formData, content })}
                    placeholder="Enter page content..."
                    onImageUpload={async (file) => {
                      const res = await pagesAPI.uploadPageImage(file);
                      return API_BASE_URL + (res.url || '');
                    }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Meta Description</label>
                  <textarea
                    value={formData.meta_description}
                    onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    placeholder="Brief description for SEO..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Page Type</label>
                    <select
                      value={formData.page_type}
                      onChange={(e) => setFormData({ ...formData, page_type: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    >
                      <option value="page">Page</option>
                      <option value="policy">Policy</option>
                      <option value="help">Help</option>
                      <option value="support">Support</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Footer Order</label>
                    <input
                      type="number"
                      value={formData.footer_order}
                      onChange={(e) => setFormData({ ...formData, footer_order: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      min="0"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-6">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.is_published}
                      onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                      className="w-4 h-4 text-[#2A7B9B] rounded focus:ring-[#2A7B9B]"
                    />
                    <span className="ml-2 text-sm font-semibold text-gray-700">Published</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.show_in_footer}
                      onChange={(e) => setFormData({ ...formData, show_in_footer: e.target.checked })}
                      className="w-4 h-4 text-[#2A7B9B] rounded focus:ring-[#2A7B9B]"
                    />
                    <span className="ml-2 text-sm font-semibold text-gray-700">Show in Footer</span>
                  </label>
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-6 py-3 border border-gray-300 rounded-xl font-bold text-gray-700 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="px-6 py-3 bg-[#2A7B9B] text-white rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? 'Saving...'
                      : editingPage
                      ? 'Update Page'
                      : 'Create Page'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
