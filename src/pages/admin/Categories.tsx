import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { productsAPI } from '../../lib/api';
import { API_URL } from '../../lib/constants';

interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  image_url?: string | null;
  icon?: string | null;
  parent_id?: number | null;
}

interface CategoryForm {
  name: string;
  description: string;
  icon: string;
}

const PAGE_SIZE = 10;

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryForm>();

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin-categories', page, search],
    queryFn: async () => {
      const res = await productsAPI.getCategories({
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        search: search || undefined,
      });
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CategoryForm) => productsAPI.createCategory({ name: data.name, description: data.description || undefined, icon: data.icon || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      closeModal();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ slug, data }: { slug: string; data: Partial<CategoryForm> }) => productsAPI.updateCategory(slug, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      closeModal();
    },
  });

  const imageUploadMutation = useMutation({
    mutationFn: ({ slug, file }: { slug: string; file: File }) => productsAPI.uploadCategoryImage(slug, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (slug: string) => productsAPI.deleteCategory(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });

  const openModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      reset({ 
        name: category.name, 
        description: category.description || '',
        icon: category.icon || ''
      });
    } else {
      setEditingCategory(null);
      reset({ name: '', description: '', icon: '' });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
    reset();
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const onSubmit = (data: CategoryForm) => {
    const submitData: any = {
      name: data.name,
      description: data.description || null,
      icon: data.icon || null,
    };
    
    if (editingCategory) {
      updateMutation.mutate({ slug: editingCategory.slug, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingCategory) {
      imageUploadMutation.mutate({ slug: editingCategory.slug, file });
    }
    e.target.value = '';
  };

  const handleDelete = (slug: string) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      deleteMutation.mutate(slug);
    }
  };

  const getImageUrl = (imageUrl: string | null | undefined) => {
    if (!imageUrl) return null;
    return imageUrl.startsWith('http') ? imageUrl : `${API_URL}/${imageUrl}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const applySearch = () => setSearch(searchInput.trim());
  const hasMore = categories.length === PAGE_SIZE;
  const startItem = (page - 1) * PAGE_SIZE + 1;
  const endItem = startItem + categories.length - 1;

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-2xl font-black text-slate-900">Categories</h1>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applySearch()}
              placeholder="Search categories..."
              className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none w-48"
            />
            <button
              type="button"
              onClick={applySearch}
              className="bg-slate-100 text-slate-700 px-4 py-2 rounded-xl font-bold text-sm hover:bg-slate-200 transition"
            >
              Search
            </button>
          </div>
          <button
            onClick={() => openModal()}
            className="bg-[#2A7B9B] text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 hover:scale-105 transition flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Add Category
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-slate-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Image/Icon</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Description</th>
              <th className="px-6 py-3 text-right text-xs font-black text-slate-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {categories.map((category: Category) => {
              const imageUrl = getImageUrl(category.image_url);
              return (
                <tr key={category.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{category.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center overflow-hidden">
                      {imageUrl ? (
                        <img src={imageUrl} alt={category.name} className="w-full h-full object-cover" />
                      ) : category.icon ? (
                        <i className={`${category.icon} text-xl text-[#2A7B9B]`} />
                      ) : (
                        <span className="text-xl">📦</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{category.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{category.description || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => openModal(category)}
                      className="text-[#2A7B9B] hover:text-blue-700 mr-4"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(category.slug)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
            {categories.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                  No categories found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Showing {categories.length === 0 ? 0 : startItem}–{endItem}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-4 py-2 rounded-xl font-bold border border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-slate-600 font-medium">Page {page}</span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!hasMore}
              className="px-4 py-2 rounded-xl font-bold border border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-black mb-6 text-slate-900">
              {editingCategory ? 'Edit Category' : 'Add Category'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Name</label>
                <input
                  {...register('name', { required: 'Name is required' })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
                <textarea
                  {...register('description')}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  FontAwesome Icon (e.g., fas fa-box, fa fa-tshirt)
                </label>
                <input
                  {...register('icon')}
                  placeholder="fas fa-box"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Leave empty if using image. Format: "fas fa-icon-name" or "fa fa-icon-name"
                </p>
              </div>
              {editingCategory && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Category Image</label>
                  <div className="flex items-center gap-4">
                    {editingCategory.image_url && (
                      <div className="w-20 h-20 bg-blue-50 rounded-xl flex items-center justify-center overflow-hidden">
                        <img 
                          src={getImageUrl(editingCategory.image_url) || ''} 
                          alt={editingCategory.name} 
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={imageUploadMutation.isPending}
                        className="px-4 py-2 bg-[#2A7B9B] text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition disabled:opacity-50"
                      >
                        {imageUploadMutation.isPending ? 'Uploading...' : editingCategory.image_url ? 'Change Image' : 'Upload Image'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-3 border border-gray-200 rounded-xl font-bold hover:bg-gray-50 transition"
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
                    : editingCategory
                    ? 'Update'
                    : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
