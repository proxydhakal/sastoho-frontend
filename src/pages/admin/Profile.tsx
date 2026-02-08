import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userAPI } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

export default function AdminProfile() {
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const { data: userData, isLoading } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const res = await userAPI.getCurrentUser();
      return res.data;
    },
  });

  const updatePasswordMutation = useMutation({
    mutationFn: async (data: { current_password: string; new_password: string }) => {
      return userAPI.updatePassword(data.current_password, data.new_password);
    },
    onSuccess: () => {
      setShowPasswordModal(false);
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
      alert('Password updated successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.detail || 'Failed to update password');
    },
  });

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      alert('New passwords do not match');
      return;
    }
    if (passwordData.new_password.length < 8) {
      alert('Password must be at least 8 characters');
      return;
    }
    updatePasswordMutation.mutate({
      current_password: passwordData.current_password,
      new_password: passwordData.new_password,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayUser = userData || user;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-black text-slate-900 mb-6">My Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-2 space-y-6">
          {/* Account Information */}
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
            <h2 className="text-lg font-black text-slate-900 mb-4">Account Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Email</label>
                <p className="text-sm font-medium text-gray-900">{displayUser?.email}</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Full Name</label>
                <p className="text-sm font-medium text-gray-900">{displayUser?.full_name || 'Not set'}</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Role</label>
                <span
                  className={`inline-flex px-3 py-1 text-xs font-black rounded-full ${
                    displayUser?.is_superuser
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {displayUser?.is_superuser ? 'Administrator' : displayUser?.role || 'Customer'}
                </span>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Account Status</label>
                <span
                  className={`inline-flex px-3 py-1 text-xs font-black rounded-full ${
                    displayUser?.is_active
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {displayUser?.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Email Verified</label>
                <span
                  className={`inline-flex px-3 py-1 text-xs font-black rounded-full ${
                    displayUser?.is_verified
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {displayUser?.is_verified ? 'Verified' : 'Not Verified'}
                </span>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Member Since</label>
                <p className="text-sm font-medium text-gray-900">
                  {displayUser?.created_at
                    ? new Date(displayUser.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* User Groups */}
          {displayUser?.groups && displayUser.groups.length > 0 && (
            <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
              <h2 className="text-lg font-black text-slate-900 mb-4">User Groups</h2>
              <div className="flex flex-wrap gap-2">
                {displayUser.groups.map((group: any) => (
                  <span
                    key={group.id}
                    className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-bold rounded-full"
                  >
                    {group.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Profile Avatar */}
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 text-center">
            <div className="w-24 h-24 rounded-full bg-[#2A7B9B] flex items-center justify-center text-white text-3xl font-black mx-auto mb-4">
              {(displayUser?.full_name || displayUser?.email || 'A')[0].toUpperCase()}
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-1">
              {displayUser?.full_name || 'User'}
            </h3>
            <p className="text-sm text-gray-500">{displayUser?.email}</p>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
            <h3 className="text-sm font-black text-gray-400 uppercase mb-4">Quick Actions</h3>
            <button
              onClick={() => setShowPasswordModal(true)}
              className="w-full bg-[#2A7B9B] text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition mb-3"
            >
              Change Password
            </button>
            <button
              onClick={() => {
                // Navigate to user management
                window.location.href = '/admin/users';
              }}
              className="w-full bg-gray-100 text-gray-700 font-bold py-2 rounded-lg hover:bg-gray-200 transition"
            >
              Manage Users
            </button>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-black text-gray-900 mb-4">Change Password</h2>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Current Password</label>
                <input
                  type="password"
                  value={passwordData.current_password}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, current_password: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">New Password</label>
                <input
                  type="password"
                  value={passwordData.new_password}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, new_password: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  required
                  minLength={8}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordData.confirm_password}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, confirm_password: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  required
                  minLength={8}
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#2A7B9B] text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition"
                  disabled={updatePasswordMutation.isPending}
                >
                  Update Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 font-bold py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
