import React, { useEffect } from 'react';

interface SlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
}

export const SlidePanel: React.FC<SlidePanelProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'lg',
  footer
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide Panel */}
      <div
        className={`fixed inset-y-0 right-0 z-50 ${sizeClasses[size]} w-full bg-white dark:bg-dark-800 shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="slide-panel-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-dark-700 bg-gray-50 dark:bg-dark-900">
          <h2
            id="slide-panel-title"
            className="text-xl font-semibold text-gray-900 dark:text-white"
          >
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-dark-700 transition-colors"
            aria-label="Close panel"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-dark-700 bg-gray-50 dark:bg-dark-900">
            {footer}
          </div>
        )}
      </div>
    </>
  );
};

interface DetailSectionProps {
  title: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}

export const DetailSection: React.FC<DetailSectionProps> = ({ title, children, icon }) => (
  <div className="mb-6">
    <div className="flex items-center space-x-2 mb-4">
      {icon && <div className="text-primary-600 dark:text-primary-400">{icon}</div>}
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
    </div>
    <div className="space-y-3">
      {children}
    </div>
  </div>
);

interface DetailItemProps {
  label: string;
  value: React.ReactNode;
  fullWidth?: boolean;
}

export const DetailItem: React.FC<DetailItemProps> = ({ label, value, fullWidth = false }) => (
  <div className={fullWidth ? 'col-span-2' : ''}>
    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</dt>
    <dd className="text-sm text-gray-900 dark:text-white">{value}</dd>
  </div>
);

interface DetailGridProps {
  children: React.ReactNode;
  columns?: 1 | 2;
}

export const DetailGrid: React.FC<DetailGridProps> = ({ children, columns = 2 }) => (
  <dl className={`grid ${columns === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
    {children}
  </dl>
);