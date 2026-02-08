import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsAPI } from '../../lib/api';
import Toast from '../../components/Toast';

interface Review {
  id: number;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
  user?: { full_name: string };
  product?: { name: string };
}

export default function AdminReviews() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ['admin-reviews', search],
    queryFn: async () => {
      const params: { search?: string } = {};
      if (search.trim()) params.search = search.trim();
      const res = await reviewsAPI.getAllReviews(params);
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => reviewsAPI.deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      setToast({ message: 'Review deleted successfully', type: 'success' });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.detail ?? 'Failed to delete review. Please try again.';
      setToast({ message: typeof msg === 'string' ? msg : 'Failed to delete review', type: 'error' });
    },
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, isApproved }: { id: number; isApproved: boolean }) =>
      reviewsAPI.approveReview(id, isApproved),
    onSuccess: (_, { isApproved }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      setToast({
        message: isApproved ? 'Review approved successfully' : 'Review rejected successfully',
        type: 'success',
      });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.detail ?? 'Failed to update review status.';
      setToast({ message: typeof msg === 'string' ? msg : 'Failed to update review status', type: 'error' });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-2xl font-black text-slate-900">Reviews Management</h1>
        <input
          type="search"
          placeholder="Search by comment, product, or user..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#2A7B9B] outline-none min-w-[240px]"
        />
      </div>

      <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-slate-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Product</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">User</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Rating</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Comment</th>
              <th className="px-6 py-3 text-left text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-black text-slate-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {(reviews as any[]).map((review: Review) => (
              <tr key={review.id} className="hover:bg-slate-50 transition">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(review.created_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                  {review.product?.name || 'Unknown Product'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {review.user?.full_name || 'Anonymous'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-yellow-500 font-black">
                  {review.rating} ★
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{review.comment}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-bold rounded-full ${review.is_approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                    {review.is_approved ? 'Approved' : 'Pending'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {!review.is_approved && (
                    <button
                      onClick={() => approveMutation.mutate({ id: review.id, isApproved: true })}
                      disabled={approveMutation.isPending}
                      className="text-green-600 hover:text-green-700 font-semibold mr-2"
                      title="Approve"
                    >
                      Approve
                    </button>
                  )}
                  {review.is_approved && (
                    <button
                      onClick={() => approveMutation.mutate({ id: review.id, isApproved: false })}
                      disabled={approveMutation.isPending}
                      className="text-amber-600 hover:text-amber-700 font-semibold mr-2"
                      title="Reject"
                    >
                      Reject
                    </button>
                  )}
                  <button
                    onClick={() => deleteMutation.mutate(review.id)}
                    disabled={deleteMutation.isPending}
                    className="text-red-600 hover:text-red-700"
                    title="Delete Review"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
            {reviews.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-500">
                  No reviews found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
