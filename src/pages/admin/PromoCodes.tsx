import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { promoAPI } from '../../lib/api';
import Toast from '../../components/Toast';

interface PromoCode {
  id: number;
  code: string;
  description?: string;
  discount_type: string;
  discount_value: string;
  min_purchase_amount?: string;
  max_discount_amount?: string;
  usage_limit?: number;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_until: string;
}

const defaultForm = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  min_purchase_amount: '',
  max_discount_amount: '',
  usage_limit: '',
  is_active: true,
  valid_from: '',
  valid_until: '',
};

function formatDate(iso: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-NP', { dateStyle: 'short' });
}

export default function AdminPromoCodes() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [formData, setFormData] = useState(defaultForm);

  const { data: promoCodes = [], isLoading } = useQuery({
    queryKey: ['admin-promo-codes', search],
    queryFn: async () => {
      const params: { search?: string } = {};
      if (search.trim()) params.search = search.trim();
      const res = await promoAPI.getPromoCodes(params);
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) =>
      promoAPI.createPromoCode({
        code: data.code.trim().toUpperCase(),
        description: data.description || undefined,
        discount_type: data.discount_type,
        discount_value: parseFloat(data.discount_value) || 0,
        min_purchase_amount: data.min_purchase_amount ? parseFloat(data.min_purchase_amount) : undefined,
        max_discount_amount: data.max_discount_amount ? parseFloat(data.max_discount_amount) : undefined,
        usage_limit: data.usage_limit ? parseInt(data.usage_limit, 10) : undefined,
        is_active: data.is_active,
        valid_from: data.valid_from ? new Date(data.valid_from).toISOString() : new Date().toISOString(),
        valid_until: data.valid_until ? new Date(data.valid_until).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-promo-codes'] });
      setIsModalOpen(false);
      resetForm();
      setToast({ message: 'Promo code created successfully', type: 'success' });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      setToast({ message: typeof detail === 'string' ? detail : 'Failed to create promo code. Please try again.', type: 'error' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<typeof formData> }) =>
      promoAPI.updatePromoCode(id, {
        ...(data.code && { code: data.code.trim().toUpperCase() }),
        ...(data.description !== undefined && { description: data.description || undefined }),
        ...(data.discount_type && { discount_type: data.discount_type }),
        ...(data.discount_value && { discount_value: parseFloat(data.discount_value) }),
        ...(data.min_purchase_amount !== undefined && { min_purchase_amount: data.min_purchase_amount ? parseFloat(data.min_purchase_amount) : undefined }),
        ...(data.max_discount_amount !== undefined && { max_discount_amount: data.max_discount_amount ? parseFloat(data.max_discount_amount) : undefined }),
        ...(data.usage_limit !== undefined && { usage_limit: data.usage_limit ? parseInt(data.usage_limit, 10) : undefined }),
        ...(data.is_active !== undefined && { is_active: data.is_active }),
        ...(data.valid_from && { valid_from: new Date(data.valid_from).toISOString() }),
        ...(data.valid_until && { valid_until: new Date(data.valid_until).toISOString() }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-promo-codes'] });
      setIsModalOpen(false);
      setEditing(null);
      resetForm();
      setToast({ message: 'Promo code updated successfully', type: 'success' });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      setToast({ message: typeof detail === 'string' ? detail : 'Failed to update promo code. Please try again.', type: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => promoAPI.deletePromoCode(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-promo-codes'] });
      setToast({ message: 'Promo code deleted successfully', type: 'success' });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      setToast({ message: typeof detail === 'string' ? detail : 'Failed to delete promo code. Please try again.', type: 'error' });
    },
  });

  const resetForm = () => setFormData(defaultForm);

  const handleOpenModal = (item?: PromoCode) => {
    if (item) {
      setEditing(item);
      setFormData({
        code: item.code,
        description: item.description || '',
        discount_type: item.discount_type,
        discount_value: String(item.discount_value),
        min_purchase_amount: item.min_purchase_amount ?? '',
        max_discount_amount: item.max_discount_amount ?? '',
        usage_limit: item.usage_limit != null ? String(item.usage_limit) : '',
        is_active: item.is_active,
        valid_from: item.valid_from ? item.valid_from.slice(0, 16) : '',
        valid_until: item.valid_until ? item.valid_until.slice(0, 16) : '',
      });
    } else {
      setEditing(null);
      const now = new Date();
      const later = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      setFormData({
        ...defaultForm,
        valid_from: now.toISOString().slice(0, 16),
        valid_until: later.toISOString().slice(0, 16),
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Delete this promo code? This cannot be undone.')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <h1 className="text-2xl font-black text-slate-900">Vouchers & Discounts</h1>
        <div className="flex items-center gap-3">
          <input
            type="search"
            placeholder="Search by code or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none min-w-[220px]"
          />
          <button
          onClick={() => handleOpenModal()}
          className="bg-[#2A7B9B] text-white font-bold py-2.5 px-5 rounded-xl hover:bg-[#236a85] transition"
        >
          + Add Promo Code
        </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {promoCodes.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="mb-4">No promo codes yet.</p>
            <button onClick={() => handleOpenModal()} className="text-[#2A7B9B] font-bold hover:underline">
              Create your first promo code
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-4 px-6 font-bold text-slate-700">Code</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-700">Type</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-700">Value</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-700">Used</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-700">Valid</th>
                  <th className="text-left py-4 px-6 font-bold text-slate-700">Status</th>
                  <th className="text-right py-4 px-6 font-bold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {promoCodes.map((row: PromoCode) => (
                  <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="py-4 px-6 font-mono font-bold">{row.code}</td>
                    <td className="py-4 px-6 text-slate-600">{row.discount_type}</td>
                    <td className="py-4 px-6">
                      {row.discount_type === 'percentage' ? `${row.discount_value}%` : `Rs. ${row.discount_value}`}
                    </td>
                    <td className="py-4 px-6 text-slate-600">
                      {row.used_count}
                      {row.usage_limit != null ? ` / ${row.usage_limit}` : ''}
                    </td>
                    <td className="py-4 px-6 text-slate-600 text-sm">
                      {formatDate(row.valid_from)} – {formatDate(row.valid_until)}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-block px-2 py-1 rounded-lg text-xs font-bold ${
                          row.is_active ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => handleOpenModal(row)}
                        className="text-[#2A7B9B] font-semibold hover:underline mr-4"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="text-red-600 font-semibold hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setIsModalOpen(false)}>
          <div
            className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Promo Code' : 'New Promo Code'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Code *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  placeholder="e.g. SAVE10"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  placeholder="Optional"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Discount type</label>
                  <select
                    value={formData.discount_type}
                    onChange={(e) => setFormData({ ...formData, discount_type: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  >
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed amount</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Value {formData.discount_type === 'percentage' ? '(%)' : '(Rs.)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step={formData.discount_type === 'percentage' ? '1' : '0.01'}
                    value={formData.discount_value}
                    onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Min purchase (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.min_purchase_amount}
                    onChange={(e) => setFormData({ ...formData, min_purchase_amount: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Max discount (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.max_discount_amount}
                    onChange={(e) => setFormData({ ...formData, max_discount_amount: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    placeholder="Optional"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Usage limit</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.usage_limit}
                    onChange={(e) => setFormData({ ...formData, usage_limit: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    placeholder="Unlimited"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="rounded text-[#2A7B9B]"
                    />
                    <span className="text-sm font-bold text-slate-700">Active</span>
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Valid from</label>
                  <input
                    type="datetime-local"
                    value={formData.valid_from}
                    onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Valid until</label>
                  <input
                    type="datetime-local"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-5 py-2 bg-[#2A7B9B] text-white font-bold rounded-xl hover:bg-[#236a85] disabled:opacity-50"
                >
                  {editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
