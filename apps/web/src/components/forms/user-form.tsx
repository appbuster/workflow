```tsx
import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: UserRole;
  isActive: boolean;
  lastSeen?: Date;
  preferences?: string;
}

enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  MODERATOR = 'moderator',
  VIEWER = 'viewer'
}

interface UserFormProps {
  initialData?: Partial<User>;
  onSubmit: (data: User) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const userSchema = yup.object().shape({
  id: yup.string().required('ID is required'),
  email: yup.string().email('Invalid email format').required('Email is required'),
  name: yup.string().required('Name is required'),
  avatar: yup.string().url('Invalid URL format').optional(),
  role: yup.string().oneOf(Object.values(UserRole)).required('Role is required'),
  isActive: yup.boolean().required('Active status is required'),
  lastSeen: yup.date().optional().nullable(),
  preferences: yup.string().optional()
});

const UserForm: React.FC<UserFormProps> = ({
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
  } = useForm<User>({
    resolver: yupResolver(userSchema),
    defaultValues: {
      id: initialData?.id || '',
      email: initialData?.email || '',
      name: initialData?.name || '',
      avatar: initialData?.avatar || '',
      role: initialData?.role || UserRole.USER,
      isActive: initialData?.isActive ?? true,
      lastSeen: initialData?.lastSeen || undefined,
      preferences: initialData?.preferences || ''
    }
  });

  const handleFormSubmit = async (data: User) => {
    try {
      await onSubmit(data);
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  const isFormLoading = isLoading || isSubmitting;

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="user-form">
      <div className="form-group">
        <label htmlFor="id">ID *</label>
        <input
          id="id"
          type="text"
          {...register('id')}
          disabled={isFormLoading}
          className={errors.id ? 'error' : ''}
        />
        {errors.id && <span className="error-message">{errors.id.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="email">Email *</label>
        <input
          id="email"
          type="email"
          {...register('email')}
          disabled={isFormLoading}
          className={errors.email ? 'error' : ''}
        />
        {errors.email && <span className="error-message">{errors.email.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="name">Name *</label>
        <input
          id="name"
          type="text"
          {...register('name')}
          disabled={isFormLoading}
          className={errors.name ? 'error' : ''}
        />
        {errors.name && <span className="error-message">{errors.name.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="avatar">Avatar URL</label>
        <input
          id="avatar"
          type="text"
          {...register('avatar')}
          disabled={isFormLoading}
          className={errors.avatar ? 'error' : ''}
        />
        {errors.avatar && <span className="error-message">{errors.avatar.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="role">Role *</label>
        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <select
              id="role"
              {...field}
              disabled={isFormLoading}
              className={errors.role ? 'error' : ''}
            >
              {Object.values(UserRole).map((role) => (
                <option key={role} value={role}>
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </option>
              ))}
            </select>
          )}
        />
        {errors.role && <span className="error-message">{errors.role.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="isActive">
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <input
                id="isActive"
                type="checkbox"
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={isFormLoading}
              />
            )}
          />
          Active Status *
        </label>
        {errors.isActive && <span className="error-message">{errors.isActive.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="lastSeen">Last Seen</label>
        <Controller
          name="lastSeen"
          control={control}
          render={({ field }) => (
            <input
              id="lastSeen"
              type="datetime-local"
              value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
              onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : null)}
              disabled={isFormLoading}
              className={errors.lastSeen ? 'error' : ''}
            />
          )}
        />
        {errors.lastSeen && <span className="error-message">{errors.lastSeen.message}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="preferences">Preferences</label>
        <textarea
          id="preferences"
          {...register('preferences')}
          disabled={isFormLoading}
          rows={4}
          className={errors.preferences ? 'error' : ''}
        />
        {errors.preferences && <span className="error-message">{errors.preferences.message}</span>}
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
          className="btn btn-submit"
        >
          {isFormLoading ? 'Submitting...' : 'Submit'}
        </button>
      </div>
    </form>
  );
};

export default UserForm;
```