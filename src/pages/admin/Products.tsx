import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { productsAPI } from '../../lib/api';
import { API_URL } from '../../lib/constants';

interface ProductForm {
  name: string;
  description: string;
  category_id: number;
  is_active: boolean;
  price: number;
  sku: string;
  stock_quantity: number;
  is_flash_deal?: boolean;
  flash_deal_start?: string;
  flash_deal_end?: string;
  flash_deal_price?: number;
  is_trending?: boolean;
}

const PAGE_SIZE = 10;

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [imagePreview, setImagePreview] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ProductForm>();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products', page, search],
    queryFn: async () => {
      const res = await productsAPI.getProducts({
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        search: search || undefined,
      });
      return res.data;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories-list'],
    queryFn: async () => {
      const res = await productsAPI.getCategories();
      return res.data;
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Validate file types and sizes
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];
    
    files.forEach((file) => {
      // Check file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        invalidFiles.push(`${file.name}: Invalid file type. Only JPG, JPEG, PNG allowed.`);
        return;
      }
      
      // Check file size (1MB = 1024 * 1024 bytes)
      if (file.size > 1024 * 1024) {
        invalidFiles.push(`${file.name}: File size exceeds 1MB limit.`);
        return;
      }
      
      validFiles.push(file);
    });
    
    if (invalidFiles.length > 0) {
      alert('Invalid files:\n' + invalidFiles.join('\n'));
    }
    
    if (validFiles.length > 0) {
      setSelectedFiles(validFiles);
      
      // Create preview URLs
      const previews = validFiles.map((file) => URL.createObjectURL(file));
      setImagePreview(previews);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = imagePreview.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setImagePreview(newPreviews);
    // Revoke object URLs to free memory
    URL.revokeObjectURL(imagePreview[index]);
  };

  const createMutation = useMutation({
    mutationFn: async (data: ProductForm) => {
      const payload: any = {
        name: data.name,
        description: data.description,
        category_id: Number(data.category_id),
        is_active: data.is_active,
        variants: [
          {
            sku: data.sku,
            price: data.price,
            stock_quantity: data.stock_quantity,
          },
        ],
      };
      if (data.is_flash_deal) {
        payload.is_flash_deal = true;
        if (data.flash_deal_start) payload.flash_deal_start = new Date(data.flash_deal_start).toISOString();
        if (data.flash_deal_end) payload.flash_deal_end = new Date(data.flash_deal_end).toISOString();
        if (data.flash_deal_price != null) payload.flash_deal_price = data.flash_deal_price;
      }
      if (data.is_trending) payload.is_trending = true;
      const res = await productsAPI.createProduct(payload);
      return res.data;
    },
    onSuccess: async (product) => {
      // Upload images if any
      if (selectedFiles.length > 0 && product.slug) {
        setUploadingImages(true);
        try {
          const uploadRes = await productsAPI.uploadProductImages(product.slug, selectedFiles);
          console.log('Images uploaded after product creation:', uploadRes.data);
          queryClient.invalidateQueries({ queryKey: ['admin-products'] });
          queryClient.invalidateQueries({ queryKey: ['product', product.slug] });
        } catch (error: any) {
          console.error('Image upload error:', error);
          alert(`Product created but image upload failed: ${error.response?.data?.detail || error.message}`);
        } finally {
          setUploadingImages(false);
          setSelectedFiles([]);
          setImagePreview([]);
          // Revoke all preview URLs
          imagePreview.forEach((url) => URL.revokeObjectURL(url));
        }
      }
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      closeModal();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ slug, data }: { slug: string; data: ProductForm }) => {
      const payload: any = {
        name: data.name,
        description: data.description,
        category_id: Number(data.category_id),
        is_active: data.is_active,
      };
      if (data.is_flash_deal) {
        payload.is_flash_deal = true;
        if (data.flash_deal_start) payload.flash_deal_start = new Date(data.flash_deal_start).toISOString();
        if (data.flash_deal_end) payload.flash_deal_end = new Date(data.flash_deal_end).toISOString();
        if (data.flash_deal_price != null && !Number.isNaN(data.flash_deal_price)) payload.flash_deal_price = data.flash_deal_price;
      } else {
        payload.is_flash_deal = false;
        payload.flash_deal_start = null;
        payload.flash_deal_end = null;
        payload.flash_deal_price = null;
      }
      if (data.is_trending != null) payload.is_trending = data.is_trending;
      return productsAPI.updateProduct(slug, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      closeModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (slug: string) => productsAPI.deleteProduct(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  const uploadImagesMutation = useMutation({
    mutationFn: async ({ productSlug, files }: { productSlug: string; files: File[] }) => {
      const res = await productsAPI.uploadProductImages(productSlug, files);
      return res.data;
    },
    onSuccess: (data) => {
      console.log('Images uploaded:', data);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      alert('Images uploaded successfully!');
      setSelectedFiles([]);
      setImagePreview([]);
      imagePreview.forEach((url) => URL.revokeObjectURL(url));
    },
    onError: (error: any) => {
      console.error('Upload error:', error);
      alert(`Failed to upload images: ${error.response?.data?.detail || error.message}`);
    },
  });

  const toDatetimeLocal = (iso: string | null | undefined) => {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openModal = (product?: any) => {
    if (product) {
      setEditingProduct(product);
      setValue('name', product.name);
      setValue('description', product.description || '');
      setValue('category_id', product.category_id);
      setValue('is_active', product.is_active);
      setValue('is_flash_deal', !!product.is_flash_deal);
      setValue('flash_deal_start', toDatetimeLocal(product.flash_deal_start));
      setValue('flash_deal_end', toDatetimeLocal(product.flash_deal_end));
      setValue('flash_deal_price', product.flash_deal_price != null ? parseFloat(product.flash_deal_price) : undefined);
      setValue('is_trending', !!product.is_trending);
      setSelectedFiles([]);
      setImagePreview([]);
    } else {
      setEditingProduct(null);
      reset({
        name: '',
        description: '',
        category_id: categories[0]?.id || 1,
        is_active: true,
        price: 99.99,
        sku: `SKU-${Date.now()}`,
        stock_quantity: 10,
        is_flash_deal: false,
        is_trending: false,
      });
      setSelectedFiles([]);
      setImagePreview([]);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    reset();
    setSelectedFiles([]);
    // Revoke all preview URLs
    imagePreview.forEach((url) => URL.revokeObjectURL(url));
    setImagePreview([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onSubmit = (data: ProductForm) => {
    if (editingProduct) {
      updateMutation.mutate({ slug: editingProduct.slug, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (slug: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      deleteMutation.mutate(slug);
    }
  };

  const handleUploadImages = (productSlug: string) => {
    if (selectedFiles.length === 0) {
      alert('Please select images to upload');
      return;
    }
    uploadImagesMutation.mutate({ productSlug, files: selectedFiles });
  };

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const applySearch = () => setSearch(searchInput.trim());
  const hasMore = products.length === PAGE_SIZE;
  const startItem = (page - 1) * PAGE_SIZE + 1;
  const endItem = startItem + products.length - 1;

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-2xl font-black text-slate-900">Products</h1>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applySearch()}
              placeholder="Search products..."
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
            Add Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-slate-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Image</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Category</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Price</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-black text-slate-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {products.map((product: any) => {
              // Get first image from product-level images or variant images
              const productImage = product.images?.[0]?.url;
              const variantImage = product.variants?.[0]?.images?.[0]?.url;
              const firstImage = productImage || variantImage;
              
              // Construct image URL
              const imageUrl = firstImage 
                ? (firstImage.startsWith('http') 
                    ? firstImage 
                    : firstImage.startsWith('/') 
                      ? `${API_URL}${firstImage}`
                      : `${API_URL}/${firstImage}`)
                : null;

              return (
                <tr key={product.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{product.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        className="h-10 w-10 rounded-lg object-cover"
                        onError={(e) => {
                          // Fallback if image fails to load
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const parent = target.parentElement;
                          if (parent) {
                            parent.innerHTML = '<div class="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-500">No Img</div>';
                          }
                        }}
                      />
                    ) : (
                      <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-500">
                        No Img
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{product.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {categories.find((c: any) => c.id === product.category_id)?.name || product.category_id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                    {formatPrice(parseFloat(product.variants?.[0]?.price || '0'))}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-black rounded-full ${
                        product.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {product.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => openModal(product)}
                      className="text-[#2A7B9B] hover:text-blue-700 mr-4"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button onClick={() => handleDelete(product.slug)} className="text-red-600 hover:text-red-700">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-500">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Showing {products.length === 0 ? 0 : startItem}–{endItem}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 overflow-y-auto py-10">
          <div className="bg-white rounded-2xl p-8 w-full max-w-2xl my-auto shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-black mb-6 text-slate-900">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Name</label>
                  <input
                    {...register('name', { required: 'Name is required' })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
                  <select
                    {...register('category_id')}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  >
                    {categories.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
                <textarea
                  {...register('description')}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  rows={3}
                />
              </div>

              {/* Image Upload Section */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Product Images (JPG, PNG, JPEG - Max 1MB each)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  multiple
                  onChange={handleFileSelect}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Select multiple images. Each image must be under 1MB. Only JPG, JPEG, and PNG formats are allowed.
                </p>
                
                {/* Image Previews */}
                {imagePreview.length > 0 && (
                  <div className="mt-4 grid grid-cols-4 gap-4">
                    {imagePreview.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg border-2 border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {(selectedFiles[index].size / 1024).toFixed(0)}KB
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload images for existing product */}
                {editingProduct && selectedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleUploadImages(editingProduct.slug)}
                    disabled={uploadImagesMutation.isPending}
                    className="mt-2 px-4 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition disabled:opacity-50"
                  >
                    {uploadImagesMutation.isPending ? 'Uploading...' : 'Upload Images'}
                  </button>
                )}
              </div>

              {!editingProduct && (
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <h3 className="font-bold mb-3 text-gray-700">Initial Variant Details</h3>
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Price (Rs)</label>
                      <input
                        type="number"
                        step="0.01"
                        {...register('price', { required: !editingProduct })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Stock Quantity</label>
                      <input
                        type="number"
                        {...register('stock_quantity', { required: !editingProduct })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="block text-sm font-bold text-gray-700 mb-2">SKU</label>
                    <input
                      {...register('sku', { required: !editingProduct })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-6 flex-wrap">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    {...register('is_active')}
                    className="h-4 w-4 text-[#2A7B9B] focus:ring-[#2A7B9B] border-gray-300 rounded"
                  />
                  <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900 font-bold">
                    Active Product
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_trending"
                    {...register('is_trending')}
                    className="h-4 w-4 text-[#2A7B9B] focus:ring-[#2A7B9B] border-gray-300 rounded"
                  />
                  <label htmlFor="is_trending" className="ml-2 block text-sm text-gray-900 font-bold">
                    Trending
                  </label>
                </div>
              </div>

              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                <h3 className="font-bold mb-3 text-gray-700 flex items-center gap-2">
                  <span className="text-amber-600">Flash Deal</span>
                </h3>
                <div className="flex items-center mb-3">
                  <input
                    type="checkbox"
                    id="is_flash_deal"
                    {...register('is_flash_deal')}
                    className="h-4 w-4 text-amber-600 focus:ring-amber-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_flash_deal" className="ml-2 block text-sm text-gray-900 font-bold">
                    Enable as Flash Deal (limited time offer)
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Start (UTC)</label>
                    <input
                      type="datetime-local"
                      {...register('flash_deal_start')}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-amber-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">End (UTC)</label>
                    <input
                      type="datetime-local"
                      {...register('flash_deal_end')}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-amber-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Deal Price (Rs)</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('flash_deal_price', { valueAsNumber: true })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-amber-400 outline-none"
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </div>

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
                  disabled={createMutation.isPending || updateMutation.isPending || uploadingImages}
                  className="px-6 py-3 bg-[#2A7B9B] text-white rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {uploadingImages
                    ? 'Uploading Images...'
                    : createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingProduct
                    ? 'Update Product'
                    : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
