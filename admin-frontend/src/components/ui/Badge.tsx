import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'primary';
type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  dot = false
}) => {
  const variantClasses = {
    default: 'bg-slate-600 text-white border border-slate-700 shadow-sm',
    success: 'bg-emerald-500 text-white border border-emerald-600 shadow-sm shadow-emerald-500/30',
    warning: 'bg-orange-500 text-white border border-orange-600 shadow-sm shadow-orange-500/30',
    danger: 'bg-red-500 text-white border border-red-600 shadow-sm shadow-red-500/30',
    info: 'bg-blue-500 text-white border border-blue-600 shadow-sm shadow-blue-500/30',
    primary: 'bg-indigo-500 text-white border border-indigo-600 shadow-sm shadow-indigo-500/30'
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base'
  };

  const dotColors = {
    default: 'bg-white',
    success: 'bg-white',
    warning: 'bg-white',
    danger: 'bg-white',
    info: 'bg-white',
    primary: 'bg-white'
  };

  return (
    <span
      className={`
        inline-flex items-center font-bold rounded-full
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `}
    >
      {dot && (
        <span className={`-ml-0.5 mr-1.5 h-2 w-2 rounded-full ${dotColors[variant]} animate-pulse`} />
      )}
      {children}
    </span>
  );
};

interface StatusBadgeProps {
  status: 'active' | 'inactive' | 'pending' | 'approved' | 'rejected' | 'suspended' | 'draft' | 'published';
  size?: BadgeSize;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const statusConfig = {
    active: { variant: 'success' as BadgeVariant, label: 'Active', dot: true },
    inactive: { variant: 'default' as BadgeVariant, label: 'Inactive', dot: true },
    pending: { variant: 'warning' as BadgeVariant, label: 'Pending', dot: true },
    approved: { variant: 'success' as BadgeVariant, label: 'Approved', dot: false },
    rejected: { variant: 'danger' as BadgeVariant, label: 'Rejected', dot: false },
    suspended: { variant: 'danger' as BadgeVariant, label: 'Suspended', dot: true },
    draft: { variant: 'default' as BadgeVariant, label: 'Draft', dot: false },
    published: { variant: 'success' as BadgeVariant, label: 'Published', dot: false }
  };

  const config = statusConfig[status];

  return (
    <Badge variant={config.variant} size={size} dot={config.dot}>
      {config.label}
    </Badge>
  );
};

interface UserRoleBadgeProps {
  role: 'admin' | 'tutor' | 'student';
  size?: BadgeSize;
}

export const UserRoleBadge: React.FC<UserRoleBadgeProps> = ({ role, size = 'md' }) => {
  const roleConfig = {
    admin: { variant: 'danger' as BadgeVariant, label: 'Admin', icon: '👑' },
    tutor: { variant: 'primary' as BadgeVariant, label: 'Tutor', icon: '👨‍🏫' },
    student: { variant: 'info' as BadgeVariant, label: 'Student', icon: '👨‍🎓' }
  };

  const config = roleConfig[role];

  return (
    <Badge variant={config.variant} size={size}>
      <span className="mr-1">{config.icon}</span>
      {config.label}
    </Badge>
  );
};

interface CourseBadgeProps {
  type: 'free' | 'paid' | 'hybrid';
  size?: BadgeSize;
}

export const CourseBadge: React.FC<CourseBadgeProps> = ({ type, size = 'md' }) => {
  const typeConfig = {
    free: { variant: 'success' as BadgeVariant, label: 'Free' },
    paid: { variant: 'primary' as BadgeVariant, label: 'Paid' },
    hybrid: { variant: 'warning' as BadgeVariant, label: 'Hybrid' }
  };

  const config = typeConfig[type];

  return (
    <Badge variant={config.variant} size={size}>
      {config.label}
    </Badge>
  );
};