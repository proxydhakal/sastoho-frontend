import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { productsAPI, cartAPI } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { sessionManager } from '../../lib/sessionManager';
import { API_URL } from '../../lib/constants';
import SuccessModal from '../../components/SuccessModal';

export default function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  useAuthStore();

  const page = parseInt(searchParams.get('page') || '1');
  const categorySlug = searchParams.get('category') || undefined;
  const search = searchParams.get('search') || '';
  
  // Handle flash_deals parameter: accept 'true', '1', or 'yes' as true
  const flashDealsParam = searchParams.get('flash_deals');
  const flashDeals = flashDealsParam === 'true' || flashDealsParam === '1' || flashDealsParam === 'yes';
  
  // Handle trending parameter: accept 'true', '1', or 'yes' as true
  const trendingParam = searchParams.get('trending');
  const trending = trendingParam === 'true' || trendingParam === '1' || trendingParam === 'yes';
  
  // Note: If parameter is '0' or 'false', it will be false (correct behavior)
  
  const limit = 12;

  const [searchInput, setSearchInput] = useState(search);
  const [_mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [addedProductName, setAddedProductName] = useState('');

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await productsAPI.getCategories();
      return res.data;
    },
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', page, categorySlug, search, flashDeals, trending],
    queryFn: async () => {
      const skip = (page - 1) * limit;
      const res = await productsAPI.getProducts({
        skip,
        limit,
        category_slug: categorySlug,
        search: search || undefined,
        // Always send boolean values (true/false), not undefined
        // Backend will handle conversion from boolean to proper filter
        flash_deals_only: flashDeals ? true : undefined,
        trending_only: trending ? true : undefined,
      });
      return res.data;
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async ({ variantId, productName }: { variantId: number; productName: string }) => {
      setAddedProductName(productName);
      return cartAPI.addItem(variantId, 1);
    },
    onSuccess: (response) => {
      const cart = response?.data;
      if (cart?.session_id) {
        sessionManager.setSessionId(cart.session_id);
      }
      queryClient.setQueryData(['cart'], cart ?? null);
      setShowSuccessModal(true);
    },
    onError: () => {
      alert('Failed to add to cart. Please try again.');
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.set('search', searchInput);
      newParams.set('page', '1');
      return newParams;
    });
  };

  const handleCategoryChange = (slug: string | null) => {
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      if (slug) newParams.set('category', slug);
      else newParams.delete('category');
      newParams.set('page', '1');
      return newParams;
    });
  };

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const getProductImage = (product: any) => {
    // Check product-level images first
    if (product.images && product.images.length > 0) {
      const imgUrl = product.images[0].url;
      return imgUrl.startsWith('http') ? imgUrl : `${API_URL}/${imgUrl}`;
    }
    // Then check variant images
    if (product.variants && product.variants.length > 0) {
      const variant = product.variants[0];
      if (variant.images && variant.images.length > 0) {
        const imgUrl = variant.images[0].url;
        return imgUrl.startsWith('http') ? imgUrl : `${API_URL}/${imgUrl}`;
      }
    }
    // Default fallback
    return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format';
  };

  const getProductPrice = (product: any) => {
    if (product.variants && product.variants.length > 0) {
      return parseFloat(product.variants[0].price);
    }
    return 0;
  };

  return (
    <>
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        message="Product added successfully to cart!"
        productName={addedProductName}
      />
      <div className="bg-gray-50 text-gray-900">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <nav className="flex text-xs text-gray-400 font-bold uppercase tracking-widest mb-4">
            <Link to="/" className="hover:text-[#2A7B9B]">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-gray-600">All Products</span>
          </nav>
          <h1 className="text-3xl font-black text-gray-900">Explore Collections</h1>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-8">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-gray-900 mb-4">Categories</h3>
                <div className="space-y-2">
                  <label className="flex items-center group cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!categorySlug}
                      onChange={() => handleCategoryChange(null)}
                      className="w-4 h-4 border-gray-300 rounded text-[#2A7B9B] focus:ring-[#2A7B9B]"
                    />
                    <span className="ml-3 text-sm text-gray-600 group-hover:text-[#2A7B9B] transition">All</span>
                  </label>
                  {categories.map((cat: any) => (
                    <label key={cat.id} className="flex items-center group cursor-pointer">
                      <input
                        type="checkbox"
                        checked={categorySlug === cat.slug}
                        onChange={() => handleCategoryChange(cat.slug)}
                        className="w-4 h-4 border-gray-300 rounded text-[#2A7B9B] focus:ring-[#2A7B9B]"
                      />
                      <span className="ml-3 text-sm text-gray-600 group-hover:text-[#2A7B9B] transition">
                        {cat.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-grow">
            <div className="flex flex-wrap items-center justify-between mb-8 gap-4">
              <p className="text-sm text-gray-500 font-medium">
                Showing <span className="text-gray-900 font-bold">{products.length}</span> products
              </p>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden flex items-center space-x-2 bg-white border px-4 py-2 rounded-xl text-sm font-bold hover:bg-gray-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  <span>Filters</span>
                </button>
                <form onSubmit={handleSearch} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="bg-white border border-gray-200 text-sm font-bold rounded-xl py-2 pl-4 pr-10 focus:ring-[#2A7B9B] focus:border-[#2A7B9B] outline-none"
                  />
                  <button type="submit" className="bg-[#2A7B9B] text-white px-4 py-2 rounded-xl text-sm font-bold">
                    Search
                  </button>
                </form>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-12">Loading products...</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
                  {products.map((product: any) => (
                    <div key={product.id} className="group bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-2xl transition duration-500">
                      <Link to={`/products/${product.slug}`} className="relative h-64 overflow-hidden bg-gray-100 block">
                        <div
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                          style={{ backgroundImage: `url('${getProductImage(product)}')` }}
                        ></div>
                      </Link>
                      <div className="p-6">
                        <Link to={`/products/${product.slug}`}>
                          <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#2A7B9B] transition">
                            {product.name}
                          </h3>
                        </Link>
                        <div className="flex items-center space-x-1 mb-4">
                          <span className="text-yellow-400 text-xs">★★★★</span>
                          <span className="text-gray-300 text-xs">★</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xl font-black text-gray-900">
                              {formatPrice(getProductPrice(product))}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              if (product.variants && product.variants[0]) {
                                addToCartMutation.mutate({ 
                                  variantId: product.variants[0].id,
                                  productName: product.name
                                });
                              }
                            }}
                            disabled={!product.variants?.[0] || addToCartMutation.isPending}
                            className="bg-gray-100 text-gray-900 p-3 rounded-2xl hover:bg-[#2A7B9B] hover:text-white transition shadow-sm disabled:opacity-50"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {products.length === 0 && (
                  <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                    No products found matching your criteria.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
    </>
  );
}
