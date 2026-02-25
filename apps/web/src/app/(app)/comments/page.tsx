```tsx
'use client';

import { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  Edit3, 
  Trash2, 
  MessageCircle, 
  Calendar,
  CheckCircle,
  XCircle,
  User,
  FileText
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Comment {
  id: string;
  content: string;
  blockId?: string;
  parentId?: string;
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  page?: {
    id: string;
    title: string;
  };
}

interface CommentFormData {
  content: string;
  blockId: string;
  parentId: string;
  isResolved: boolean;
  userId: string;
  pageId: string;
}

export default function CommentsPage() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterResolved, setFilterResolved] = useState<'all' | 'resolved' | 'unresolved'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingComment, setEditingComment] = useState<Comment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState<CommentFormData>({
    content: '',
    blockId: '',
    parentId: '',
    isResolved: false,
    userId: '',
    pageId: ''
  });

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/comments');
      if (!response.ok) throw new Error('Failed to fetch comments');
      const data = await response.json();
      setComments(data);
    } catch (error) {
      toast.error('Failed to load comments');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const url = editingComment ? `/api/comments/${editingComment.id}` : '/api/comments';
      const method = editingComment ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Failed to save comment');

      const savedComment = await response.json();
      
      if (editingComment) {
        setComments(comments.map(c => c.id === editingComment.id ? savedComment : c));
        toast.success('Comment updated successfully');
      } else {
        setComments([savedComment, ...comments]);
        toast.success('Comment created successfully');
      }
      
      handleCloseModal();
    } catch (error) {
      toast.error('Failed to save comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const response = await fetch(`/api/comments/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete comment');

      setComments(comments.filter(c => c.id !== id));
      toast.success('Comment deleted successfully');
    } catch (error) {
      toast.error('Failed to delete comment');
    }
  };

  const handleEdit = (comment: Comment) => {
    setEditingComment(comment);
    setFormData({
      content: comment.content,
      blockId: comment.blockId || '',
      parentId: comment.parentId || '',
      isResolved: comment.isResolved,
      userId: comment.user?.id || '',
      pageId: comment.page?.id || ''
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingComment(null);
    setFormData({
      content: '',
      blockId: '',
      parentId: '',
      isResolved: false,
      userId: '',
      pageId: ''
    });
  };

  const toggleResolved = async (comment: Comment) => {
    try {
      const response = await fetch(`/api/comments/${comment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...comment, isResolved: !comment.isResolved })
      });

      if (!response.ok) throw new Error('Failed to update comment');

      const updatedComment = await response.json();
      setComments(comments.map(c => c.id === comment.id ? updatedComment : c));
      toast.success(`Comment marked as ${!comment.isResolved ? 'resolved' : 'unresolved'}`);
    } catch (error) {
      toast.error('Failed to update comment');
    }
  };

  const filteredComments = comments.filter(comment => {
    const matchesSearch = comment.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         comment.user?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         comment.page?.title.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterResolved === 'all' || 
                         (filterResolved === 'resolved' && comment.isResolved) ||
                         (filterResolved === 'unresolved' && !comment.isResolved);
    
    return matchesSearch && matchesFilter;
  });

  const CommentSkeleton = () => (
    <div className="bg-white rounded-lg border p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
          <div>
            <div className="w-24 h-4 bg-gray-200 rounded mb-2"></div>
            <div className="w-32 h-3 bg-gray-200 rounded"></div>
          </div>
        </div>
        <div className="w-20 h-6 bg-gray-200 rounded-full"></div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="w-full h-4 bg-gray-200 rounded"></div>
        <div className="w-3/4 h-4 bg-gray-200 rounded"></div>
      </div>
      <div className="flex items-center justify-between">
        <div className="w-24 h-4 bg-gray-200 rounded"></div>
        <div className="flex space-x-2">
          <div className="w-8 h-8 bg-gray-200 rounded"></div>
          <div className="w-8 h-8 bg-gray-200 rounded"></div>
          <div className="w-8 h-8 bg-gray-200 rounded"></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <MessageCircle className="w-8 h-8 mr-3 text-blue-600" />
                Comments
              </h1>
              <p className="mt-2 text-gray-600">
                Manage and moderate user comments across your platform
              </p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Comment
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border p-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="relative">
                <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search comments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full sm:w-64"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <select
                  value={filterResolved}
                  onChange={(e) => setFilterResolved(e.target.value as any)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Comments</option>
                  <option value="resolved">Resolved</option>
                  <option value="unresolved">Unresolved</option>
                </select>
              </div>
            </div>
            
            <div className="text-sm text-gray-600">
              {filteredComments.length} of {comments.length} comments
            </div>
          </div>
        </div>

        {/* Comments List */}
        <div className="space-y-6">
          {loading ? (
            Array.from({ length: 6 }, (_, i) => <CommentSkeleton key={i} />)
          ) : filteredComments.length === 0 ? (
            <div className="bg-white rounded-lg border p-12 text-center">
              <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm || filterResolved !== 'all' ? 'No comments found' : 'No comments yet'}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || filterResolved !== 'all' 
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Get started by creating your first comment.'
                }
              </p>
              {!searchTerm && filterResolved === 'all' && (
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create First Comment
                </button>
              )}
            </div>
          ) : (
            filteredComments.map((comment) => (
              <div key={comment.id} className="bg-white rounded-lg border p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {comment.user?.name || 'Anonymous User'}
                      </p>
                      <p className="text-sm text-gray-600">{comment.user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        comment.isResolved
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {comment.isResolved ? 'Resolved' : 'Open'}
                    </span>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-gray-800 leading-relaxed">{comment.content}</p>
                </div>

                {(comment.page || comment.blockId || comment.parentId) && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex flex-wrap gap-4 text-sm">
                      {comment.page && (
                        <div className="flex items-center text-gray-600">
                          <FileText className="w-4 h-4 mr-1" />
                          <span>Page: {comment.page.title}</span>
                        </div>
                      )}
                      {comment.blockId && (
                        <div className="flex items-center text-gray-600">
                          <span>Block: {comment.blockId}</span>
                        </div>
                      )}
                      {comment.parentId && (
                        <div className="flex items-center text-gray-600">
                          <MessageCircle className="w-4 h-4 mr-1" />
                          <span>Reply to: {comment.parentId}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-1" />
                    <span>
                      {new Date(comment.createdAt).toLocaleDateString()} at{' '}
                      {new Date(comment.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => toggleResolved(comment)}
                      className={`p-2 rounded-lg transition-colors ${
                        comment.isResolved
                          ? 'text-yellow-600 hover:bg-yellow-50'
                          : 'text-green-600 hover:bg-green-50'