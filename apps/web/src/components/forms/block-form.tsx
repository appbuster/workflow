```tsx
import React from 'react';
import { useForm, Controller } from 'react-hook-form';

interface Block {
  id: string;
  type: BlockType;
  content?: string;
  position: number;
  properties?: string;
  parentId?: string;
  createdAt: Date;
  updatedAt: Date;
}

enum BlockType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  CODE = 'CODE',
  QUOTE = 'QUOTE',
  HEADING = 'HEADING'
}

interface BlockFormData {
  id: string;
  type: BlockType;
  content?: string;
  position: number;
  properties?: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
}

interface BlockFormProps {
  initialData?: Partial<Block>;
  onSubmit: (data: BlockFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const BlockForm: React.FC<BlockFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false
}) => {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<BlockFormData>({
    defaultValues: {
      id: initialData?.id || '',
      type: initialData?.type || BlockType.TEXT,
      content: initialData?.content || '',
      position: initialData?.position || 0,
      properties: initialData?.properties || '',
      parentId: initialData?.parentId || '',
      createdAt: initialData?.createdAt 
        ? new Date(initialData.createdAt).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16),
      updatedAt: initialData?.updatedAt
        ? new Date(initialData.updatedAt).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16)
    }
  });

  const handleFormSubmit = async (data: BlockFormData) => {
    try {
      await onSubmit(data);
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  const isFormLoading = isLoading || isSubmitting;

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="block-form">
      <div className="form-group">
        <label htmlFor="id">ID *</label>
        <input
          id="id"
          type="text"
          {...register('id', {
            required: 'ID is required'
          })}
          disabled={isFormLoading}
        />
        {errors.id && <span className="error">{errors.id.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="type">Type *</label>
        <Controller
          name="type"
          control={control}
          rules={{ required: 'Type is required' }}
          render={({ field }) => (
            <select
              id="type"
              {...field}
              disabled={isFormLoading}
            >
              {Object.values(BlockType).map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          )}
        />
        {errors.type && <span className="error">{errors.type.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="content">Content</label>
        <textarea
          id="content"
          {...register('content')}
          disabled={isFormLoading}
          rows={4}
        />
        {errors.content && <span className="error">{errors.content.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="position">Position *</label>
        <input
          id="position"
          type="number"
          {...register('position', {
            required: 'Position is required',
            valueAsNumber: true,
            min: {
              value: 0,
              message: 'Position must be 0 or greater'
            }
          })}
          disabled={isFormLoading}
        />
        {errors.position && <span className="error">{errors.position.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="properties">Properties</label>
        <textarea
          id="properties"
          {...register('properties')}
          disabled={isFormLoading}
          rows={3}
        />
        {errors.properties && <span className="error">{errors.properties.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="parentId">Parent ID</label>
        <input
          id="parentId"
          type="text"
          {...register('parentId')}
          disabled={isFormLoading}
        />
        {errors.parentId && <span className="error">{errors.parentId.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="createdAt">Created At *</label>
        <input
          id="createdAt"
          type="datetime-local"
          {...register('createdAt', {
            required: 'Created at is required'
          })}
          disabled={isFormLoading}
        />
        {errors.createdAt && <span className="error">{errors.createdAt.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="updatedAt">Updated At *</label>
        <input
          id="updatedAt"
          type="datetime-local"
          {...register('updatedAt', {
            required: 'Updated at is required'
          })}
          disabled={isFormLoading}
        />
        {errors.updatedAt && <span className="error">{errors.updatedAt.message}</span>}
      </div>

      <div className="form-actions">
        <button
          type="button"
          onClick={onCancel}
          disabled={isFormLoading}
          className="btn btn-cancel"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isFormLoading}
          className="btn btn-primary"
        >
          {isFormLoading ? 'Submitting...' : 'Submit'}
        </button>
      </div>
    </form>
  );
};

export default BlockForm;
```