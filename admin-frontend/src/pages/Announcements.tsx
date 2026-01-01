
import React, { useState, useEffect } from 'react';
import { Card, InfoCard, StatCard } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { StatusBadge, UserRoleBadge } from '../components/ui/Badge';
import { Modal, ConfirmModal } from '../components/ui/Modal';
import { Tabs, TabPanel } from '../components/ui/Tabs';
import { Input, Select, Switch, Textarea } from '../components/ui/Form';
import { useNotification } from '../contexts/NotificationContext';
import api from '../services/api';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'danger' | 'maintenance';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  targetAudience: 'all' | 'students' | 'tutors' | 'specific';
  targetGroups?: string[];
  status: 'draft' | 'published' | 'scheduled' | 'expired';
  isActive: boolean;
  isPinned: boolean;
  displayLocation: 'dashboard' | 'banner' | 'modal' | 'email';
  startDate: string;
  endDate?: string;
  viewCount: number;
  dismissCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  scheduledAt?: string;
}

interface AnnouncementStats {
  totalAnnouncements: number;
  activeAnnouncements: number;
  draftAnnouncements: number;
  scheduledAnnouncements: number;
  totalViews: number;
  totalDismissals: number;
  averageEngagement: number;
  announcementsThisMonth: number;
}

interface AnnouncementTemplate {
  id: string;
  name: string;
  title: string;
  content: string;
  type: string;
  category: string;
}

