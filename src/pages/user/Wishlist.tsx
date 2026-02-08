import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { wishlistAPI, cartAPI } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { ROUTES } from '../../lib/constants';

export default function Wishlist() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const sessionId = localStorage.getItem('session_id');

  const { data: wishlist, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => {
      const res = await wishlistAPI.getWishlist();
      return res.data;
    },
    enabled: isAuthenticated,
  });

  const removeFromWishlistMutation = useMutation({
    mutationFn: async (variantId: number) => {
      return wishlistAPI.removeItem(variantId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async (variantId: number) => {
      return cartAPI.addItem(variantId, 1, isAuthenticated ? undefined : sessionId || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      alert('Added to cart!');
    },
  });

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const getProductImage = (variant: any) => {
    if (variant?.images && variant.images.length > 0) {
      return variant.images[0].url;
    }
    return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const items = wishlist?.items || [];

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-black text-gray-900 mb-8">My Wishlist</h1>

        {items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl">
            <p className="text-gray-500 mb-4 text-lg">Your wishlist is empty.</p>
            <Link
              to={ROUTES.PRODUCTS}
              className="inline-block bg-[#2A7B9B] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {items.map((item: any) => {
              const product = item.product_variant?.product || {};
              const variant = item.product_variant || {};
              return (
                <div key={item.id} className="group bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-2xl transition duration-500">
                  <Link to={`/products/${product.slug || product.id}`} className="relative h-64 overflow-hidden bg-gray-100 block">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                      style={{ backgroundImage: `url('${getProductImage(variant)}')` }}
                    ></div>
                  </Link>
                  <div className="p-6">
                    <Link to={`/products/${product.slug || product.id}`}>
                      <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#2A7B9B] transition">
                        {product.name || 'Product'}
                      </h3>
                    </Link>
                    <p className="text-xl font-black text-[#2A7B9B] mb-4">
                      {formatPrice(parseFloat(variant.price || '0'))}
                    </p>

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          if (variant.id) {
                            addToCartMutation.mutate(variant.id);
                          }
                        }}
                        disabled={addToCartMutation.isPending}
                        className="flex-1 bg-[#2A7B9B] text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-700 transition text-sm disabled:opacity-50"
                      >
                        Add to Cart
                      </button>
                      <button
                        onClick={() => {
                          if (variant.id) {
                            removeFromWishlistMutation.mutate(variant.id);
                          }
                        }}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition"
                        title="Remove"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
