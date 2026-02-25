'use client';

import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Users, 
  FileText, 
  Layout,
  Globe,
  Lock,
  Calendar,
  Settings
} from 'lucide-react';
import { toast } from 'sonner';

interface Workspace {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
  settings?: string;
  _count?: {
    users: number;
    pages: number;
    templates: number;
  };
}

const WorkspaceListPage = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [filteredWorkspaces, setFilteredWorkspaces] = useState<Workspace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'private'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingWorkspace, setDeletingWorkspace] = useState<Workspace | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: '',
    isPublic: false,
    settings: ''
  });

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  useEffect(() => {
    filterWorkspaces();
  }, [workspaces, searchQuery, visibilityFilter]);

  const fetchWorkspaces = async () => {
    try {
      setIsLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockWorkspaces: Workspace[] = [
        {
          id: '1',
          name: 'Design System',
          description: 'Central hub for design components and guidelines',
          icon: '🎨',
          isPublic: true,
          createdAt: new Date('2024-01-15'),
          updatedAt: new Date('2024-01-20'),
          settings: '{"theme": "light"}',
          _count: { users: 12, pages: 45, templates: 8 }
        },
        {
          id: '2',
          name: 'Marketing Hub',
          description: 'Collaborative space for marketing campaigns and content',
          icon: '📈',
          isPublic: false,
          createdAt: new Date('2024-01-10'),
          updatedAt: new Date('2024-01-18'),
          _count: { users: 8, pages: 23, templates: 12 }
        },
        {
          id: '3',
          name: 'Engineering Docs',
          description: 'Technical documentation and development resources',
          icon: '⚙️',
          isPublic: true,
          createdAt: new Date('2024-01-05'),
          updatedAt: new Date('2024-01-22'),
          settings: '{"allowComments": true}',
          _count: { users: 25, pages: 78, templates: 15 }
        }
      ];
      
      setWorkspaces(mockWorkspaces);
    } catch (error) {
      toast.error('Failed to fetch workspaces');
    } finally {
      setIsLoading(false);
    }
  };

  const filterWorkspaces = () => {
    let filtered = workspaces;

    if (searchQuery) {
      filtered = filtered.filter(workspace =>
        workspace.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        workspace.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (visibilityFilter !== 'all') {
      filtered = filtered.filter(workspace =>
        visibilityFilter === 'public' ? workspace.isPublic : !workspace.isPublic
      );
    }

    setFilteredWorkspaces(filtered);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const newWorkspace: Workspace = {
        id: Date.now().toString(),
        ...formData,
        createdAt: new Date(),
        updatedAt: new Date(),
        _count: { users: 1, pages: 0, templates: 0 }
      };

      setWorkspaces(prev => [newWorkspace, ...prev]);
      setFormData({ name: '', description: '', icon: '', isPublic: false, settings: '' });
      setShowCreateModal(false);
      toast.success('Workspace created successfully');
    } catch (error) {
      toast.error('Failed to create workspace');
    }
  };

  const handleEditWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkspace) return;

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const updatedWorkspace = {
        ...editingWorkspace,
        ...formData,
        updatedAt: new Date()
      };

      setWorkspaces(prev => prev.map(w => w.id === editingWorkspace.id ? updatedWorkspace : w));
      setShowEditModal(false);
      setEditingWorkspace(null);
      toast.success('Workspace updated successfully');
    } catch (error) {
      toast.error('Failed to update workspace');
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!deletingWorkspace) return;

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setWorkspaces(prev => prev.filter(w => w.id !== deletingWorkspace.id));
      setShowDeleteModal(false);
      setDeletingWorkspace(null);
      toast.success('Workspace deleted successfully');
    } catch (error) {
      toast.error('Failed to delete workspace');
    }
  };

  const openEditModal = (workspace: Workspace) => {
    setEditingWorkspace(workspace);
    setFormData({
      name: workspace.name,
      description: workspace.description || '',
      icon: workspace.icon || '',
      isPublic: workspace.isPublic,
      settings: workspace.settings || ''
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (workspace: Workspace) => {
    setDeletingWorkspace(workspace);
    setShowDeleteModal(true);
  };

  const WorkspaceSkeleton = () => (
    <div className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
          <div>
            <div className="h-5 bg-gray-200 rounded w-32 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-24"></div>
          </div>
        </div>
        <div className="w-8 h-8 bg-gray-200 rounded"></div>
      </div>
      <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
      <div className="flex justify-between items-center">
        <div className="flex space-x-4">
          <div className="h-4 bg-gray-200 rounded w-16"></div>
          <div className="h-4 bg-gray-200 rounded w-16"></div>
          <div className="h-4 bg-gray-200 rounded w-20"></div>
        </div>
        <div className="h-4 bg-gray-200 rounded w-20"></div>
      </div>
    </div>
  );

  const EmptyState = () => (
    <div className="text-center py-16">
      <Layout className="mx-auto h-16 w-16 text-gray-400 mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">No workspaces found</h3>
      <p className="text-gray-500 mb-6">
        {searchQuery || visibilityFilter !== 'all' 
          ? 'Try adjusting your search or filters' 
          : 'Get started by creating your first workspace'}
      </p>
      <button
        onClick={() => setShowCreateModal(true)}
        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        <Plus className="h-4 w-4 mr-2" />
        Create Workspace
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Workspaces</h1>
              <p className="mt-2 text-gray-600">
                Manage your collaborative workspaces and organize your content
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Workspace
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search workspaces..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'public' | 'private')}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Workspaces</option>
              <option value="public">Public Only</option>
              <option value="private">Private Only</option>
            </select>
          </div>
        </div>

        {/* Workspace Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <WorkspaceSkeleton key={i} />
            ))}
          </div>
        ) : filteredWorkspaces.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredWorkspaces.map((workspace) => (
              <div
                key={workspace.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-lg">
                      {workspace.icon || '📁'}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{workspace.name}</h3>
                      <div className="flex items-center space-x-1 text-sm text-gray-500">
                        {workspace.isPublic ? (
                          <>
                            <Globe className="h-3 w-3" />
                            <span>Public</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" />
                            <span>Private</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="relative">
                    <button className="p-1 rounded-md hover:bg-gray-100">
                      <MoreHorizontal className="h-4 w-4 text-gray-400" />
                    </button>
                  </div>
                </div>

                {workspace.description && (
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {workspace.description}
                  </p>
                )}

                <div className="flex justify-between items-center text-sm text-gray-500 mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1">
                      <Users className="h-3 w-3" />
                      <span>{workspace._count?.users || 0}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <FileText className="h-3 w-3" />
                      <span>{workspace._count?.pages || 0}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Layout className="h-3 w-3" />
                      <span>{workspace._count?.templates || 0}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>{workspace.updatedAt.toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => openEditModal(workspace)}
                    className