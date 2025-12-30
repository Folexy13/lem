
import React, { useState, useEffect } from 'react';
import { Card, InfoCard, StatCard } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { StatusBadge } from '../components/ui/Badge';
import { Modal, ConfirmModal } from '../components/ui/Modal';
import { Tabs, TabPanel } from '../components/ui/Tabs';
import { Input, Select, Switch, Textarea } from '../components/ui/Form';
import { useNotification } from '../contexts/NotificationContext';
import api from '../services/api';

interface Advertisement {
  id: string;
  title: string;
  description: string;
  type: 'banner' | 'sidebar' | 'popup' | 'video' | 'inline';
  placement: 'home' | 'courses' | 'lessons' | 'global';
  imageUrl?: string;
  linkUrl: string;
  targetAudience: 'all' | 'students' | 'free_users' | 'premium_users';
  status: 'active' | 'inactive' | 'scheduled' | 'expired';
  impressions: number;
  clicks: number;
  ctr: number; // Click-through rate
  startDate: string;
  endDate: string;
  budget?: number;
  spent?: number;
  priority: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface AdStats {
  totalAds: number;
  activeAds: number;
  totalImpressions: number;
  totalClicks: number;
  averageCTR: number;
  totalRevenue: number;
  todayImpressions: number;
  todayClicks: number;
}

interface AdPlacement {
  id: string;
  name: string;
  description: string;
  maxAds: number;
  currentAds: number;
  dimensions?: string;
  allowedTypes: string[];
}

export const Advertisements: React.FC = () => {
  const { showNotification } = useNotification();
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdStats | null>(null);
  const [placements, setPlacements] = useState<AdPlacement[]>([]);
  const [selectedAd, setSelectedAd] = useState<Advertisement | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterPlacement, setFilterPlacement] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'scheduled'>('all');
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    totalItems: 0
  });

  // Form states
  const [adForm, setAdForm] = useState({
    title: '',
    description: '',
    type: 'banner' as 'banner' | 'sidebar' | 'popup' | 'video' | 'inline',
    placement: 'home' as 'home' | 'courses' | 'lessons' | 'global',
    imageUrl: '',
    linkUrl: '',
    targetAudience: 'all' as 'all' | 'students' | 'free_users' | 'premium_users',
    status: 'active' as 'active' | 'inactive' | 'scheduled',
    startDate: '',
    endDate: '',
    budget: 0,
    priority: 1
  });

  useEffect(() => {
    fetchAdvertisements();
    fetchStats();
    fetchPlacements();
  }, [activeTab, pagination.currentPage, pagination.pageSize, filterType, filterPlacement, filterStatus]);

  const fetchAdvertisements = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/v1/admin/advertisements', {
        params: {
          page: pagination.currentPage,
          limit: pagination.pageSize,
          search: searchTerm,
          type: filterType !== 'all' ? filterType : undefined,
          placement: filterPlacement !== 'all' ? filterPlacement : undefined,
          status: filterStatus !== 'all' ? filterStatus : undefined,
          tab: activeTab
        }
      });

      setAdvertisements(response.data.advertisements || []);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.totalPages || 1,
        totalItems: response.data.totalItems || 0
      }));
    } catch (error) {
      showNotification('error', 'Failed to fetch advertisements', 'Please try again later');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/api/v1/admin/advertisements/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch ad stats:', error);
    }
  };

  const fetchPlacements = async () => {
    try {
      const response = await api.get('/api/v1/admin/advertisements/placements');
      setPlacements(response.data.placements || []);
    } catch (error) {
      console.error('Failed to fetch placements:', error);
    }
  };

  const handleCreateAd = async () => {
    try {
      await api.post('/api/v1/admin/advertisements', adForm);
      showNotification('success', 'Advertisement Created', 'New advertisement has been created successfully');
      setShowCreateModal(false);
      resetForm();
      fetchAdvertisements();
      fetchStats();
    } catch (error) {
      showNotification('error', 'Failed to create advertisement', 'Please try again');
    }
  };

  const handleUpdateAd = async () => {
    if (!selectedAd) return;

    try {
      await api.put(`/api/v1/admin/advertisements/${selectedAd.id}`, adForm);
      showNotification('success', 'Advertisement Updated', 'Advertisement has been updated successfully');
      setShowEditModal(false);
      fetchAdvertisements();
    } catch (error) {
      showNotification('error', 'Failed to update advertisement', 'Please try again');
    }
  };

  const handleDeleteAd = async () => {
    if (!selectedAd) return;

    try {
      await api.delete(`/api/v1/admin/advertisements/${selectedAd.id}`);
      showNotification('success', 'Advertisement Deleted', 'Advertisement has been deleted successfully');
      setShowDeleteModal(false);
      setSelectedAd(null);
      fetchAdvertisements();
      fetchStats();
    } catch (error) {
      showNotification('error', 'Failed to delete advertisement', 'Please try again');
    }
  };

  const handleToggleStatus = async (ad: Advertisement) => {
    try {
      const newStatus = ad.status === 'active' ? 'inactive' : 'active';
      await api.put(`/api/v1/admin/advertisements/${ad.id}/status`, {
        status: newStatus
      });
      showNotification(
        'success',
        newStatus === 'active' ? 'Advertisement Activated' : 'Advertisement Deactivated',
        `${ad.title} has been ${newStatus === 'active' ? 'activated' : 'deactivated'}`
      );
      fetchAdvertisements();
    } catch (error) {
      showNotification('error', 'Failed to update advertisement status', 'Please try again');
    }
  };

  const handleDuplicateAd = async (ad: Advertisement) => {
    try {
      await api.post(`/api/v1/admin/advertisements/${ad.id}/duplicate`);
      showNotification('success', 'Advertisement Duplicated', `${ad.title} has been duplicated successfully`);
      fetchAdvertisements();
    } catch (error) {
      showNotification('error', 'Failed to duplicate advertisement', 'Please try again');
    }
  };

  const resetForm = () => {
    setAdForm({
      title: '',
      description: '',
      type: 'banner',
      placement: 'home',
      imageUrl: '',
      linkUrl: '',
      targetAudience: 'all',
      status: 'active',
      startDate: '',
      endDate: '',
      budget: 0,
      priority: 1
    });
  };

  const columns = [
    {
      key: 'ad',
      header: 'Advertisement',
      accessor: (ad: Advertisement) => (
        <div className="flex items-center space-x-3">
          {ad.imageUrl ? (
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="w-20 h-12 object-cover rounded-lg"
            />
          ) : (
            <div className="w-20 h-12 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{ad.title}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{ad.type} • {ad.placement}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">Target: {ad.targetAudience}</p>
          </div>
        </div>
      ),
      sortable: true
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (ad: Advertisement) => (
        <div className="space-y-1">
          <StatusBadge status={ad.status as any} />
          {ad.priority > 5 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
              High Priority
            </span>
          )}
        </div>
      )
    },
    {
      key: 'performance',
      header: 'Performance',
      accessor: (ad: Advertisement) => (
        <div className="text-sm space-y-1">
          <p className="text-gray-900 dark:text-white">
            {ad.impressions.toLocaleString()} impressions
          </p>
          <p className="text-gray-500 dark:text-gray-400">
            {ad.clicks.toLocaleString()} clicks
          </p>
          <p className="font-medium text-primary-600 dark:text-primary-400">
            {ad.ctr.toFixed(2)}% CTR
          </p>
        </div>
      ),
      sortable: true
    },
    {
      key: 'budget',
      header: 'Budget',
      accessor: (ad: Advertisement) => (
        <div className="text-sm">
          {ad.budget ? (
            <>
              <p className="font-semibold text-gray-900 dark:text-white">
                ${ad.spent?.toLocaleString() || 0} / ${ad.budget.toLocaleString()}
              </p>
              <div className="mt-1 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-primary-600 h-2 rounded-full"
                  style={{ width: `${Math.min(((ad.spent || 0) / ad.budget) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {((ad.spent || 0) / ad.budget * 100).toFixed(1)}% spent
              </p>
            </>
          ) : (
            <span className="text-gray-400">No budget</span>
          )}
        </div>
      ),
      sortable: true
    },
    {
      key: 'schedule',
      header: 'Schedule',
      accessor: (ad: Advertisement) => (
        <div className="text-sm">
          <p className="text-gray-900 dark:text-white">
            Start: {new Date(ad.startDate).toLocaleDateString()}
          </p>
          <p className="text-gray-500 dark:text-gray-400">
            End: {new Date(ad.endDate).toLocaleDateString()}
          </p>
          {new Date(ad.endDate) < new Date() && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 mt-1">
              Expired
            </span>
          )}
        </div>
      ),
      sortable: true
    }
  ];

  const renderActions = (ad: Advertisement) => (
    <div className="flex items-center space-x-2">
      <button
        onClick={() => {
          setSelectedAd(ad);
          setShowDetailsModal(true);
        }}
        className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
        title="View Details"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      </button>

      <button
        onClick={() => {
          setSelectedAd(ad);
          setShowPreviewModal(true);
        }}
        className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        title="Preview"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </button>

      <button
        onClick={() => {
          setSelectedAd(ad);
          setAdForm({
            title: ad.title,
            description: ad.description,
            type: ad.type,
            placement: ad.placement,
            imageUrl: ad.imageUrl || '',
            linkUrl: ad.linkUrl,
            targetAudience: ad.targetAudience,
            status: ad.status as any,
            startDate: ad.startDate,
            endDate: ad.endDate,
            budget: ad.budget || 0,
            priority: ad.priority
          });
          setShowEditModal(true);
        }}
        className="text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        title="Edit"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      </button>

      <button
        onClick={() => handleDuplicateAd(ad)}
        className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
        title="Duplicate"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </button>

      <button
        onClick={() => handleToggleStatus(ad)}
        className={ad.status === 'active' ? "text-yellow-600 hover:text-yellow-700 dark:text-yellow-400 dark:hover:text-yellow-300" : "text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"}
        title={ad.status === 'active' ? "Deactivate" : "Activate"}
      >
        {ad.status === 'active' ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )}
      </button>

      <button
        onClick={() => {
          setSelectedAd(ad);
          setShowDeleteModal(true);
        }}
        className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
        title="Delete"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );

  const tabs = [
    { id: 'all', label: 'All Ads', badge: stats?.totalAds || 0 },
    { id: 'active', label: 'Active', badge: stats?.activeAds || 0 },
    { id: 'scheduled', label: 'Scheduled', badge: advertisements.filter(a => a.status === 'scheduled').length },
    { id: 'expired', label: 'Expired', badge: advertisements.filter(a => a.status === 'expired').length }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Advertisement Management</h1>
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Search advertisements..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          />
          <Select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'banner', label: 'Banner' },
              { value: 'sidebar', label: 'Sidebar' },
              { value: 'popup', label: 'Popup' },
              { value: 'video', label: 'Video' },
              { value: 'inline', label: 'Inline' }
            ]}
          />
          <Select
            value={filterPlacement}
            onChange={(e) => setFilterPlacement(e.target.value)}
            options={[
              { value: 'all', label: 'All Placements' },
              { value: 'home', label: 'Home' },
              { value: 'courses', label: 'Courses' },
              { value: 'lessons', label: 'Lessons' },
              { value: 'global', label: 'Global' }
            ]}
          />
          <button
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Create Ad</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Impressions"
            value={stats.totalImpressions.toLocaleString()}
            change={{ value: 12, type: 'increase' }}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            }
            color="primary"
          />
          <StatCard
            title="Total Clicks"
            value={stats.totalClicks.toLocaleString()}
            change={{ value: 8, type: 'increase' }}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2z" />
              </svg>
            }
            color="success"
          />
          <StatCard
            title="Average CTR"
            value={`${stats.averageCTR.toFixed(2)}%`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
            color="info"
          />
          <StatCard
            title="Ad Revenue"
            value={`$${stats.totalRevenue.toLocaleString()}`}
            change={{ value: 25, type: 'increase' }}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            color="warning"
          />
        </div>
      )}

      {/* Placement Cards */}
      {placements.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {placements.map((placement) => (
            <Card key={placement.id}>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 dark:text-white">{placement.name}</h3>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {placement.currentAds}/{placement.maxAds} ads
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{placement.description}</p>
                {placement.dimensions && (
                  <p className="text-xs text-gray-500 dark:text-gray-500 mb-2">
                    Dimensions: {placement.dimensions}
                  </p>
                )}
                <div className="flex flex-wrap gap-1">
                  {placement.allowedTypes.map((type) => (
                    <span
                      key={type}
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                    >
                      {type}
                    </span>
                  ))}
                </div>
                <div className="mt-3 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      placement.currentAds >= placement.maxAds
                        ? 'bg-red-600'
                        : placement.currentAds / placement.maxAds > 0.75
                        ? 'bg-yellow-600'
                        : 'bg-green-600'
                    }`}
                    style={{ width: `${Math.min((placement.currentAds / placement.maxAds) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Advertisements Table with Tabs */}
      <Tabs tabs={tabs} defaultTab={activeTab} onChange={setActiveTab}>
        <TabPanel tabId="all">
          <Table
            data={advertisements}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(ad) => ad.id}
          />
        </TabPanel>
        <TabPanel tabId="active">
          <Table
            data={advertisements.filter(a => a.status === 'active')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(ad) => ad.id}
          />
        </TabPanel>
        <TabPanel tabId="scheduled">
          <Table
            data={advertisements.filter(a => a.status === 'scheduled')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(ad) => ad.id}
          />
        </TabPanel>
        <TabPanel tabId="expired">
          <Table
            data={advertisements.filter(a => a.status === 'expired')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(ad) => ad.id}
          />
        </TabPanel>
      </Tabs>

      {/* Create Advertisement Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetForm();
        }}
        title="Create New Advertisement"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="Title"
            value={adForm.title}
            onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            value={adForm.description}
            onChange={(e) => setAdForm({ ...adForm, description: e.target.value })}
            rows={3}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Type"
              value={adForm.type}
              onChange={(e) => setAdForm({ ...adForm, type: e.target.value as any })}
              options={[
                { value: 'banner', label: 'Banner' },
                { value: 'sidebar', label: 'Sidebar' },
                { value: 'popup', label: 'Popup' },
                { value: 'video', label: 'Video' },
                { value: 'inline', label: 'Inline' }
              ]}
            />

            <Select
              label="Placement"
              value={adForm.placement}
              onChange={(e) => setAdForm({ ...adForm, placement: e.target.value as any })}
              options={[
                { value: 'home', label: 'Home Page' },
                { value: 'courses', label: 'Courses Page' },
                { value: 'lessons', label: 'Lessons (Free Only)' },
                { value: 'global', label: 'Global' }
              ]}
            />
          </div>

          <Input
            label="Image URL"
            value={adForm.imageUrl}
            onChange={(e) => setAdForm({ ...adForm, imageUrl: e.target.value })}
            placeholder="https://example.com/image.jpg"
          />

          <Input
            label="Link URL"
            value={adForm.linkUrl}
            onChange={(e) => setAdForm({ ...adForm, linkUrl: e.target.value })}
            placeholder="https://example.com/landing"
            required
          />

          <Select
            label="Target Audience"
            value={adForm.targetAudience}
            onChange={(e) => setAdForm({ ...adForm, targetAudience: e.target.value as any })}
            options={[
              { value: 'all', label: 'All Users' },
              { value: 'students', label: 'Students Only' },
              { value: 'free_users', label: 'Free Users Only' },
              { value: 'premium_users', label: 'Premium Users Only' }
            ]}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={adForm.startDate}
              onChange={(e) => setAdForm({ ...adForm, startDate: e.target.value })}
              required
            />

            <Input
              label="End Date"
              type="date"
              value={adForm.endDate}
              onChange={(e) => setAdForm({ ...adForm, endDate: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Budget ($)"
              type="number"
              value={adForm.budget}
              onChange={(e) => setAdForm({ ...adForm, budget: parseFloat(e.target.value) })}
              min="0"
              step="100"
            />

            <Input
              label="Priority (1-10)"
              type="number"
              value={adForm.priority}
              onChange={(e) => setAdForm({ ...adForm, priority: parseInt(e.target.value) })}
              min="1"
              max="10"
              required
            />
          </div>

          <Select
            label="Status"
            value={adForm.status}
            onChange={(e) => setAdForm({ ...adForm, status: e.target.value as any })}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'scheduled', label: 'Scheduled' }
            ]}
          />

          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={handleCreateAd}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Create Advertisement
            </button>
            <button
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      {/* Edit Advertisement Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedAd(null);
        }}
        title="Edit Advertisement"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="Title"
            value={adForm.title}
            onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            value={adForm.description}
            onChange={(e) => setAdForm({ ...adForm, description: e.target.value })}
            rows={3}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Type"
              value={adForm.type}
              onChange={(e) => setAdForm({ ...adForm, type: e.target.value as any })}
              options={[
                { value: 'banner', label: 'Banner' },
                { value: 'sidebar', label: 'Sidebar' },
                { value: 'popup', label: 'Popup' },
                { value: 'video', label: 'Video' },
                { value: 'inline', label: 'Inline' }
              ]}
            />

            <Select
              label="Placement"
              value={adForm.placement}
              onChange={(e) => setAdForm({ ...adForm, placement: e.target.value as any })}
              options={[
                { value: 'home', label: 'Home Page' },
                { value: 'courses', label: 'Courses Page' },
                { value: 'lessons', label: 'Lessons (Free Only)' },
                { value: 'global', label: 'Global' }
              ]}
            />
          </div>

          <Input
            label="Image URL"
            value={adForm.imageUrl}
            onChange={(e) => setAdForm({ ...adForm, imageUrl: e.target.value })}
            placeholder="https://example.com/image.jpg"
          />

          <Input
            label="Link URL"
            value={adForm.linkUrl}
            onChange={(e) => setAdForm({ ...adForm, linkUrl: e.target.value })}
            placeholder="https://example.com/landing"
            required
          />

          <Select
            label="Target Audience"
            value={adForm.targetAudience}
            onChange={(e) => setAdForm({ ...adForm, targetAudience: e.target.value as any })}
            options={[
              { value: 'all', label: 'All Users' },
              { value: 'students', label: 'Students Only' },
              { value: 'free_users', label: 'Free Users Only' },
              { value: 'premium_users', label: 'Premium Users Only' }
            ]}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={adForm.startDate}
              onChange={(e) => setAdForm({ ...adForm, startDate: e.target.value })}
              required
            />

            <Input
              label="End Date"
              type="date"
              value={adForm.endDate}
              onChange={(e) => setAdForm({ ...adForm, endDate: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Budget ($)"
              type="number"
              value={adForm.budget}
              onChange={(e) => setAdForm({ ...adForm, budget: parseFloat(e.target.value) })}
              min="0"
              step="100"
            />

            <Input
              label="Priority (1-10)"
              type="number"
              value={adForm.priority}
              onChange={(e) => setAdForm({ ...adForm, priority: parseInt(e.target.value) })}
              min="1"
              max="10"
              required
            />
          </div>

          <Select
            label="Status"
            value={adForm.status}
            onChange={(e) => setAdForm({ ...adForm, status: e.target.value as any })}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'scheduled', label: 'Scheduled' }
            ]}
          />

          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={handleUpdateAd}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Save Changes
            </button>
            <button
              onClick={() => {
                setShowEditModal(false);
                setSelectedAd(null);
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      {/* Advertisement Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedAd(null);
        }}
        title="Advertisement Details"
        size="lg"
      >
        {selectedAd && (
          <div className="space-y-6">
            <div className="flex items-start space-x-4">
              {selectedAd.imageUrl ? (
                <img
                  src={selectedAd.imageUrl}
                  alt={selectedAd.title}
                  className="w-32 h-20 object-cover rounded-lg"
                />
              ) : (
                <div className="w-32 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {selectedAd.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {selectedAd.description}
                </p>
                <div className="mt-2 flex items-center space-x-2">
                  <StatusBadge status={selectedAd.status as any} />
                  {selectedAd.priority > 5 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                      High Priority
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InfoCard
                title="Advertisement Information"
                items={[
                  { label: 'Ad ID', value: selectedAd.id },
                  { label: 'Type', value: selectedAd.type },
                  { label: 'Placement', value: selectedAd.placement },
                  { label: 'Target Audience', value: selectedAd.targetAudience },
                  { label: 'Priority', value: selectedAd.priority },
                  { label: 'Link URL', value: selectedAd.linkUrl }
                ]}
              />

              <InfoCard
                title="Performance Metrics"
                items={[
                  { label: 'Impressions', value: selectedAd.impressions.toLocaleString() },
                  { label: 'Clicks', value: selectedAd.clicks.toLocaleString() },
                  { label: 'CTR', value: `${selectedAd.ctr.toFixed(2)}%` },
                  { label: 'Budget', value: selectedAd.budget ? `$${selectedAd.budget.toLocaleString()}` : 'No budget' },
                  { label: 'Spent', value: selectedAd.spent ? `$${selectedAd.spent.toLocaleString()}` : '$0' },
                  { label: 'Remaining', value: selectedAd.budget ? `$${(selectedAd.budget - (selectedAd.spent || 0)).toLocaleString()}` : 'N/A' }
                ]}
              />

              <InfoCard
                title="Schedule"
                items={[
                  { label: 'Start Date', value: new Date(selectedAd.startDate).toLocaleDateString() },
                  { label: 'End Date', value: new Date(selectedAd.endDate).toLocaleDateString() },
                  { label: 'Duration', value: `${Math.ceil((new Date(selectedAd.endDate).getTime() - new Date(selectedAd.startDate).getTime()) / (1000 * 60 * 60 * 24))} days` },
                  { label: 'Days Remaining', value: `${Math.max(0, Math.ceil((new Date(selectedAd.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} days` }
                ]}
              />

              <InfoCard
                title="Meta Information"
                items={[
                  { label: 'Created By', value: selectedAd.createdBy },
                  { label: 'Created Date', value: new Date(selectedAd.createdAt).toLocaleDateString() },
                  { label: 'Last Updated', value: new Date(selectedAd.updatedAt).toLocaleDateString() },
                  { label: 'Status', value: selectedAd.status }
                ]}
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-dark-700">
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setShowPreviewModal(true);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Preview Ad
              </button>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setAdForm({
                    title: selectedAd.title,
                    description: selectedAd.description,
                    type: selectedAd.type,
                    placement: selectedAd.placement,
                    imageUrl: selectedAd.imageUrl || '',
                    linkUrl: selectedAd.linkUrl,
                    targetAudience: selectedAd.targetAudience,
                    status: selectedAd.status as any,
                    startDate: selectedAd.startDate,
                    endDate: selectedAd.endDate,
                    budget: selectedAd.budget || 0,
                    priority: selectedAd.priority
                  });
                  setShowEditModal(true);
                }}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Edit Advertisement
              </button>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedAd(null);
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={showPreviewModal}
        onClose={() => {
          setShowPreviewModal(false);
          setSelectedAd(null);
        }}
        title="Advertisement Preview"
        size="xl"
      >
        {selectedAd && (
          <div className="space-y-4">
            <div className="bg-gray-100 dark:bg-dark-700 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Preview how this advertisement will appear to users:
              </p>
              
              {selectedAd.type === 'banner' && (
                <div className="bg-white dark:bg-dark-800 rounded-lg overflow-hidden">
                  {selectedAd.imageUrl ? (
                    <a href={selectedAd.linkUrl} target="_blank" rel="noopener noreferrer">
                      <img
                        src={selectedAd.imageUrl}
                        alt={selectedAd.title}
                        className="w-full h-32 object-cover hover:opacity-90 transition-opacity cursor-pointer"
                      />
                    </a>
                  ) : (
                    <div className="w-full h-32 bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                      <p className="text-gray-500">No image provided</p>
                    </div>
                  )}
                </div>
              )}

              {selectedAd.type === 'sidebar' && (
                <div className="bg-white dark:bg-dark-800 rounded-lg p-4 max-w-xs">
                  {selectedAd.imageUrl && (
                    <img
                      src={selectedAd.imageUrl}
                      alt={selectedAd.title}
                      className="w-full h-40 object-cover rounded-lg mb-3"
                    />
                  )}
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    {selectedAd.title}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {selectedAd.description}
                  </p>
                  <a
                    href={selectedAd.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
                  >
                    Learn More
                  </a>
                </div>
              )}

              {selectedAd.type === 'inline' && (
                <div className="bg-white dark:bg-dark-800 rounded-lg p-4 flex items-center space-x-4">
                  {selectedAd.imageUrl && (
                    <img
                      src={selectedAd.imageUrl}
                      alt={selectedAd.title}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  )}
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">
                      {selectedAd.title}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {selectedAd.description}
                    </p>
                    <a
                      href={selectedAd.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium"
                    >
                      Learn More →
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                onClick={() => {
                  setShowPreviewModal(false);
                  setSelectedAd(null);
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedAd(null);
        }}
        onConfirm={handleDeleteAd}
        title="Delete Advertisement"
        message={`Are you sure you want to delete "${selectedAd?.title}"? This action cannot be undone.`}
        confirmText="Delete Advertisement"
        type="danger"
      />
    </div>
  );
};

export default Advertisements;