export const Announcements: React.FC = () => {
  const { showNotification } = useNotification();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AnnouncementStats | null>(null);
  const [templates, setTemplates] = useState<AnnouncementTemplate[]>([]);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft' | 'scheduled'>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    totalItems: 0
  });

  // Form states
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    content: '',
    type: 'info' as 'info' | 'warning' | 'success' | 'danger' | 'maintenance',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    targetAudience: 'all' as 'all' | 'students' | 'tutors' | 'specific',
    targetGroups: [] as string[],
    displayLocation: 'dashboard' as 'dashboard' | 'banner' | 'modal' | 'email',
    startDate: '',
    endDate: '',
    isPinned: false,
    isActive: true
  });

  const [scheduleForm, setScheduleForm] = useState({
    scheduledAt: '',
    timezone: 'UTC'
  });

  useEffect(() => {
    fetchAnnouncements();
    fetchStats();
    fetchTemplates();
  }, [activeTab, pagination.currentPage, pagination.pageSize, filterType, filterPriority, filterStatus]);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/announcements', {
        params: {
          page: pagination.currentPage,
          limit: pagination.pageSize,
          search: searchTerm,
          type: filterType !== 'all' ? filterType : undefined,
          priority: filterPriority !== 'all' ? filterPriority : undefined,
          status: filterStatus !== 'all' ? filterStatus : undefined,
          tab: activeTab
        }
      });

      setAnnouncements(response.data.announcements || []);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.totalPages || 1,
        totalItems: response.data.totalItems || 0
      }));
    } catch (error) {
      showNotification('error', 'Failed to fetch announcements', 'Please try again later');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/announcements/stats');
      // Transform snake_case to camelCase and add missing fields
      const backendStats = response.data;
      setStats({
        totalAnnouncements: backendStats.total_announcements || 0,
        activeAnnouncements: backendStats.active_announcements || 0,
        draftAnnouncements: backendStats.draft_announcements || 0,
        scheduledAnnouncements: 0, // Not provided by backend
        totalViews: 0, // Not provided by backend
        totalDismissals: 0, // Not provided by backend
        averageEngagement: 0, // Not provided by backend
        announcementsThisMonth: 0 // Not provided by backend
      });
    } catch (error) {
      console.error('Failed to fetch announcement stats:', error);
    }
  };

  const fetchTemplates = async () => {
    try {
      const response = await api.get('/admin/announcements/templates');
      setTemplates(response.data.templates || []);
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    }
  };

  const handleCreateAnnouncement = async () => {
    try {
      await api.post('/admin/announcements', announcementForm);
      showNotification('success', 'Announcement Created', 'New announcement has been created successfully');
      setShowCreateModal(false);
      resetForm();
      fetchAnnouncements();
      fetchStats();
    } catch (error) {
      showNotification('error', 'Failed to create announcement', 'Please try again');
    }
  };

  const handleUpdateAnnouncement = async () => {
    if (!selectedAnnouncement) return;

    try {
      await api.put(`/admin/announcements/${selectedAnnouncement.id}`, announcementForm);
      showNotification('success', 'Announcement Updated', 'Announcement has been updated successfully');
      setShowEditModal(false);
      fetchAnnouncements();
    } catch (error) {
      showNotification('error', 'Failed to update announcement', 'Please try again');
    }
  };

  const handleDeleteAnnouncement = async () => {
    if (!selectedAnnouncement) return;

    try {
      await api.delete(`/admin/announcements/${selectedAnnouncement.id}`);
      showNotification('success', 'Announcement Deleted', 'Announcement has been deleted successfully');
      setShowDeleteModal(false);
      setSelectedAnnouncement(null);
      fetchAnnouncements();
      fetchStats();
    } catch (error) {
      showNotification('error', 'Failed to delete announcement', 'Please try again');
    }
  };

  const handlePublishAnnouncement = async (announcement: Announcement) => {
    try {
      await api.post(`/admin/announcements/${announcement.id}/publish`);
      showNotification('success', 'Announcement Published', `${announcement.title} has been published`);
      fetchAnnouncements();
    } catch (error) {
      showNotification('error', 'Failed to publish announcement', 'Please try again');
    }
  };

  const handleUnpublishAnnouncement = async (announcement: Announcement) => {
    try {
      await api.post(`/admin/announcements/${announcement.id}/unpublish`);
      showNotification('success', 'Announcement Unpublished', `${announcement.title} has been unpublished`);
      fetchAnnouncements();
    } catch (error) {
      showNotification('error', 'Failed to unpublish announcement', 'Please try again');
    }
  };

  const handleScheduleAnnouncement = async () => {
    if (!selectedAnnouncement) return;

    try {
      await api.post(`/admin/announcements/${selectedAnnouncement.id}/schedule`, scheduleForm);
      showNotification('success', 'Announcement Scheduled', `Announcement will be published at ${scheduleForm.scheduledAt}`);
      setShowScheduleModal(false);
      setSelectedAnnouncement(null);
      fetchAnnouncements();
    } catch (error) {
      showNotification('error', 'Failed to schedule announcement', 'Please try again');
    }
  };

  const handleTogglePin = async (announcement: Announcement) => {
    try {
      await api.put(`/admin/announcements/${announcement.id}/pin`, {
        isPinned: !announcement.isPinned
      });
      showNotification(
        'success',
        announcement.isPinned ? 'Announcement Unpinned' : 'Announcement Pinned',
        `${announcement.title} has been ${announcement.isPinned ? 'unpinned' : 'pinned'}`
      );
      fetchAnnouncements();
    } catch (error) {
      showNotification('error', 'Failed to update pin status', 'Please try again');
    }
  };

  const handleDuplicateAnnouncement = async (announcement: Announcement) => {
    try {
      await api.post(`/admin/announcements/${announcement.id}/duplicate`);
      showNotification('success', 'Announcement Duplicated', `${announcement.title} has been duplicated`);
      fetchAnnouncements();
    } catch (error) {
      showNotification('error', 'Failed to duplicate announcement', 'Please try again');
    }
  };

  const handleSendEmail = async (announcement: Announcement) => {
    try {
      await api.post(`/admin/announcements/${announcement.id}/send-email`);
      showNotification('success', 'Email Sent', 'Announcement has been sent via email to target audience');
    } catch (error) {
      showNotification('error', 'Failed to send email', 'Please try again');
    }
  };

  const handleLoadTemplate = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setAnnouncementForm(prev => ({
        ...prev,
        title: template.title,
        content: template.content,
        type: template.type as any
      }));
      setSelectedTemplate('');
    }
  };

  const resetForm = () => {
    setAnnouncementForm({
      title: '',
      content: '',
      type: 'info',
      priority: 'medium',
      targetAudience: 'all',
      targetGroups: [],
      displayLocation: 'dashboard',
      startDate: '',
      endDate: '',
      isPinned: false,
      isActive: true
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'info':
        return '💡';
      case 'warning':
        return '⚠️';
      case 'success':
        return '✅';
      case 'danger':
        return '🚨';
      case 'maintenance':
        return '🔧';
      default:
        return '📢';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-600 dark:text-red-400';
      case 'high':
        return 'text-orange-600 dark:text-orange-400';
      case 'medium':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'low':
        return 'text-green-600 dark:text-green-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  const columns = [
    {
      key: 'announcement',
      header: 'Announcement',
      accessor: (announcement: Announcement) => (
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xl">{getTypeIcon(announcement.type)}</span>
            <div>
              <p className="font-medium text-gray-900 dark:text-white flex items-center">
                {announcement.title}
                {announcement.isPinned && (
                  <svg className="w-4 h-4 ml-2 text-primary-600 dark:text-primary-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                  </svg>
                )}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                {announcement.content}
              </p>
            </div>
          </div>
        </div>
      ),
      sortable: true
    },
    {
      key: 'details',
      header: 'Details',
      accessor: (announcement: Announcement) => (
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <StatusBadge status={announcement.status as any} />
            <span className={`text-xs font-medium ${getPriorityColor(announcement.priority)}`}>
              {announcement.priority.toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Target: {announcement.targetAudience}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Location: {announcement.displayLocation}
          </p>
        </div>
      )
    },
    {
      key: 'engagement',
      header: 'Engagement',
      accessor: (announcement: Announcement) => (
        <div className="text-sm space-y-1">
          <p className="text-gray-900 dark:text-white">
            {(announcement.viewCount || 0)?.toLocaleString()} views
          </p>
          <p className="text-gray-500 dark:text-gray-400">
            {(announcement.dismissCount || 0)?.toLocaleString()} dismissals
          </p>
          {(announcement.viewCount || 0) > 0 && (
            <p className="text-xs font-medium text-primary-600 dark:text-primary-400">
              {(((announcement.dismissCount || 0) / (announcement.viewCount || 1)) * 100).toFixed(1)}% dismiss rate
            </p>
          )}
        </div>
      ),
      sortable: true
    },
    {
      key: 'schedule',
      header: 'Schedule',
      accessor: (announcement: Announcement) => (
        <div className="text-sm">
          <p className="text-gray-900 dark:text-white">
            Start: {new Date(announcement.startDate).toLocaleDateString()}
          </p>
          {announcement.endDate && (
            <p className="text-gray-500 dark:text-gray-400">
              End: {new Date(announcement.endDate).toLocaleDateString()}
            </p>
          )}
          {announcement.scheduledAt && announcement.status === 'scheduled' && (
            <p className="text-xs text-blue-600 dark:text-blue-400">
              Scheduled: {new Date(announcement.scheduledAt)?.toLocaleString()}
            </p>
          )}
        </div>
      ),
      sortable: true
    },
    {
      key: 'meta',
      header: 'Created',
      accessor: (announcement: Announcement) => (
        <div className="text-sm">
          <p className="text-gray-900 dark:text-white">{announcement.createdBy}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {new Date(announcement.createdAt).toLocaleDateString()}
          </p>
        </div>
      ),
      sortable: true
    }
  ];

  const renderActions = (announcement: Announcement) => (
    <div className="flex items-center space-x-2">
      <button
        onClick={() => {
          setSelectedAnnouncement(announcement);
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
          setSelectedAnnouncement(announcement);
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
          setSelectedAnnouncement(announcement);
          setAnnouncementForm({
            title: announcement.title,
            content: announcement.content,
            type: announcement.type,
            priority: announcement.priority,
            targetAudience: announcement.targetAudience,
            targetGroups: announcement.targetGroups || [],
            displayLocation: announcement.displayLocation,
            startDate: announcement.startDate,
            endDate: announcement.endDate || '',
            isPinned: announcement.isPinned,
            isActive: announcement.isActive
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

      {announcement.status === 'draft' && (
        <button
          onClick={() => handlePublishAnnouncement(announcement)}
          className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
          title="Publish"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
      )}

      {announcement.status === 'published' && (
        <button
          onClick={() => handleUnpublishAnnouncement(announcement)}
          className="text-yellow-600 hover:text-yellow-700 dark:text-yellow-400 dark:hover:text-yellow-300"
          title="Unpublish"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
      )}

      {announcement.status === 'draft' && (
        <button
          onClick={() => {
            setSelectedAnnouncement(announcement);
            setShowScheduleModal(true);
          }}
          className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
          title="Schedule"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>
      )}

      <button
        onClick={() => handleTogglePin(announcement)}
        className={announcement.isPinned ? "text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300" : "text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"}
        title={announcement.isPinned ? "Unpin" : "Pin"}
      >
        <svg className="w-5 h-5" fill={announcement.isPinned ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>

      <button
        onClick={() => handleDuplicateAnnouncement(announcement)}
        className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        title="Duplicate"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </button>

      {(announcement.displayLocation === 'email' || announcement.targetAudience !== 'all') && (
        <button
          onClick={() => handleSendEmail(announcement)}
          className="text-cyan-600 hover:text-cyan-700 dark:text-cyan-400 dark:hover:text-cyan-300"
          title="Send Email"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </button>
      )}

      <button
        onClick={() => {
          setSelectedAnnouncement(announcement);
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
    { id: 'all', label: 'All Announcements', badge: stats?.totalAnnouncements || 0 },
    { id: 'published', label: 'Published', badge: stats?.activeAnnouncements || 0 },
    { id: 'draft', label: 'Drafts', badge: stats?.draftAnnouncements || 0 },
    { id: 'scheduled', label: 'Scheduled', badge: stats?.scheduledAnnouncements || 0 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Announcement Management</h1>
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Search announcements..."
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
              { value: 'info', label: 'Info' },
              { value: 'warning', label: 'Warning' },
              { value: 'success', label: 'Success' },
              { value: 'danger', label: 'Danger' },
              { value: 'maintenance', label: 'Maintenance' }
            ]}
          />
          <Select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' }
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
            <span>Create Announcement</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Announcements"
            value={stats.totalAnnouncements}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
              </svg>
            }
            color="primary"
          />
          <StatCard
            title="Active Announcements"
            value={stats.activeAnnouncements}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            color="success"
          />
          <StatCard
            title="Total Views"
            value={(stats.totalViews || 0)?.toLocaleString()}
            change={{ value: 15, type: 'increase' }}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            }
            color="info"
          />
          <StatCard
            title="Engagement Rate"
            value={`${(stats.averageEngagement || 0).toFixed(1)}%`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
            color="warning"
          />
        </div>
      )}

      {/* Announcements Table with Tabs */}
      <Tabs tabs={tabs} defaultTab={activeTab} onChange={setActiveTab}>
        <TabPanel tabId="all">
          <Table
            data={announcements}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(announcement) => announcement.id}
          />
        </TabPanel>
        <TabPanel tabId="published">
          <Table
            data={announcements.filter(a => a.status === 'published')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(announcement) => announcement.id}
          />
        </TabPanel>
        <TabPanel tabId="draft">
          <Table
            data={announcements.filter(a => a.status === 'draft')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(announcement) => announcement.id}
          />
        </TabPanel>
        <TabPanel tabId="scheduled">
          <Table
            data={announcements.filter(a => a.status === 'scheduled')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(announcement) => announcement.id}
          />
        </TabPanel>
      </Tabs>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedAnnouncement(null);
        }}
        onConfirm={handleDeleteAnnouncement}
        title="Delete Announcement"
        message={`Are you sure you want to delete "${selectedAnnouncement?.title}"? This action cannot be undone.`}
        confirmText="Delete Announcement"
        type="danger"
      />
    </div>
  );
};

export default Announcements;