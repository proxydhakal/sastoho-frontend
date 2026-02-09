import { useQuery } from '@tanstack/react-query';
import { adminAPI, ordersAPI } from '../../lib/api';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../lib/constants';

const CHART_DAYS = 30;

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await adminAPI.getStats();
      return res.data;
    },
  });

  const { data: chartData, isLoading: chartsLoading } = useQuery({
    queryKey: ['admin-stats-charts', CHART_DAYS],
    queryFn: async () => {
      const res = await adminAPI.getStatsCharts(CHART_DAYS);
      return res.data;
    },
  });

  const { data: recentOrders = [], isLoading: _ordersLoading } = useQuery({
    queryKey: ['admin-recent-orders'],
    queryFn: async () => {
      const res = await ordersAPI.getAllOrders({ limit: 5 });
      return res.data;
    },
  });

  const formatPrice = (price: number) => {
    return `Rs. ${price.toLocaleString('en-NP')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'paid':
      case 'completed':
      case 'delivered':
        return 'bg-green-100 text-green-700';
      case 'processing':
      case 'shipped':
        return 'bg-blue-100 text-blue-700';
      case 'cancelled':
      case 'refunded':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const isLoading = statsLoading;
  const ordersByDay = chartData?.orders_by_day || [];
  const revenueByDay = chartData?.revenue_by_day || [];
  const maxOrders = Math.max(1, ...ordersByDay.map((d: any) => d.count));
  const maxRevenue = Math.max(1, ...revenueByDay.map((d: any) => d.total));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Analytics Dashboard</h2>
          <p className="text-slate-500 text-sm">Business performance overview.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Total Revenue</p>
          <h3 className="text-2xl font-extrabold text-slate-900">
            {formatPrice(stats?.total_revenue || 0)}
          </h3>
          <p className="text-xs text-slate-500 mt-1">From paid / completed / shipped orders</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Total Orders</p>
          <h3 className="text-2xl font-extrabold text-slate-900">{stats?.total_orders ?? 0}</h3>
          <p className="text-xs text-slate-500 mt-1">All time</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Total Customers</p>
          <h3 className="text-2xl font-extrabold text-slate-900">{stats?.total_users ?? 0}</h3>
          <p className="text-xs text-slate-500 mt-1">Registered users</p>
        </div>
      </div>

      {/* Sales / Order graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h4 className="text-lg font-bold text-slate-900">Orders (last {CHART_DAYS} days)</h4>
          </div>
          <div className="p-6">
            {chartsLoading ? (
              <div className="h-48 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : ordersByDay.length === 0 ? (
              <p className="text-slate-500 text-center py-12">No order data in this period.</p>
            ) : (
              <div className="flex items-end gap-0.5 h-48" style={{ minHeight: '12rem' }}>
                {ordersByDay.map((d: any, i: number) => (
                  <div
                    key={d.date}
                    className="flex-1 flex flex-col justify-end group relative"
                    title={`${d.date}: ${d.count} orders`}
                  >
                    <div
                      className="w-full bg-[#2A7B9B] rounded-t hover:bg-[#317791] transition min-h-[2px]"
                      style={{ height: `${Math.max(2, (d.count / maxOrders) * 100)}%` }}
                    />
                    {i % 5 === 0 && (
                      <span className="text-[10px] text-slate-400 truncate absolute -bottom-5 left-0 transform -rotate-45 origin-top-left">
                        {d.date.slice(5)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h4 className="text-lg font-bold text-slate-900">Revenue (last {CHART_DAYS} days)</h4>
          </div>
          <div className="p-6">
            {chartsLoading ? (
              <div className="h-48 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : revenueByDay.length === 0 ? (
              <p className="text-slate-500 text-center py-12">No revenue data in this period.</p>
            ) : (
              <div className="flex items-end gap-0.5 h-48" style={{ minHeight: '12rem' }}>
                {revenueByDay.map((d: any, i: number) => (
                  <div
                    key={d.date}
                    className="flex-1 flex flex-col justify-end group relative"
                    title={`${d.date}: ${formatPrice(d.total)}`}
                  >
                    <div
                      className="w-full bg-[#a8cc45] rounded-t hover:opacity-90 transition min-h-[2px]"
                      style={{ height: `${Math.max(2, (d.total / maxRevenue) * 100)}%` }}
                    />
                    {i % 5 === 0 && (
                      <span className="text-[10px] text-slate-400 truncate absolute -bottom-5 left-0 transform -rotate-45 origin-top-left">
                        {d.date.slice(5)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
          <h4 className="text-lg font-bold text-slate-900">Recent Transactions</h4>
          <Link to={ROUTES.ADMIN_ORDERS} className="text-[#2A7B9B] text-sm font-bold hover:underline">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 text-[10px] uppercase font-black text-slate-400 tracking-widest">
              <tr>
                <th className="px-8 py-4">Order ID</th>
                <th className="px-8 py-4">Customer</th>
                <th className="px-8 py-4">Amount</th>
                <th className="px-8 py-4">Status</th>
                <th className="px-8 py-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-4 text-center text-gray-500">
                    No orders found
                  </td>
                </tr>
              ) : (
                recentOrders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition duration-150">
                    <td className="px-8 py-4 font-bold text-[#2A7B9B]">#{order.order_number ?? order.id}</td>
                    <td className="px-8 py-4 font-semibold text-slate-700">User #{order.user_id}</td>
                    <td className="px-8 py-4 font-black text-slate-900">
                      {formatPrice(parseFloat(order.total_amount || '0'))}
                    </td>
                    <td className="px-8 py-4">
                      <span
                        className={`text-[10px] font-black px-2.5 py-1 rounded-full ${getStatusColor(order.status)}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-8 py-4 text-slate-500 font-medium">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
