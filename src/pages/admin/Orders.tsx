import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersAPI } from '../../lib/api';
import Toast from '../../components/Toast';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders', page, statusFilter, dateFrom, dateTo, search],
    queryFn: async () => {
      const params: any = { skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE };
      if (statusFilter) params.status = statusFilter;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (search.trim()) params.search = search.trim();
      const res = await ordersAPI.getAllOrders(params);
      return res.data;
    },
  });

  const { data: orderDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['admin-order-detail', detailOrderId],
    queryFn: async () => {
      if (!detailOrderId) return null;
      const res = await ordersAPI.getOrderAdmin(detailOrderId);
      return res.data;
    },
    enabled: !!detailOrderId,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      ordersAPI.updateOrderStatus(id, status),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-order-detail', id] });
      setToast({ message: 'Order status updated', type: 'success' });
    },
    onError: (e: any) => {
      setToast({ message: e.response?.data?.detail || 'Failed to update status', type: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => ordersAPI.deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      setDetailOrderId(null);
      setToast({ message: 'Order deleted', type: 'success' });
    },
    onError: (e: any) => {
      setToast({ message: e.response?.data?.detail || 'Failed to delete order', type: 'error' });
    },
  });

  const handleStatusChange = (id: number, newStatus: string) => {
    statusMutation.mutate({ id, status: newStatus });
  };

  const handleDeleteOrder = (id: number, orderNumber?: string) => {
    const displayId = orderNumber ?? String(id);
    if (window.confirm(`Delete order #${displayId}? This cannot be undone.`)) {
      deleteMutation.mutate(id);
    }
  };

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'paid':
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'processing':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const paymentMethodLabel = (method: string) => {
    const m = (method || '').toLowerCase();
    if (m === 'cod') return 'Cash on Delivery';
    if (m === 'esewa') return 'eSewa';
    if (m === 'khalti') return 'Khalti';
    return method || '—';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hasMore = orders.length === PAGE_SIZE;
  const startItem = (page - 1) * PAGE_SIZE + 1;
  const endItem = startItem + orders.length - 1;
  const statusOptionsForRow = STATUS_OPTIONS.filter((o) => o.value);

  return (
    <div>
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-2xl font-black text-slate-900">Orders</h1>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search by Order ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none min-w-[180px]"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <label className="text-sm text-slate-600 flex items-center gap-2">
            From
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none"
            />
          </label>
          <label className="text-sm text-slate-600 flex items-center gap-2">
            To
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none"
            />
          </label>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-slate-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">
                Order #
              </th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">
                Total
              </th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {orders.map((order: any) => (
              <tr key={order.id} className="hover:bg-slate-50 transition">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">#{order.order_number ?? order.id}</td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  <div className="font-medium text-gray-900">{order.customer_name ?? `User #${order.user_id}`}</div>
                  {order.customer_email && <div className="text-gray-500 truncate max-w-[200px]" title={order.customer_email}>{order.customer_email}</div>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(order.created_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                  {formatPrice(parseFloat(order.total_amount || '0'))}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-black rounded-full ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailOrderId(order.id)}
                      className="text-[#2A7B9B] font-semibold hover:underline"
                    >
                      View
                    </button>
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      className="text-xs border-gray-300 rounded-md shadow-sm focus:border-[#2A7B9B] focus:ring focus:ring-blue-200 px-2 py-1 font-bold"
                    >
                      {statusOptionsForRow.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Showing {orders.length === 0 ? 0 : startItem}–{endItem}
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

      {/* Order detail modal */}
      {detailOrderId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setDetailOrderId(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-200 flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-xl font-black text-slate-900">Order #{orderDetail?.order_number ?? detailOrderId}</h2>
              <button
                type="button"
                onClick={() => setDetailOrderId(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              {detailLoading ? (
                <div className="flex justify-center py-8">
                  <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : orderDetail ? (
                <>
                  <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                    <div>
                      <p className="text-slate-500 font-semibold">Date</p>
                      <p>{new Date(orderDetail.created_at).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-semibold">Customer</p>
                      <p className="font-medium text-slate-900">{orderDetail.customer_name ?? `User #${orderDetail.user_id}`}</p>
                      {orderDetail.customer_email && <p className="text-slate-600 text-sm">{orderDetail.customer_email}</p>}
                    </div>
                    <div>
                      <p className="text-slate-500 font-semibold">Payment</p>
                      <p>{paymentMethodLabel(orderDetail.payment_method)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 font-semibold">Status</p>
                      <select
                        value={orderDetail.status}
                        onChange={(e) => handleStatusChange(orderDetail.id, e.target.value)}
                        disabled={statusMutation.isPending}
                        className={`mt-0.5 px-2 py-1 rounded-lg border font-bold ${getStatusColor(orderDetail.status)} border-transparent`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {orderDetail.shipping_address && (
                    <div className="mb-6">
                      <p className="text-slate-500 font-semibold text-sm mb-1">Shipping address</p>
                      <div className="bg-slate-50 rounded-xl p-4 text-sm">
                        {orderDetail.shipping_address.full_name && <p className="font-bold">{orderDetail.shipping_address.full_name}</p>}
                        {orderDetail.shipping_address.phone_number && <p>{orderDetail.shipping_address.phone_number}</p>}
                        <p>
                          {[
                            orderDetail.shipping_address.street,
                            orderDetail.shipping_address.city,
                            orderDetail.shipping_address.state,
                            orderDetail.shipping_address.postal_code,
                            orderDetail.shipping_address.country,
                          ].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    </div>
                  )}
                  <p className="text-slate-500 font-semibold text-sm mb-2">Products</p>
                  <div className="border border-slate-200 rounded-xl overflow-hidden mb-6">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-bold text-slate-600">Product</th>
                          <th className="px-4 py-2 text-right font-bold text-slate-600">Qty</th>
                          <th className="px-4 py-2 text-right font-bold text-slate-600">Price</th>
                          <th className="px-4 py-2 text-right font-bold text-slate-600">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderDetail.items?.map((item: any) => (
                          <tr key={item.id} className="border-t border-slate-100">
                            <td className="px-4 py-2">
                              {item.variant?.product?.name || `Variant #${item.product_variant_id}`}
                            </td>
                            <td className="px-4 py-2 text-right">{item.quantity}</td>
                            <td className="px-4 py-2 text-right">{formatPrice(parseFloat(item.price_at_purchase || '0'))}</td>
                            <td className="px-4 py-2 text-right font-bold">
                              {formatPrice(parseFloat(item.price_at_purchase || '0') * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex justify-between items-center border-t pt-4">
                    <div className="text-sm">
                      {orderDetail.discount_amount != null && parseFloat(orderDetail.discount_amount) > 0 && (
                        <p className="text-green-600">Discount: −{formatPrice(parseFloat(orderDetail.discount_amount))}</p>
                      )}
                      <p className="font-black text-lg text-slate-900 mt-1">
                        Total: {formatPrice(parseFloat(orderDetail.total_amount || '0'))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(orderDetail.id, orderDetail.order_number)}
                      disabled={deleteMutation.isPending}
                      className="px-4 py-2 bg-red-100 text-red-700 font-bold rounded-xl hover:bg-red-200 disabled:opacity-50"
                    >
                      {deleteMutation.isPending ? 'Deleting...' : 'Delete order'}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-slate-500 py-4">Could not load order.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
