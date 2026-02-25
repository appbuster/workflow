'use client';

import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Edit3, 
  Trash2, 
  Eye, 
  FileText,
  Calendar,
  User,
  Building2,
  Hash,
  Clock,
  Globe,
  Lock,
  ChevronDown,
  X
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Page {
  id: string;
  title: string;
  content?: string;
  parentId?: string;
  position: number;
  icon?: string;
  coverImage?: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
  viewCount: number;
  userId: string;
  workspaceId: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  workspace?: {
    id: string;
    name: string;
  };
  tags?: Array<{
    id: string;
    name: string;
    color: string;
  }>;
}

interface Filters {
  isPublished?: boolean;
  userId?: string;
  workspaceId?: string;
  hasParent?: boolean;
}

export default function PagesListPage() {
  const [pages, setPages] = useState<Page[]>([]);
  const [filteredPages, setFilteredPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<Filters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'title' | 'createdAt' | 'updatedAt' | 'viewCount' | 'position'>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pageToDelete, setPageToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchPages();
  }, []);

  useEffect(() => {
    filterAndSortPages();
  }, [pages, searchQuery, filters, sortBy, sortOrder]);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/pages');
      if (!response.ok) throw new Error('Failed to fetch pages');
      const data = await response.json();
      setPages(data);
    } catch (error) {
      toast.error('Failed to load pages');
      console.error('Error fetching pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortPages = () => {
    let filtered = pages.filter(page => {
      const matchesSearch = !searchQuery || 
        page.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        page.content?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesPublished = filters.isPublished === undefined || page.isPublished === filters.isPublished;
      const matchesUser = !filters.userId || page.userId === filters.userId;
      const matchesWorkspace = !filters.workspaceId || page.workspaceId === filters.workspaceId;
      const matchesParent = filters.hasParent === undefined || 
        (filters.hasParent ? !!page.parentId : !page.parentId);

      return matchesSearch && matchesPublished && matchesUser && matchesWorkspace && matchesParent;
    });

    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'createdAt':
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
        case 'updatedAt':
          aValue = new Date(a.updatedAt).getTime();
          bValue = new Date(b.updatedAt).getTime();
          break;
        case 'viewCount':
          aValue = a.viewCount;
          bValue = b.viewCount;
          break;
        case 'position':
          aValue = a.position;
          bValue = b.position;
          break;
        default:
          return 0;
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    setFilteredPages(filtered);
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/pages/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete page');
      
      setPages(pages.filter(page => page.id !== id));
      toast.success('Page deleted successfully');
    } catch (error) {
      toast.error('Failed to delete page');
      console.error('Error deleting page:', error);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await Promise.all(selectedPages.map(id => 
        fetch(`/api/pages/${id}`, { method: 'DELETE' })
      ));
      
      setPages(pages.filter(page => !selectedPages.includes(page.id)));
      setSelectedPages([]);
      toast.success(`${selectedPages.length} pages deleted successfully`);
    } catch (error) {
      toast.error('Failed to delete pages');
      console.error('Error deleting pages:', error);
    }
  };

  const handleTogglePublish = async (id: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/pages/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !currentStatus }),
      });
      
      if (!response.ok) throw new Error('Failed to update page');
      
      setPages(pages.map(page => 
        page.id === id ? { ...page, isPublished: !currentStatus } : page
      ));
      
      toast.success(`Page ${!currentStatus ? 'published' : 'unpublished'} successfully`);
    } catch (error) {
      toast.error('Failed to update page');
      console.error('Error updating page:', error);
    }
  };

  const resetFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date));
  };

  const LoadingSkeleton = () => (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 flex-1">
              <div className="w-4 h-4 bg-gray-200 rounded animate-pulse" />
              <div className="flex items-center space-x-3 flex-1">
                <div className="w-8 h-8 bg-gray-200 rounded animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse" />
                  <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-6 bg-gray-200 rounded animate-pulse" />
              <div className="w-8 h-8 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const EmptyState = () => (
    <div className="text-center py-12">
      <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">No pages found</h3>
      <p className="text-gray-600 mb-6">
        {searchQuery || Object.keys(filters).length > 0
          ? 'Try adjusting your search or filters'
          : 'Get started by creating your first page'
        }
      </p>
      {(searchQuery || Object.keys(filters).length > 0) && (
        <button
          onClick={resetFilters}
          className="text-blue-600 hover:text-blue-700 font-medium"
        >
          Clear filters
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Pages</h1>
              <p className="text-gray-600 mt-1">
                Manage your pages and content
              </p>
            </div>
            <button
              onClick={() => window.location.href = '/pages/new'}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>New Page</span>
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search pages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-4 h-4" />
                <span>Filters</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>
              
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field as any);
                  setSortOrder(order as 'asc' | 'desc');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="updatedAt-desc">Recently Updated</option>
                <option value="createdAt-desc">Recently Created</option>
                <option value="title-asc">Title A-Z</option>
                <option value="title-desc">Title Z-A</option>
                <option value="viewCount-desc">Most Viewed</option>
                <option value="position-asc">Position</option>
              </select>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <select
                value={filters.isPublished === undefined ? '' : String(filters.isPublished)}
                onChange={(e) => setFilters({
                  ...filters,
                  isPublished: e.target.value === '' ? undefined : e.target.value === 'true'
                })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Status</option>
                <option value="true">Published</option>
                <option value="false">Draft</option>
              </select>

              <select
                value={filters.hasParent === undefined ? '' : String(filters.hasParent)}
                onChange={(e) => setFilters({
                  ...filters,
                  hasParent: e.target.value === '' ? undefined : e.target.value === 'true'
                })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Pages</option>
                <option value="false">Top Level</option>
                <option value="true">Sub Pages</option>
              </select>

              {Object.keys(filters).length > 0 && (
                <button
                  onClick={resetFilters}
                  className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bulk Actions */}
        {selectedPages.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <span className="text-blue-800">
                {selectedPages.length} page{selectedPages.length === 1 ? '' : 's'} selected
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleBulkDelete}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
                >
                