import React, { useState } from 'react';

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

interface TabsProps {
  tabs: Tab[];
  defaultTab?: string;
  onChange?: (tabId: string) => void;
  className?: string;
  variant?: 'default' | 'pills' | 'underline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Tabs: React.FC<TabsProps & { children: React.ReactNode }> = ({
  tabs,
  defaultTab,
  onChange,
  className = '',
  variant = 'default',
  size = 'md',
  fullWidth = false,
  children
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const sizeClasses = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-5 py-2.5'
  };

  const getTabClasses = (tab: Tab) => {
    const isActive = activeTab === tab.id;
    const baseClasses = `
      inline-flex items-center justify-center font-medium transition-all duration-200
      ${sizeClasses[size]}
      ${fullWidth ? 'flex-1' : ''}
      ${tab.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
    `;

    switch (variant) {
      case 'pills':
        return `
          ${baseClasses}
          rounded-lg
          ${
            isActive
              ? 'bg-primary-600 text-white'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-dark-700'
          }
        `;
      case 'underline':
        return `
          ${baseClasses}
          border-b-2
          ${
            isActive
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-gray-600'
          }
        `;
      default:
        return `
          ${baseClasses}
          ${
            isActive
              ? 'bg-white dark:bg-dark-800 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border-b-2 border-transparent'
          }
        `;
    }
  };

  const containerClasses = {
    default: 'border-b border-gray-200 dark:border-dark-700',
    pills: 'bg-gray-100 dark:bg-dark-800 p-1 rounded-lg',
    underline: ''
  };

  return (
    <div className={className}>
      <div className={`${containerClasses[variant]} ${fullWidth ? 'w-full' : ''}`}>
        <nav className={`flex ${variant === 'pills' ? 'space-x-1' : 'space-x-4'}`}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && handleTabChange(tab.id)}
              className={getTabClasses(tab)}
              disabled={tab.disabled}
            >
              {tab.icon && <span className="mr-2">{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
      <div className="mt-4">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child) && child.props.tabId === activeTab) {
            return child;
          }
          return null;
        })}
      </div>
    </div>
  );
};

interface TabPanelProps {
  tabId: string;
  children: React.ReactNode;
}

export const TabPanel: React.FC<TabPanelProps> = ({ children }) => {
  return <div>{children}</div>;
};

// Vertical Tabs Component
interface VerticalTabsProps {
  tabs: Tab[];
  defaultTab?: string;
  onChange?: (tabId: string) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const VerticalTabs: React.FC<VerticalTabsProps & { children: React.ReactNode }> = ({
  tabs,
  defaultTab,
  onChange,
  className = '',
  size = 'md',
  children
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const sizeClasses = {
    sm: 'text-xs px-3 py-2',
    md: 'text-sm px-4 py-2.5',
    lg: 'text-base px-5 py-3'
  };

  return (
    <div className={`flex ${className}`}>
      <div className="w-64 pr-4 border-r border-gray-200 dark:border-dark-700">
        <nav className="space-y-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => !tab.disabled && handleTabChange(tab.id)}
                disabled={tab.disabled}
                className={`
                  w-full flex items-center justify-between rounded-lg transition-all duration-200
                  ${sizeClasses[size]}
                  ${
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 font-medium'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-800 hover:text-gray-900 dark:hover:text-white'
                  }
                  ${tab.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
                `}
              >
                <div className="flex items-center">
                  {tab.icon && <span className="mr-3">{tab.icon}</span>}
                  <span>{tab.label}</span>
                </div>
                {tab.badge !== undefined && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="flex-1 pl-6">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child) && child.props.tabId === activeTab) {
            return child;
          }
          return null;
        })}
      </div>
    </div>
  );
};