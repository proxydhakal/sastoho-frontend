import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../lib/api';

interface Group {
  id: number;
  name: string;
  description: string;
  permissions: Array<{ id: number; name: string; codename: string }>;
}

export default function AdminUserGroups() {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permission_ids: [] as number[],
  });

  const { data: groups = [], isLoading, error } = useQuery({
    queryKey: ['admin-groups'],
    queryFn: async () => {
      try {
        const res = await adminAPI.getGroups();
        // FastAPI returns data directly, not wrapped in data property
        return Array.isArray(res.data) ? res.data : (res.data?.data || []);
      } catch (err: any) {
        console.error('Error fetching groups:', err);
        throw err;
      }
    },
    retry: 1,
  });

  const { data: permissions = [] } = useQuery({
    queryKey: ['admin-permissions'],
    queryFn: async () => {
      try {
        const res = await adminAPI.getPermissions();
        // FastAPI returns data directly, not wrapped in data property
        return Array.isArray(res.data) ? res.data : (res.data?.data || []);
      } catch (err: any) {
        console.error('Error fetching permissions:', err);
        return [];
      }
    },
    retry: 1,
  });

  const createGroupMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return adminAPI.createGroup(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      setShowCreateModal(false);
      resetForm();
    },
  });

  const updateGroupMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return adminAPI.updateGroup(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      setEditingGroup(null);
      resetForm();
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: async (id: number) => {
      return adminAPI.deleteGroup(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      permission_ids: [],
    });
  };

  const handleEdit = (group: Group) => {
    setEditingGroup(group);
    setFormData({
      name: group.name,
      description: group.description || '',
      permission_ids: group.permissions?.map(p => p.id) || [],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingGroup) {
      updateGroupMutation.mutate({ id: editingGroup.id, data: formData });
    } else {
      createGroupMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-600 font-bold mb-2">Error loading groups</p>
          <p className="text-gray-500 text-sm">{(error as any)?.response?.data?.detail || 'Please try again later'}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-black text-slate-900">User Groups ({(groups as any[]).length})</h1>
        <button
          onClick={() => {
            resetForm();
            setEditingGroup(null);
            setShowCreateModal(true);
          }}
          className="bg-[#2A7B9B] text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition"
        >
          + Add Group
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(groups as any[]).map((group: Group) => (
          <div key={group.id} className="bg-white rounded-2xl shadow-md border border-slate-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">{group.name}</h3>
                {group.description && (
                  <p className="text-sm text-gray-500 mt-1">{group.description}</p>
                )}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(group)}
                  className="text-blue-600 hover:text-blue-900"
                  title="Edit"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Are you sure you want to delete ${group.name}?`)) {
                      deleteGroupMutation.mutate(group.id);
                    }
                  }}
                  className="text-red-600 hover:text-red-900"
                  title="Delete"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Permissions ({group.permissions?.length || 0})</p>
              <div className="flex flex-wrap gap-2">
                {group.permissions && group.permissions.length > 0 ? (
                  group.permissions.map((perm) => (
                    <span key={perm.id} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      {perm.name}
                    </span>
                  ))
                ) : (
                  <span className="text-gray-400 text-sm">No permissions</span>
                )}
              </div>
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-slate-200">
            <p className="text-gray-500">No groups found. Create your first group!</p>
          </div>
        )}
      </div>

      {/* Create/Edit Group Modal */}
      {(showCreateModal || editingGroup) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-black text-gray-900 mb-4">
              {editingGroup ? 'Edit Group' : 'Create New Group'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Group Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Permissions</label>
                <div className="space-y-2 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-2">
                  {permissions.map((perm: any) => (
                    <label key={perm.id} className="flex items-start space-x-2">
                      <input
                        type="checkbox"
                        checked={formData.permission_ids.includes(perm.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({ ...formData, permission_ids: [...formData.permission_ids, perm.id] });
                          } else {
                            setFormData({ ...formData, permission_ids: formData.permission_ids.filter(id => id !== perm.id) });
                          }
                        }}
                        className="w-4 h-4 text-[#2A7B9B] border-gray-300 rounded focus:ring-[#2A7B9B] mt-0.5"
                      />
                      <div>
                        <span className="text-sm font-medium text-gray-700">{perm.name}</span>
                        <p className="text-xs text-gray-500">{perm.codename}</p>
                      </div>
                    </label>
                  ))}
                  {permissions.length === 0 && (
                    <p className="text-sm text-gray-400">No permissions available.</p>
                  )}
                </div>
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#2A7B9B] text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition"
                  disabled={createGroupMutation.isPending || updateGroupMutation.isPending}
                >
                  {editingGroup ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingGroup(null);
                    resetForm();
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
