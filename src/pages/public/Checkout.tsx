import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { cartAPI, ordersAPI, addressAPI, promoAPI } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { ROUTES } from '../../lib/constants';
import Toast from '../../components/Toast';

interface AppliedPromo {
  code: string;
  discountAmount: number;
  message?: string;
}

interface Address {
  id: number;
  full_name: string;
  phone_number: string;
  street: string;
  city: string;
  state?: string;
  postal_code?: string;
  country: string;
  is_default: boolean;
  address_type: string;
}

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const sessionId = localStorage.getItem('session_id');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [useCustomAddress, setUseCustomAddress] = useState(false);
  const [voucherCode, setVoucherCode] = useState(() => (location.state as any)?.promoCode ?? '');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'esewa' | 'khalti'>('cod');

  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Nepal',
  });

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      try {
        const res = await cartAPI.getCart(isAuthenticated ? undefined : sessionId || undefined);
        return res.data;
      } catch (error: any) {
        if (error.response?.status === 404) {
          return { items: [] };
        }
        throw error;
      }
    },
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const res = await addressAPI.getAddresses();
      return res.data;
    },
    enabled: isAuthenticated,
  });

  // Set default address on load
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId && !useCustomAddress) {
      const defaultAddr = addresses.find((a: Address) => a.is_default);
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr.id);
      } else {
        setSelectedAddressId(addresses[0].id);
      }
    }
  }, [addresses, selectedAddressId, useCustomAddress]);

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!isAuthenticated) {
        throw new Error('Please login to place an order');
      }

      const orderData: any = {
        payment_method: paymentMethod,
      };
      if (paymentMethod !== 'cod') {
        orderData.payment_method_id = 'tok_visa'; // For card/Stripe when implemented
      }

      if (useCustomAddress || addresses.length === 0) {
        orderData.shipping_address = address;
      } else if (selectedAddressId) {
        orderData.shipping_address_id = selectedAddressId;
      } else {
        throw new Error('Please select or enter a shipping address');
      }

      if (appliedPromo?.code) {
        orderData.promo_code = appliedPromo.code;
      }

      return ordersAPI.createOrder(orderData);
    },
    onSuccess: () => {
      queryClient.setQueryData(['cart'], { items: [], id: 0, user_id: null, session_id: null });
      setToast({ message: 'Order placed successfully!', type: 'success' });
      setTimeout(() => {
        navigate(ROUTES.ORDERS);
      }, 1500);
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      const errorMessage = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((e: any) => e?.msg || e?.loc?.join('.') || JSON.stringify(e)).join(', ')
          : error.message || 'Order failed. Please try again.';
      setToast({ message: errorMessage, type: 'error' });
    },
  });

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const items = cart?.items || [];
  const subtotal = items.reduce((sum: number, item: any) => {
    const price = parseFloat(item.variant?.price || '0');
    return sum + price * item.quantity;
  }, 0);

  // Validate voucher when code is pre-filled from Cart or when user applies
  const validateVoucherMutation = useMutation({
    mutationFn: async () => {
      if (!voucherCode.trim()) throw new Error('Enter a voucher code');
      const res = await promoAPI.validatePromoCode(voucherCode.trim(), subtotal);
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

  // Auto-validate voucher when passed from Cart page (once when cart is ready)
  const autoValidatedRef = useRef(false);
  useEffect(() => {
    if (autoValidatedRef.current || !(location.state as any)?.promoCode || !voucherCode.trim() || subtotal <= 0 || !isAuthenticated) return;
    autoValidatedRef.current = true;
    validateVoucherMutation.mutate();
  }, [subtotal, isAuthenticated, voucherCode]);

  const removeVoucher = () => {
    setAppliedPromo(null);
    setVoucherCode('');
    setVoucherError(null);
  };

  const total = appliedPromo ? Math.max(0, subtotal - appliedPromo.discountAmount) : subtotal;

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Please Login</h1>
        <p className="text-gray-500 mb-4">You need to be logged in to checkout.</p>
        <Link to={ROUTES.LOGIN} className="inline-block bg-[#2A7B9B] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition">
          Login
        </Link>
      </div>
    );
  }

  if (!cart || items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Checkout</h1>
        <p className="text-gray-500 mb-4">Your cart is empty.</p>
        <Link to={ROUTES.PRODUCTS} className="inline-block bg-[#2A7B9B] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition">
          Go Shopping
        </Link>
      </div>
    );
  }

  const selectedAddress = addresses.find((a: Address) => a.id === selectedAddressId);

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
        <h1 className="text-3xl font-black text-gray-900 mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Shipping Address */}
          <div className="bg-white p-8 rounded-3xl shadow-md">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black flex items-center">
                <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Shipping Address
              </h2>
              <Link
                to={ROUTES.ADDRESSES}
                className="text-sm text-[#2A7B9B] hover:underline font-semibold"
              >
                Manage Addresses →
              </Link>
            </div>

            {addresses.length > 0 && !useCustomAddress && (
              <div className="mb-6">
                <label className="block text-sm font-bold text-gray-700 mb-3">Select Saved Address</label>
                <div className="space-y-3">
                  {addresses.map((addr: Address) => (
                    <div
                      key={addr.id}
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setUseCustomAddress(false);
                      }}
                      className={`p-4 border-2 rounded-xl cursor-pointer transition ${
                        selectedAddressId === addr.id
                          ? 'border-[#2A7B9B] bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {addr.is_default && (
                            <span className="text-xs bg-[#2A7B9B] text-white px-2 py-1 rounded-full font-bold mb-2 inline-block">
                              DEFAULT
                            </span>
                          )}
                          <p className="font-bold text-gray-900">{addr.full_name}</p>
                          <p className="text-sm text-gray-600">{addr.phone_number}</p>
                          <p className="text-sm text-gray-700 mt-1">
                            {addr.street}, {addr.city}
                            {addr.state && `, ${addr.state}`}
                            {addr.postal_code && ` ${addr.postal_code}`}
                            <br />
                            {addr.country}
                          </p>
                        </div>
                        <input
                          type="radio"
                          checked={selectedAddressId === addr.id}
                          onChange={() => {
                            setSelectedAddressId(addr.id);
                            setUseCustomAddress(false);
                          }}
                          className="mt-1 text-[#2A7B9B]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomAddress(true);
                    setSelectedAddressId(null);
                  }}
                  className="mt-4 text-sm text-[#2A7B9B] hover:underline font-semibold"
                >
                  + Use Different Address
                </button>
              </div>
            )}

            {useCustomAddress && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-900">Enter Custom Address</h3>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setUseCustomAddress(false);
                        const defaultAddr = addresses.find((a: Address) => a.is_default);
                        setSelectedAddressId(defaultAddr?.id || addresses[0].id);
                      }}
                      className="text-sm text-[#2A7B9B] hover:underline font-semibold"
                    >
                      ← Use Saved Address
                    </button>
                  )}
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Street Address</label>
                    <input
                      type="text"
                      value={address.street}
                      onChange={(e) => setAddress({ ...address, street: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      required={useCustomAddress}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">City</label>
                      <input
                        type="text"
                        value={address.city}
                        onChange={(e) => setAddress({ ...address, city: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                        required={useCustomAddress}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">State / Province</label>
                      <input
                        type="text"
                        value={address.state}
                        onChange={(e) => setAddress({ ...address, state: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Postal Code</label>
                      <input
                        type="text"
                        value={address.postal_code}
                        onChange={(e) => setAddress({ ...address, postal_code: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Country</label>
                      <input
                        type="text"
                        value={address.country}
                        onChange={(e) => setAddress({ ...address, country: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                        required={useCustomAddress}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {addresses.length === 0 && (
              <div className="mb-6">
                <p className="text-sm text-gray-600 mb-4">No saved addresses. Please enter your shipping address.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Street Address</label>
                    <input
                      type="text"
                      value={address.street}
                      onChange={(e) => setAddress({ ...address, street: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">City</label>
                      <input
                        type="text"
                        value={address.city}
                        onChange={(e) => setAddress({ ...address, city: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">State / Province</label>
                      <input
                        type="text"
                        value={address.state}
                        onChange={(e) => setAddress({ ...address, state: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Postal Code</label>
                      <input
                        type="text"
                        value={address.postal_code}
                        onChange={(e) => setAddress({ ...address, postal_code: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Country</label>
                      <input
                        type="text"
                        value={address.country}
                        onChange={(e) => setAddress({ ...address, country: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <h2 className="text-xl font-black mt-8 mb-6 flex items-center">
              <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Payment Method
            </h2>
            <div className="space-y-3">
              {/* COD - Active & Primary */}
              <label
                className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition ${
                  paymentMethod === 'cod'
                    ? 'border-[#2A7B9B] bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="text-[#2A7B9B] w-4 h-4"
                />
                <div className="flex-1">
                  <span className="font-bold text-gray-900">Cash on Delivery (COD)</span>
                  <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-semibold">
                    Active
                  </span>
                  <p className="text-sm text-gray-600 mt-1">Pay when you receive your order</p>
                </div>
              </label>
              {/* Esewa - Coming Soon */}
              <div className="flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 bg-gray-50 opacity-80 cursor-not-allowed">
                <input type="radio" name="payment" value="esewa" disabled className="w-4 h-4" />
                <div className="flex-1">
                  <span className="font-bold text-gray-700">eSewa</span>
                  <span className="ml-2 text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                    Coming Soon
                  </span>
                  <p className="text-sm text-gray-500 mt-1">Pay securely with eSewa wallet</p>
                </div>
              </div>
              {/* Khalti - Coming Soon */}
              <div className="flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 bg-gray-50 opacity-80 cursor-not-allowed">
                <input type="radio" name="payment" value="khalti" disabled className="w-4 h-4" />
                <div className="flex-1">
                  <span className="font-bold text-gray-700">Khalti</span>
                  <span className="ml-2 text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                    Coming Soon
                  </span>
                  <p className="text-sm text-gray-500 mt-1">Pay with Khalti digital wallet</p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-white p-8 rounded-3xl shadow-md sticky top-24 h-fit">
            <h2 className="text-xl font-black mb-4">Order Summary</h2>
            <div className="space-y-3 mb-6">
              {items.map((item: any) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    {item.variant?.product?.name || 'Product'} x {item.quantity}
                  </span>
                  <span className="font-bold">
                    {formatPrice(parseFloat(item.variant?.price || '0') * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Voucher on Checkout */}
            <div className="mb-4">
              {appliedPromo ? (
                <div className="flex items-center justify-between gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                  <span className="text-sm font-bold text-green-800">
                    Voucher <strong>{appliedPromo.code}</strong> (−{formatPrice(appliedPromo.discountAmount)})
                  </span>
                  <button type="button" onClick={removeVoucher} className="text-green-700 hover:text-green-900 text-sm font-semibold underline">
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => { setVoucherCode(e.target.value.toUpperCase()); setVoucherError(null); }}
                    placeholder="Voucher or promo code"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => validateVoucherMutation.mutate()}
                    disabled={validateVoucherMutation.isPending || !voucherCode.trim()}
                    className="px-4 py-2 bg-gray-800 text-white text-sm font-bold rounded-xl hover:bg-gray-700 disabled:opacity-50"
                  >
                    {validateVoucherMutation.isPending ? '…' : 'Apply'}
                  </button>
                </div>
              )}
              {voucherError && <p className="mt-1 text-sm text-red-600">{voucherError}</p>}
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold">{formatPrice(subtotal)}</span>
              </div>
              {appliedPromo && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span className="font-bold">−{formatPrice(appliedPromo.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-green-600 font-bold">Free</span>
              </div>
              <div className="flex justify-between font-black text-xl pt-2 border-t">
                <span>Total</span>
                <span className="text-[#2A7B9B]">{formatPrice(total)}</span>
              </div>
            </div>

            <button
              onClick={() => createOrderMutation.mutate()}
              disabled={
                createOrderMutation.isPending ||
                (!useCustomAddress && !selectedAddressId && addresses.length > 0) ||
                (useCustomAddress && (!address.street || !address.city || !address.country)) ||
                (addresses.length === 0 && (!address.street || !address.city || !address.country))
              }
              className="w-full bg-[#2A7B9B] text-white font-bold py-4 rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200 mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createOrderMutation.isPending ? 'Placing Order...' : 'Place Order'}
            </button>
            <p className="text-xs text-center text-gray-500 mt-2">
              By placing this order, you agree to our terms of service.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
