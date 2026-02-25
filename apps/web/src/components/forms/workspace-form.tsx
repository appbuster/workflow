```tsx
import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

interface WorkspaceFormData {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
  settings?: string;
}

interface WorkspaceFormProps {
  initialData?: Partial<WorkspaceFormData>;
  onSubmit: (data: WorkspaceFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
  mode?: 'create' | 'edit';
}

const schema = yup.object().shape({
  id: yup.string().required('ID is required'),
  name: yup.string().required('Name is required').min(1, 'Name must be at least 1 character'),
  description: yup.string().optional(),
  icon: yup.string().optional(),
  isPublic: yup.boolean().required('Public status is required'),
  createdAt: yup.date().required('Created date is required'),
  updatedAt: yup.date().required('Updated date is required'),
  settings: yup.string().optional(),
});

const WorkspaceForm: React.FC<WorkspaceFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = 'create'
}) => {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<WorkspaceFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      id: initialData?.id || '',
      name: initialData?.name || '',
      description: initialData?.description || '',
      icon: initialData?.icon || '',
      isPublic: initialData?.isPublic ?? true,
      createdAt: initialData?.createdAt || new Date(),
      updatedAt: initialData?.updatedAt || new Date(),
      settings: initialData?.settings || '',
    }
  });

  const handleFormSubmit = async (data: WorkspaceFormData) => {
    try {
      await onSubmit(data);
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  const isFormLoading = isLoading || isSubmitting;

  return (
    <div className="workspace-form">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="form-group">
          <label htmlFor="id" className="block text-sm font-medium text-gray-700">
            ID *
          </label>
          <input
            type="text"
            id="id"
            {...register('id')}
            disabled={mode === 'edit' || isFormLoading}
            className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
              errors.id ? 'border-red-500' : ''
            } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          {errors.id && (
            <p className="mt-2 text-sm text-red-600">{errors.id.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Name *
          </label>
          <input
            type="text"
            id="name"
            {...register('name')}
            disabled={isFormLoading}
            className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
              errors.name ? 'border-red-500' : ''
            } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          {errors.name && (
            <p className="mt-2 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            {...register('description')}
            disabled={isFormLoading}
            className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
              errors.description ? 'border-red-500' : ''
            } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          {errors.description && (
            <p className="mt-2 text-sm text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="icon" className="block text-sm font-medium text-gray-700">
            Icon
          </label>
          <input
            type="text"
            id="icon"
            {...register('icon')}
            disabled={isFormLoading}
            placeholder="Icon URL or identifier"
            className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
              errors.icon ? 'border-red-500' : ''
            } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          {errors.icon && (
            <p className="mt-2 text-sm text-red-600">{errors.icon.message}</p>
          )}
        </div>

        <div className="form-group">
          <div className="flex items-center">
            <Controller
              name="isPublic"
              control={control}
              render={({ field }) => (
                <input
                  type="checkbox"
                  id="isPublic"
                  checked={field.value}
                  onChange={field.onChange}
                  disabled={isFormLoading}
                  className={`h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded ${
                    isFormLoading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                />
              )}
            />
            <label htmlFor="isPublic" className="ml-2 block text-sm text-gray-900">
              Public Workspace *
            </label>
          </div>
          {errors.isPublic && (
            <p className="mt-2 text-sm text-red-600">{errors.isPublic.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="createdAt" className="block text-sm font-medium text-gray-700">
            Created At *
          </label>
          <Controller
            name="createdAt"
            control={control}
            render={({ field }) => (
              <input
                type="datetime-local"
                id="createdAt"
                value={field.value instanceof Date ? field.value.toISOString().slice(0, 16) : field.value}
                onChange={(e) => field.onChange(new Date(e.target.value))}
                disabled={mode === 'edit' || isFormLoading}
                className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
                  errors.createdAt ? 'border-red-500' : ''
                } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
            )}
          />
          {errors.createdAt && (
            <p className="mt-2 text-sm text-red-600">{errors.createdAt.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="updatedAt" className="block text-sm font-medium text-gray-700">
            Updated At *
          </label>
          <Controller
            name="updatedAt"
            control={control}
            render={({ field }) => (
              <input
                type="datetime-local"
                id="updatedAt"
                value={field.value instanceof Date ? field.value.toISOString().slice(0, 16) : field.value}
                onChange={(e) => field.onChange(new Date(e.target.value))}
                disabled={isFormLoading}
                className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
                  errors.updatedAt ? 'border-red-500' : ''
                } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
            )}
          />
          {errors.updatedAt && (
            <p className="mt-2 text-sm text-red-600">{errors.updatedAt.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="settings" className="block text-sm font-medium text-gray-700">
            Settings (JSON)
          </label>
          <textarea
            id="settings"
            rows={4}
            {...register('settings')}
            disabled={isFormLoading}
            placeholder="Enter JSON configuration"
            className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-mono ${
              errors.settings ? 'border-red-500' : ''
            } ${isFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          {errors.settings && (
            <p className="mt-2 text-sm text-red-600">{errors.settings.message}</p>
          )}
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isFormLoading}
            className={`px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
              isFormLoading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isFormLoading}
            className={`px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${