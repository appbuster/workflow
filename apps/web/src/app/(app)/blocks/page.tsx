'use client'

import { useState, useEffect } from 'react'
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye, 
  Calendar,
  Hash,
  Type,
  MapPin,
  User,
  FileText,
  AlertCircle,
  Loader2
} from 'lucide-react'

interface Block {
  id: string
  type: string
  content?: string
  position: number
  properties?: string
  parentId?: string
  createdAt: Date
  updatedAt: Date
  page?: {
    id: string
    title: string
  }
  user?: {
    id: string
    name: string
  }
}

interface BlockFormData {
  type: string
  content: string
  position: number
  properties: string
  parentId: string
}

const BLOCK_TYPES = [
  'paragraph',
  'heading',
  'image',
  'video',
  'code',
  'quote',
  'list',
  'table',
  'divider'
]

export default function BlocksPage() {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [filteredBlocks, setFilteredBlocks] = useState<Block[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingBlock, setEditingBlock] = useState<Block | null>(null)
  const [formData, setFormData] = useState<BlockFormData>({
    type: '',
    content: '',
    position: 0,
    properties: '',
    parentId: ''
  })
  const [formLoading, setFormLoading] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  useEffect(() => {
    fetchBlocks()
  }, [])

  useEffect(() => {
    filterBlocks()
  }, [blocks, searchTerm, selectedType])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const fetchBlocks = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/blocks')
      if (!response.ok) throw new Error('Failed to fetch blocks')
      const data = await response.json()
      setBlocks(data)
    } catch (error) {
      showToast('Failed to load blocks', 'error')
    } finally {
      setLoading(false)
    }
  }

  const filterBlocks = () => {
    let filtered = blocks

    if (searchTerm) {
      filtered = filtered.filter(block =>
        block.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        block.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        block.id.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedType) {
      filtered = filtered.filter(block => block.type === selectedType)
    }

    setFilteredBlocks(filtered)
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
  }

  const resetForm = () => {
    setFormData({
      type: '',
      content: '',
      position: 0,
      properties: '',
      parentId: ''
    })
  }

  const handleCreate = () => {
    resetForm()
    setShowCreateModal(true)
  }

  const handleEdit = (block: Block) => {
    setEditingBlock(block)
    setFormData({
      type: block.type,
      content: block.content || '',
      position: block.position,
      properties: block.properties || '',
      parentId: block.parentId || ''
    })
    setShowEditModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormLoading(true)

    try {
      const url = editingBlock ? `/api/blocks/${editingBlock.id}` : '/api/blocks'
      const method = editingBlock ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error(`Failed to ${editingBlock ? 'update' : 'create'} block`)

      await fetchBlocks()
      setShowCreateModal(false)
      setShowEditModal(false)
      setEditingBlock(null)
      resetForm()
      showToast(`Block ${editingBlock ? 'updated' : 'created'} successfully`, 'success')
    } catch (error) {
      showToast(`Failed to ${editingBlock ? 'update' : 'create'} block`, 'error')
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this block?')) return

    try {
      const response = await fetch(`/api/blocks/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Failed to delete block')

      await fetchBlocks()
      showToast('Block deleted successfully', 'success')
    } catch (error) {
      showToast('Failed to delete block', 'error')
    }
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const truncateText = (text: string, maxLength: number) => {
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
  }

  const SkeletonRow = () => (
    <div className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-4 bg-gray-300 rounded w-24"></div>
        <div className="h-6 bg-gray-300 rounded w-16"></div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-3 bg-gray-300 rounded w-full"></div>
        <div className="h-3 bg-gray-300 rounded w-3/4"></div>
      </div>
      <div className="flex items-center justify-between">
        <div className="h-3 bg-gray-300 rounded w-32"></div>
        <div className="flex space-x-2">
          <div className="h-8 w-8 bg-gray-300 rounded"></div>
          <div className="h-8 w-8 bg-gray-300 rounded"></div>
          <div className="h-8 w-8 bg-gray-300 rounded"></div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Blocks</h1>
          <p className="text-gray-600">Manage your content blocks</p>
        </div>

        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search blocks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              {BLOCK_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            <button
              onClick={handleCreate}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Block
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : filteredBlocks.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {blocks.length === 0 ? 'No blocks yet' : 'No blocks found'}
            </h3>
            <p className="text-gray-600 mb-6">
              {blocks.length === 0 
                ? 'Create your first block to get started'
                : 'Try adjusting your search or filter criteria'
              }
            </p>
            {blocks.length === 0 && (
              <button
                onClick={handleCreate}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 mx-auto transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Block
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredBlocks.map((block) => (
              <div key={block.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Hash className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600 font-mono">{block.id.substring(0, 8)}</span>
                  </div>
                  <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">
                    {block.type}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">Position: {block.position}</span>
                  </div>
                  {block.content && (
                    <p className="text-gray-900 text-sm leading-relaxed">
                      {truncateText(block.content, 100)}
                    </p>
                  )}
                </div>

                <div className="space-y-2 mb-4 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    <span>Created: {formatDate(block.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    <span>Updated: {formatDate(block.updatedAt)}</span>
                  </div>
                  {block.parentId && (
                    <div className="flex items-center gap-2">
                      <FileText className="w-3 h-3" />
                      <span>Parent: {block.parentId.substring(0, 8)}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => handleEdit(block)}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(block.id)}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {(showCreateModal || showEditModal) && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingBlock ? 'Edit Block' : 'Create Block'}
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select type</option>
                    {BLOCK_TYPES.map(type => (
                      <option key={