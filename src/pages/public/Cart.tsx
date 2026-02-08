import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { cartAPI, promoAPI } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { ROUTES, API_URL } from '../../lib/constants';
import Toast from '../../components/Toast';

interface AppliedPromo {
  code: string;
  discountAmount: number;
  message?: string;
}

export default function Cart() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const { data: cart, isLoading, error } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      try {
        // Session ID is automatically handled by apiClient interceptor
        const res = await cartAPI.getCart();
        return res.data || { items: [], id: 0, user_id: null, session_id: null };
      } catch (error: any) {
        // Return empty cart for any error to prevent page crash
        console.error('Error fetching cart:', error);
        return { items: [], id: 0, user_id: null, session_id: null };
      }
    },
    retry: 1,
    retryDelay: 1000,
    // Ensure we always have a cart object, even if undefined
    placeholderData: { items: [], id: 0, user_id: null, session_id: null },
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      // Session ID is automatically handled by apiClient interceptor
      return cartAPI.updateItem(itemId, quantity);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      setToast({ message: 'Cart updated successfully', type: 'success' });
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to update cart. Please try again.';
      setToast({ message: errorMessage, type: 'error' });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (itemId: number) => {
      // Session ID is automatically handled by apiClient interceptor
      return cartAPI.removeItem(itemId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      setToast({ message: 'Item removed from cart', type: 'success' });
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to remove item. Please try again.';
      setToast({ message: errorMessage, type: 'error' });
    },
  });

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  // Clear applied promo when cart total/items change so user re-applies if needed
  const safeCart = cart || { items: [], id: 0, user_id: null, session_id: null };
  const cartTotal = (safeCart.items || []).reduce((sum: number, item: any) => {
    const price = parseFloat(item.variant?.price || '0');
    return sum + price * item.quantity;
  }, 0);
  useEffect(() => {
    setAppliedPromo(null);
    setVoucherError(null);
  }, [cartTotal]);

  const validateVoucherMutation = useMutation({
    mutationFn: async () => {
      if (!voucherCode.trim()) throw new Error('Enter a voucher code');
      const res = await promoAPI.validatePromoCode(voucherCode.trim(), cartTotal);
      return res.data;
    },
    onSuccess: (data: { valid: boolean; discount_amount?: number; message?: string }) => {
      if (data.valid && data.discount_amount != null) {
        setAppliedPromo({
          code: voucherCode.trim().toUpperCase(),
          discountAmount: Number(data.discount_amount),
          message: data.message,
        });
        setVoucherError(null);
        setToast({ message: data.message || 'Voucher applied', type: 'success' });
      } else {
        setAppliedPromo(null);
        setVoucherError(data.message || 'Invalid or expired voucher');
      }
    },
    onError: (error: any) => {
      const msg = error.response?.data?.detail || error.message || 'Could not validate voucher';
      setAppliedPromo(null);
      setVoucherError(typeof msg === 'string' ? msg : 'Could not validate voucher');
    },
  });

  const removeVoucher = () => {
    setAppliedPromo(null);
    setVoucherCode('');
    setVoucherError(null);
  };

  const getProductImage = (item: any) => {
    // Check product-level images first
    if (item.variant?.product?.images && item.variant.product.images.length > 0) {
      const imgUrl = item.variant.product.images[0].url;
      return imgUrl.startsWith('http') ? imgUrl : `${API_URL}/${imgUrl}`;
    }
    // Then check variant images
    if (item.variant?.images && item.variant.images.length > 0) {
      const imgUrl = item.variant.images[0].url;
      return imgUrl.startsWith('http') ? imgUrl : `${API_URL}/${imgUrl}`;
    }
    // Default fallback
    return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const items = safeCart.items || [];
  const total = cartTotal;
  const totalAfterDiscount = appliedPromo ? Math.max(0, total - appliedPromo.discountAmount) : total;

  return (
    <div className="bg-gray-50 min-h-screen">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-black text-gray-900 mb-8">Shopping Cart</h1>

        {items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl">
            <p className="text-gray-500 mb-4 text-lg">Your cart is empty</p>
            <Link
              to={ROUTES.PRODUCTS}
              className="inline-block bg-[#2A7B9B] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item: any) => (
                <div key={item.id} className="bg-white p-6 rounded-3xl shadow-md flex gap-6">
                  <Link to={item.variant?.product?.slug ? `/products/${item.variant.product.slug}` : ROUTES.PRODUCTS} className="w-24 h-24 bg-gray-200 rounded-2xl flex-shrink-0 overflow-hidden">
                    <img src={getProductImage(item)} alt={item.variant?.product?.name || 'Product'} className="w-full h-full object-cover" />
                  </Link>

                  <div className="flex-1">
                    <Link to={item.variant?.product?.slug ? `/products/${item.variant.product.slug}` : ROUTES.PRODUCTS}>
                      <h3 className="font-bold text-lg mb-2 hover:text-[#2A7B9B] transition">
                        {item.variant?.product?.name || 'Product'}
                      </h3>
                    </Link>
                    <p className="text-gray-600 mb-2">{formatPrice(parseFloat(item.variant?.price || '0'))}</p>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center border-2 border-gray-100 rounded-xl px-2">
                        <button
                          onClick={() => updateQuantityMutation.mutate({ itemId: item.id, quantity: Math.max(1, item.quantity - 1) })}
                          className="p-2 text-gray-400 hover:text-[#2A7B9B]"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4" />
                          </svg>
                        </button>
                        <span className="font-bold px-3">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantityMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                          className="p-2 text-gray-400 hover:text-[#2A7B9B]"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                          </svg>
                        </button>
                      </div>

                      <button
                        onClick={() => removeItemMutation.mutate(item.id)}
                        className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="text-right font-black text-lg">
                    {formatPrice(parseFloat(item.variant?.price || '0') * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="bg-white p-6 rounded-3xl shadow-md h-fit sticky top-24">
              <h2 className="text-xl font-black mb-4">Order Summary</h2>

              {/* Voucher / Discount */}
              <div className="mb-4">
                {appliedPromo ? (
                  <div className="flex items-center justify-between gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                    <span className="text-sm font-bold text-green-800">
                      Voucher <strong>{appliedPromo.code}</strong> applied (−{formatPrice(appliedPromo.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={removeVoucher}
                      className="text-green-700 hover:text-green-900 text-sm font-semibold underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={(e) => {
                        setVoucherCode(e.target.value.toUpperCase());
                        setVoucherError(null);
                      }}
                      placeholder="Voucher or promo code"
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => validateVoucherMutation.mutate()}
                      disabled={validateVoucherMutation.isPending || !voucherCode.trim() || !isAuthenticated}
                      className="px-4 py-2 bg-gray-800 text-white text-sm font-bold rounded-xl hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {validateVoucherMutation.isPending ? '…' : 'Apply'}
                    </button>
                  </div>
                )}
                {voucherError && (
                  <p className="mt-1 text-sm text-red-600">{voucherError}</p>
                )}
                {!isAuthenticated && items.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">Login to apply a voucher.</p>
                )}
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-bold">{formatPrice(total)}</span>
                </div>
                {appliedPromo && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span className="font-bold">−{formatPrice(appliedPromo.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping</span>
                  <span className="text-green-600 font-bold">Free</span>
                </div>
                <div className="border-t pt-3 flex justify-between font-black text-xl">
                  <span>Total</span>
                  <span className="text-[#2A7B9B]">{formatPrice(totalAfterDiscount)}</span>
                </div>
              </div>

              {!isAuthenticated && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                  <Link to={ROUTES.LOGIN} className="font-bold underline">
                    Login
                  </Link> to checkout
                </div>
              )}

              <button
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate(ROUTES.LOGIN);
                    return;
                  }
                  navigate(ROUTES.CHECKOUT, {
                    state: appliedPromo ? { promoCode: appliedPromo.code } : undefined,
                  });
                }}
                className="w-full bg-[#2A7B9B] text-white font-bold py-4 rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
