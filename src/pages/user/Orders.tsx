import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersAPI } from '../../lib/api';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../lib/constants';

const TRACK_STEPS = [
  { key: 'pending', label: 'Order placed' },
  { key: 'paid', label: 'Paid' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function OrderTrackSteps({ status }: { status: string }) {
  const current = (status || 'pending').toLowerCase();
  const cancelled = current === 'cancelled';
  const stepIndex = TRACK_STEPS.findIndex((s) => s.key === current);
  const activeIndex = cancelled ? -1 : Math.max(0, stepIndex);

  if (cancelled) {
    return (
      <div className="flex items-center gap-2 py-3">
        <span className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
          <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </span>
        <span className="text-red-700 font-bold">Order cancelled</span>
      </div>
    );
  }

  return (
    <div className="py-4">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Track order</p>
      <div className="flex items-center justify-between gap-1">
        {TRACK_STEPS.map((step, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <div key={step.key} className="flex flex-1 flex-col items-center">
              <div className="flex items-center w-full">
                {idx > 0 && (
                  <div
                    className={`flex-1 h-0.5 -mr-px ${
                      isDone ? 'bg-[#2A7B9B]' : isCurrent ? 'bg-[#2A7B9B]/30' : 'bg-gray-200'
                    }`}
                  />
                )}
                <div
                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-black border-2 ${
                    isDone
                      ? 'bg-[#2A7B9B] border-[#2A7B9B] text-white'
                      : isCurrent
                        ? 'border-[#2A7B9B] bg-white text-[#2A7B9B]'
                        : 'border-gray-200 bg-white text-gray-400'
                  }`}
                >
                  {isDone ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </div>
                {idx < TRACK_STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 -ml-px ${
                      isDone ? 'bg-[#2A7B9B]' : idx + 1 === activeIndex ? 'bg-[#2A7B9B]/30' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
              <span
                className={`mt-1.5 text-xs font-bold text-center ${
                  isCurrent ? 'text-[#2A7B9B]' : isDone ? 'text-gray-700' : 'text-gray-400'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Orders() {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await ordersAPI.getOrders();
      return res.data;
    },
  });

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'paid':
      case 'delivered':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'processing':
      case 'shipped':
        return 'bg-blue-100 text-blue-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-black text-gray-900 mb-8">My Orders</h1>

        {!orders || orders.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl">
            <p className="text-gray-500 mb-4 text-lg">No orders yet</p>
            <Link
              to={ROUTES.PRODUCTS}
              className="inline-block bg-[#2A7B9B] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order: any) => (
              <div key={order.id} className="bg-white p-6 rounded-3xl shadow-md border border-gray-100">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-black text-lg text-gray-900">Order #{order.order_number ?? order.id}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {new Date(order.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className={`px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </div>

                {/* Order tracking timeline */}
                <div className="border-t border-gray-100 pt-4">
                  <OrderTrackSteps status={order.status} />
                </div>

                {/* Expandable details */}
                <div className="border-t border-gray-100 mt-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                    className="flex items-center gap-2 text-sm font-bold text-[#2A7B9B] hover:underline"
                  >
                    {expandedId === order.id ? 'Hide details' : 'View order details'}
                    <svg
                      className={`w-4 h-4 transition-transform ${expandedId === order.id ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {expandedId === order.id && (
                    <div className="mt-4 space-y-2">
                      {order.items?.map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between text-sm py-1">
                          <span className="text-gray-600">
                            {item.variant?.product?.name || 'Product'} x {item.quantity}
                          </span>
                          <span className="font-bold">
                            {formatPrice(parseFloat(item.price_at_purchase || '0') * item.quantity)}
                          </span>
                        </div>
                      ))}
                      {order.discount_amount != null && parseFloat(order.discount_amount) > 0 && (
                        <div className="flex justify-between text-sm text-green-600 py-1">
                          <span>Discount</span>
                          <span>−{formatPrice(parseFloat(order.discount_amount))}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-4 border-t border-gray-100 mt-2">
                    <span className="text-gray-600 font-medium">Total</span>
                    <span className="text-xl font-black text-[#2A7B9B]">
                      {formatPrice(parseFloat(order.total_amount || '0'))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
