import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsAPI, cartAPI, wishlistAPI, reviewsAPI } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { sessionManager } from '../../lib/sessionManager';
import { ROUTES, API_URL } from '../../lib/constants';
import Toast from '../../components/Toast';

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'reviews'>('reviews');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      if (!slug) throw new Error('Slug is required');
      const res = await productsAPI.getProduct(slug);
      return res.data;
    },
    enabled: !!slug,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', slug],
    queryFn: async () => {
      if (!slug) return [];
      try {
        const res = await reviewsAPI.getReviews(slug);
        return res.data;
      } catch (e) {
        return [];
      }
    },
    enabled: !!slug,
  });

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      if (!product?.variants?.[selectedVariant]) throw new Error('No variant selected');
      // Session ID is automatically handled by apiClient interceptor
      return cartAPI.addItem(product.variants[selectedVariant].id, quantity);
    },
    onSuccess: (response) => {
      const cart = response?.data;
      if (cart?.session_id) {
        sessionManager.setSessionId(cart.session_id);
      }
      // Update cart cache immediately so cart page and header show new item
      queryClient.setQueryData(['cart'], cart ?? null);
      setToast({ message: `"${product.name}" added successfully to cart!`, type: 'success' });
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to add to cart. Please try again.';
      setToast({ message: errorMessage, type: 'error' });
    },
  });

  const addToWishlistMutation = useMutation({
    mutationFn: async () => {
      if (!product?.variants?.[selectedVariant]) throw new Error('No variant selected');
      return wishlistAPI.addItem(product.variants[selectedVariant].id);
    },
    onSuccess: () => {
      alert('Added to wishlist!');
    },
    onError: () => {
      alert('Failed to add to wishlist');
    },
  });

  const createReviewMutation = useMutation({
    mutationFn: async () => {
      if (!slug) throw new Error('Product slug is required');
      if (!isAuthenticated) {
        navigate(ROUTES.LOGIN);
        throw new Error('Please login to submit a review');
      }
      return reviewsAPI.createReview(slug, {
        rating: reviewRating,
        comment: reviewComment,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
      setReviewComment('');
      setReviewRating(5);
      setToast({ message: 'Review submitted successfully!', type: 'success' });
    },
    onError: (error: any) => {
      console.error('Review submission error:', error);
      let errorMessage = 'Failed to submit review. Please try again.';
      
      if (error.response) {
        // Server responded with error
        if (error.response.status === 401) {
          errorMessage = 'Please login to submit a review';
          navigate(ROUTES.LOGIN);
        } else if (error.response.status === 404) {
          errorMessage = 'Product not found';
        } else {
          errorMessage = error.response.data?.detail || error.response.data?.message || errorMessage;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setToast({ message: errorMessage, type: 'error' });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return <div className="text-center py-12">Product not found</div>;
  }

  const variant = product.variants?.[selectedVariant];
  const variantImages = variant?.images || [];
  const productImages = product.images || [];
  const defaultImage = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&q=80';
  
  // Get all images: product-level images first, then variant images, then all variant images
  const allVariantImages = product.variants?.flatMap((v: any) => v.images || []) || [];
  const allImages = [
    ...productImages.map((img: any) => img.url),
    ...variantImages.map((img: any) => img.url),
    ...allVariantImages.map((img: any) => img.url)
  ];
  
  // Remove duplicates and construct full URLs
  const uniqueImages = Array.from(new Set(allImages));
  const displayImages = uniqueImages.length > 0 
    ? uniqueImages.map((url: string) => url.startsWith('http') ? url : `${API_URL}/${url}`)
    : [defaultImage];
  
  // Reset active image when variant changes
  if (activeImage >= displayImages.length) {
    setActiveImage(0);
  }

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="bg-gray-50 text-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <nav className="flex text-xs text-gray-500 font-medium space-x-2">
          <Link to="/" className="hover:text-[#2A7B9B]">Home</Link>
          <span>/</span>
          <Link to={ROUTES.PRODUCTS} className="hover:text-[#2A7B9B]">Products</Link>
          <span>/</span>
          <span className="text-gray-900">{product.name}</span>
        </nav>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="lg:grid lg:grid-cols-2 lg:gap-x-12 lg:items-start">
          {/* Images Slider */}
          <div className="flex flex-col-reverse lg:flex-col gap-4">
            {/* Main Image Display */}
            <div className="aspect-square bg-gray-100 rounded-3xl overflow-hidden relative group">
              <img
                src={displayImages[activeImage]?.startsWith('http') ? displayImages[activeImage] : `${API_URL}/${displayImages[activeImage]}`}
                alt={product.name}
                className="w-full h-full object-cover object-center transition duration-500 group-hover:scale-105"
              />
              {/* Navigation Arrows */}
              {displayImages.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImage((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1))}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-lg transition"
                    aria-label="Previous image"
                  >
                    <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setActiveImage((prev) => (prev === displayImages.length - 1 ? 0 : prev + 1))}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-lg transition"
                    aria-label="Next image"
                  >
                    <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </>
              )}
              {/* Image Counter */}
              {displayImages.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1 rounded-full text-sm font-bold">
                  {activeImage + 1} / {displayImages.length}
                </div>
              )}
            </div>
            
            {/* Thumbnail Strip */}
            {displayImages.length > 1 && (
              <div className="flex gap-4 overflow-x-auto pb-2 lg:pb-0" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {displayImages.map((img: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => setActiveImage(index)}
                    className={`relative h-20 w-20 sm:h-24 sm:w-24 flex-shrink-0 rounded-2xl overflow-hidden bg-gray-100 transition-all ${
                      activeImage === index 
                        ? 'ring-2 ring-[#2A7B9B] ring-offset-2 scale-105' 
                        : 'opacity-70 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    <img 
                      src={img?.startsWith('http') ? img : `${API_URL}/${img}`} 
                      alt={`Thumbnail ${index + 1}`} 
                      className="w-full h-full object-cover object-center" 
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="mt-10 px-4 sm:px-0 sm:mt-16 lg:mt-0">
            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-gray-900 mb-3">{product.name}</h1>

            <div className="flex items-center mb-5">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className={`w-5 h-5 flex-shrink-0 ${i < Math.round(averageRating) ? 'text-yellow-400' : 'text-gray-300'}`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="ml-2 text-sm text-gray-500 font-medium">({reviews.length} Reviews)</p>
            </div>

            {variant && (
              <>
                <div className="flex items-end gap-3 mb-8">
                  <p className="text-4xl font-black text-gray-900">{formatPrice(parseFloat(variant.price))}</p>
                </div>

                <p className="text-gray-600 leading-relaxed mb-8">{product.description || 'No description available.'}</p>

                {/* Variant Selection */}
                {product.variants && product.variants.length > 1 && (
                  <div className="border-t border-b border-gray-100 py-6 mb-8 space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 mb-3">
                        Select Variant:
                      </h3>
                      <select
                        value={selectedVariant}
                        onChange={(e) => setSelectedVariant(Number(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      >
                        {product.variants.map((v: any, idx: number) => (
                          <option key={v.id} value={idx}>
                            {v.sku} - {formatPrice(parseFloat(v.price))}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Quantity and Actions */}
                <div className="flex flex-col sm:flex-row gap-4 mb-8">
                  <div className="flex items-center border-2 border-gray-100 rounded-xl px-3 sm:w-32 justify-between">
                    <button
                      onClick={() => quantity > 1 && setQuantity(quantity - 1)}
                      className="p-2 text-gray-400 hover:text-[#2A7B9B]"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4" />
                      </svg>
                    </button>
                    <span className="font-bold text-lg">{quantity}</span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="p-2 text-gray-400 hover:text-[#2A7B9B]"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      if (!isAuthenticated) {
                        navigate(ROUTES.LOGIN);
                        return;
                      }
                      addToCartMutation.mutate();
                    }}
                    disabled={!variant || variant.stock_quantity === 0 || addToCartMutation.isPending}
                    className="flex-1 bg-[#2A7B9B] text-white font-bold text-lg py-4 px-8 rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition transform hover:-translate-y-1 flex justify-center items-center disabled:opacity-50"
                  >
                    <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                    Add to Cart
                  </button>
                  <button
                    onClick={() => {
                      if (!isAuthenticated) {
                        navigate(ROUTES.LOGIN);
                        return;
                      }
                      addToWishlistMutation.mutate();
                    }}
                    className="p-4 border-2 border-gray-100 text-gray-400 rounded-xl hover:text-red-500 hover:border-red-100 hover:bg-red-50 transition"
                  >
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center text-xs font-medium text-gray-500">
                  <div className="flex flex-col items-center p-3 bg-blue-50 rounded-lg">
                    <svg className="w-6 h-6 text-[#2A7B9B] mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>2 Year Warranty</span>
                  </div>
                  <div className="flex flex-col items-center p-3 bg-blue-50 rounded-lg">
                    <svg className="w-6 h-6 text-[#2A7B9B] mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Free Shipping</span>
                  </div>
                  <div className="flex flex-col items-center p-3 bg-blue-50 rounded-lg">
                    <svg className="w-6 h-6 text-[#2A7B9B] mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>Secure Payment</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-16 md:mt-24">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('description')}
                className={`whitespace-nowrap py-4 px-1 border-b-4 font-bold text-lg transition ${
                  activeTab === 'description' ? 'border-[#2A7B9B] text-[#2A7B9B]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Description
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`whitespace-nowrap py-4 px-1 border-b-4 font-bold text-lg transition ${
                  activeTab === 'reviews' ? 'border-[#2A7B9B] text-[#2A7B9B]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Reviews ({reviews.length})
              </button>
            </nav>
          </div>

          <div className="py-8">
            {activeTab === 'description' && (
              <div className="prose max-w-none text-gray-600">
                <p className="text-lg">{product.description || 'No description available.'}</p>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="grid md:grid-cols-12 gap-8">
                <div className="md:col-span-4 bg-white p-8 rounded-3xl border border-gray-100 h-min sticky top-24">
                  <h3 className="text-2xl font-black mb-4">Customer Reviews</h3>
                  <div className="flex items-center mb-4">
                    <span className="text-5xl font-black text-gray-900 mr-3">{averageRating.toFixed(1)}</span>
                    <div>
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className="text-xl">
                            {i < Math.round(averageRating) ? '★' : '☆'}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-gray-500 font-medium mt-1">Based on {reviews.length} reviews</p>
                    </div>
                  </div>
                  {isAuthenticated && (
                    <button
                      onClick={() => {
                        if (reviewComment.trim()) {
                          createReviewMutation.mutate();
                        }
                      }}
                      disabled={!reviewComment.trim() || createReviewMutation.isPending}
                      className="w-full bg-gray-900 text-white font-bold py-3 rounded-xl hover:bg-[#2A7B9B] transition disabled:opacity-50"
                    >
                      Write a Review
                    </button>
                  )}
                </div>

                <div className="md:col-span-8 space-y-6">
                  {isAuthenticated && (
                    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm mb-6">
                      <h4 className="font-bold mb-4">Write a Review</h4>
                      <div className="mb-4">
                        <label className="block text-sm font-medium mb-2">Rating</label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <button
                              key={rating}
                              onClick={() => setReviewRating(rating)}
                              className={`text-2xl ${rating <= reviewRating ? 'text-yellow-400' : 'text-gray-300'}`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Write your review..."
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl mb-4 focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                        rows={4}
                      />
                      <button
                        onClick={() => createReviewMutation.mutate()}
                        disabled={!reviewComment.trim() || createReviewMutation.isPending}
                        className="bg-[#2A7B9B] text-white px-6 py-2 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
                      >
                        Submit Review
                      </button>
                    </div>
                  )}

                  {reviews.length === 0 ? (
                    <p className="text-gray-500 italic">No reviews yet. Be the first to review!</p>
                  ) : (
                    reviews.map((review: any) => (
                      <div key={review.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center">
                            <div className="w-12 h-12 rounded-full mr-4 bg-blue-100 flex items-center justify-center font-bold text-[#2A7B9B]">
                              {(review.user?.full_name || 'U')[0].toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-gray-900">{review.user?.full_name || 'Anonymous'}</h4>
                              <div className="flex items-center text-sm">
                                <span className="text-yellow-400">
                                  {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                                </span>
                                <span className="mx-2 text-gray-300">•</span>
                                <span className="text-gray-500">
                                  {new Date(review.created_at || Date.now()).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <p className="text-gray-600 leading-relaxed">{review.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
    </>
  );
}
