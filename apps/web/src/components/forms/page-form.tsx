```tsx
import React from 'react';
import { useForm, Controller } from 'react-hook-form';

interface User {
  id: string;
  name: string;
}

interface Workspace {
  id: string;
  name: string;
}

interface Tag {
  id: string;
  name: string;
}

interface PageFormData {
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
  tagIds: string[];
}

interface PageFormProps {
  initialData?: Partial<PageFormData>;
  users: User[];
  workspaces: Workspace[];
  tags: Tag[];
  parentPages?: { id: string; title: string }[];
  isLoading?: boolean;
  onSubmit: (data: PageFormData) => void;
  onCancel: () => void;
}

const PageForm: React.FC<PageFormProps> = ({
  initialData,
  users,
  workspaces,
  tags,
  parentPages = [],
  isLoading = false,
  onSubmit,
  onCancel
}) => {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<PageFormData>({
    defaultValues: {
      id: initialData?.id || '',
      title: initialData?.title || '',
      content: initialData?.content || '',
      parentId: initialData?.parentId || '',
      position: initialData?.position || 0,
      icon: initialData?.icon || '',
      coverImage: initialData?.coverImage || '',
      isPublished: initialData?.isPublished || false,
      createdAt: initialData?.createdAt || new Date(),
      updatedAt: initialData?.updatedAt || new Date(),
      viewCount: initialData?.viewCount || 0,
      userId: initialData?.userId || '',
      workspaceId: initialData?.workspaceId || '',
      tagIds: initialData?.tagIds || []
    }
  });

  const handleFormSubmit = (data: PageFormData) => {
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div>
        <label htmlFor="id" className="block text-sm font-medium text-gray-700">
          ID *
        </label>
        <input
          type="text"
          id="id"
          {...register('id', { required: 'ID is required' })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.id && (
          <p className="mt-2 text-sm text-red-600">{errors.id.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700">
          Title *
        </label>
        <input
          type="text"
          id="title"
          {...register('title', { required: 'Title is required' })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.title && (
          <p className="mt-2 text-sm text-red-600">{errors.title.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="content" className="block text-sm font-medium text-gray-700">
          Content
        </label>
        <textarea
          id="content"
          rows={4}
          {...register('content')}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label htmlFor="parentId" className="block text-sm font-medium text-gray-700">
          Parent Page
        </label>
        <select
          id="parentId"
          {...register('parentId')}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        >
          <option value="">No parent</option>
          {parentPages.map((page) => (
            <option key={page.id} value={page.id}>
              {page.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="position" className="block text-sm font-medium text-gray-700">
          Position *
        </label>
        <input
          type="number"
          id="position"
          {...register('position', { 
            required: 'Position is required',
            valueAsNumber: true,
            min: { value: 0, message: 'Position must be 0 or greater' }
          })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.position && (
          <p className="mt-2 text-sm text-red-600">{errors.position.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="icon" className="block text-sm font-medium text-gray-700">
          Icon
        </label>
        <input
          type="text"
          id="icon"
          {...register('icon')}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label htmlFor="coverImage" className="block text-sm font-medium text-gray-700">
          Cover Image URL
        </label>
        <input
          type="url"
          id="coverImage"
          {...register('coverImage', {
            pattern: {
              value: /^https?:\/\/.+/,
              message: 'Please enter a valid URL'
            }
          })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.coverImage && (
          <p className="mt-2 text-sm text-red-600">{errors.coverImage.message}</p>
        )}
      </div>

      <div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="isPublished"
            {...register('isPublished')}
            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
          />
          <label htmlFor="isPublished" className="ml-2 block text-sm text-gray-900">
            Published *
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="createdAt" className="block text-sm font-medium text-gray-700">
          Created At *
        </label>
        <input
          type="datetime-local"
          id="createdAt"
          {...register('createdAt', { 
            required: 'Created date is required',
            valueAsDate: true
          })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.createdAt && (
          <p className="mt-2 text-sm text-red-600">{errors.createdAt.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="updatedAt" className="block text-sm font-medium text-gray-700">
          Updated At *
        </label>
        <input
          type="datetime-local"
          id="updatedAt"
          {...register('updatedAt', { 
            required: 'Updated date is required',
            valueAsDate: true
          })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.updatedAt && (
          <p className="mt-2 text-sm text-red-600">{errors.updatedAt.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="viewCount" className="block text-sm font-medium text-gray-700">
          View Count *
        </label>
        <input
          type="number"
          id="viewCount"
          {...register('viewCount', { 
            required: 'View count is required',
            valueAsNumber: true,
            min: { value: 0, message: 'View count must be 0 or greater' }
          })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
        {errors.viewCount && (
          <p className="mt-2 text-sm text-red-600">{errors.viewCount.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="userId" className="block text-sm font-medium text-gray-700">
          User *
        </label>
        <select
          id="userId"
          {...register('userId', { required: 'User is required' })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        >
          <option value="">Select a user</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
        {errors.userId && (
          <p className="mt-2 text-sm text-red-600">{errors.userId.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="workspaceId" className="block text-sm font-medium text-gray-700">
          Workspace *
        </label>
        <select
          id="workspaceId"
          {...register('workspaceId', { required: 'Workspace is required' })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        >
          <option value="">Select a workspace</option>
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))}
        </select>
        {errors.workspaceId && (
          <p className="mt-2 text-sm text-red-600">{errors.workspaceId.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="tagIds" className="block text-sm font-medium text-gray-700">
          Tags
        </label>
        <Controller
          name="tagIds"
          control={control}
          render={({ field: { onChange, value } }) => (
            <select
              multiple
              id="tagIds"
              value={value}
              onChange={(e) => {
                const selectedValues = Array.from(e