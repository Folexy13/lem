
import React, { useState, useEffect } from 'react';
import { Card, InfoCard, StatCard } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { StatusBadge, UserRoleBadge } from '../components/ui/Badge';
import { Modal, ConfirmModal } from '../components/ui/Modal';
import { SlidePanel, DetailSection, DetailGrid, DetailItem } from '../components/ui/SlidePanel';
import { Tabs, TabPanel } from '../components/ui/Tabs';
import { Input, Select, Switch, Textarea } from '../components/ui/Form';
import { Dropdown } from '../components/ui/Dropdown';
import { useNotification } from '../contexts/NotificationContext';
import api from '../services/api';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'tutor' | 'student';
  isActive: boolean;
  emailVerified: boolean;
  phoneNumber?: string;
  country?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  studentProfile?: {
    preferredLanguage: string;
    totalCourses: number;
    completedCourses: number;
  };
  tutorProfile?: {
    isApproved: boolean;
    totalCourses: number;
    totalStudents: number;
    rating: number;
  };
}

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  newUsersThisMonth: number;
  usersByRole: {
    students: number;
    tutors: number;
    admins: number;
  };
}

export const Users: React.FC = () => {
  const { showNotification } = useNotification();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showDetailsPanel, setShowDetailsPanel] = useState(false);
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'student' | 'tutor' | 'admin'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    totalItems: 0
  });

  // Form states for editing
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    country: '',
    isActive: true,
    role: 'student' as 'admin' | 'tutor' | 'student'
  });

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [activeTab, pagination.currentPage, pagination.pageSize, filterRole, filterStatus]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/users', {
        params: {
          page: pagination.currentPage,
          limit: pagination.pageSize,
          search: searchTerm,
          role: filterRole !== 'all' ? filterRole : undefined,
          status: filterStatus !== 'all' ? filterStatus : undefined,
          tab: activeTab
        }
      });

      setUsers(response.data.users || []);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.totalPages || 1,
        totalItems: response.data.totalItems || 0
      }));
    } catch (error) {
      showNotification('error', 'Failed to fetch users', 'Please try again later');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/users/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch user stats:', error);
    }
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    try {
      await api.put(`/admin/users/${selectedUser.id}`, editForm);
      showNotification('success', 'User Updated', 'User information has been updated successfully');
      setShowEditPanel(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error) {
      showNotification('error', 'Failed to update user', 'Please try again');
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    try {
      await api.delete(`/admin/users/${selectedUser.id}`);
      showNotification('success', 'User Deleted', 'User has been deleted successfully');
      setShowDeleteModal(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error) {
      showNotification('error', 'Failed to delete user', 'Please try again');
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    try {
      await api.put(`/admin/users/${user.id}/status`, {
        isActive: !user.isActive
      });
      showNotification(
        'success',
        user.isActive ? 'User Deactivated' : 'User Activated',
        `${user.firstName} ${user.lastName} has been ${user.isActive ? 'deactivated' : 'activated'}`
      );
      fetchUsers();
    } catch (error) {
      showNotification('error', 'Failed to update user status', 'Please try again');
    }
  };

  const handleSendPasswordReset = async () => {
    if (!selectedUser) return;

    try {
      await api.post(`/admin/users/${selectedUser.id}/reset-password`);
      showNotification('success', 'Password Reset Email Sent', `Password reset link has been sent to ${selectedUser.email}`);
      setShowPasswordResetModal(false);
    } catch (error) {
      showNotification('error', 'Failed to send password reset', 'Please try again');
    }
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, currentPage: page }));
  };

  const handlePageSizeChange = (size: number) => {
    setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }));
  };

  const columns = [
    {
      key: 'user',
      header: 'User',
      accessor: (user: User) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 w-10 h-10 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center">
            <span className="text-primary-600 dark:text-primary-400 font-semibold">
              {user.firstName[0]}{user.lastName[0]}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
          </div>
        </div>
      ),
      sortable: true
    },
    {
      key: 'role',
      header: 'Role',
      accessor: (user: User) => <UserRoleBadge role={user.role} />,
      sortable: true
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (user: User) => (
        <div className="space-y-1">
          <StatusBadge status={user.isActive ? 'active' : 'inactive'} />
          {user.emailVerified && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
              Verified
            </span>
          )}
        </div>
      )
    },
    {
      key: 'activity',
      header: 'Activity',
      accessor: (user: User) => (
        <div className="text-sm">
          <p className="text-gray-900 dark:text-white">
            Joined: {new Date(user.createdAt).toLocaleDateString()}
          </p>
          {user.lastLoginAt && (
            <p className="text-gray-500 dark:text-gray-400">
              Last login: {new Date(user.lastLoginAt).toLocaleDateString()}
            </p>
          )}
        </div>
      ),
      sortable: true
    },
    {
      key: 'details',
      header: 'Details',
      accessor: (user: User) => {
        if (user.role === 'student' && user.studentProfile) {
          return (
            <div className="text-sm">
              <p>Courses: {user.studentProfile.totalCourses}</p>
              <p>Completed: {user.studentProfile.completedCourses}</p>
            </div>
          );
        }
        if (user.role === 'tutor' && user.tutorProfile) {
          return (
            <div className="text-sm">
              <p>Courses: {user.tutorProfile.totalCourses}</p>
              <p>Students: {user.tutorProfile.totalStudents}</p>
              <p className="flex items-center">
                Rating: {user.tutorProfile.rating.toFixed(1)}
                <svg className="w-3 h-3 ml-1 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </p>
            </div>
          );
        }
        return <span className="text-gray-400">-</span>;
      }
    }
  ];

  const renderActions = (user: User) => (
    <Dropdown
      items={[
        {
          label: 'View Details',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          ),
          onClick: () => {
            setSelectedUser(user);
            setShowDetailsPanel(true);
          }
        },
        {
          label: 'Edit User',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          ),
          onClick: () => {
            setSelectedUser(user);
            setEditForm({
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              phoneNumber: user.phoneNumber || '',
              country: user.country || '',
              isActive: user.isActive,
              role: user.role
            });
            setShowEditPanel(true);
          }
        },
        {
          label: user.isActive ? 'Deactivate' : 'Activate',
          icon: user.isActive ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          onClick: () => handleToggleUserStatus(user),
          variant: user.isActive ? 'warning' : 'success'
        },
        {
          label: 'Reset Password',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          ),
          onClick: () => {
            setSelectedUser(user);
            setShowPasswordResetModal(true);
          }
        },
        {
          label: 'Delete User',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          ),
          onClick: () => {
            setSelectedUser(user);
            setShowDeleteModal(true);
          },
          variant: 'danger'
        }
      ]}
    />
  );

  const tabs = [
    { id: 'all', label: 'All Users', badge: stats?.totalUsers || 0 },
    { id: 'students', label: 'Students', badge: stats?.usersByRole.students || 0 },
    { id: 'tutors', label: 'Tutors', badge: stats?.usersByRole.tutors || 0 },
    { id: 'admins', label: 'Admins', badge: stats?.usersByRole.admins || 0 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">User Management</h1>
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Search users..."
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
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value as any)}
            options={[
              { value: 'all', label: 'All Roles' },
              { value: 'student', label: 'Students' },
              { value: 'tutor', label: 'Tutors' },
              { value: 'admin', label: 'Admins' }
            ]}
          />
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' }
            ]}
          />
          <button
            onClick={fetchUsers}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Search
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            }
            color="primary"
          />
          <StatCard
            title="Active Users"
            value={stats.activeUsers}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            color="success"
          />
          <StatCard
            title="New This Month"
            value={stats.newUsersThisMonth}
            change={{ value: 12, type: 'increase' }}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            }
            color="info"
          />
          <StatCard
            title="Inactive Users"
            value={stats.totalUsers - stats.activeUsers}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            }
            color="warning"
          />
        </div>
      )}

      {/* Users Table with Tabs */}
      <Tabs tabs={tabs} defaultTab={activeTab} onChange={setActiveTab}>
        <TabPanel tabId="all">
          <Table
            data={users}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(user) => user.id}
          />
        </TabPanel>
        <TabPanel tabId="students">
          <Table
            data={users.filter(u => u.role === 'student')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(user) => user.id}
          />
        </TabPanel>
        <TabPanel tabId="tutors">
          <Table
            data={users.filter(u => u.role === 'tutor')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(user) => user.id}
          />
        </TabPanel>
        <TabPanel tabId="admins">
          <Table
            data={users.filter(u => u.role === 'admin')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(user) => user.id}
          />
        </TabPanel>
      </Tabs>

      {/* User Details Slide Panel */}
      <SlidePanel
        isOpen={showDetailsPanel}
        onClose={() => {
          setShowDetailsPanel(false);
          setSelectedUser(null);
        }}
        title="User Details"
        size="lg"
        footer={
          selectedUser && (
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDetailsPanel(false);
                  setEditForm({
                    firstName: selectedUser.firstName,
                    lastName: selectedUser.lastName,
                    email: selectedUser.email,
                    phoneNumber: selectedUser.phoneNumber || '',
                    country: selectedUser.country || '',
                    isActive: selectedUser.isActive,
                    role: selectedUser.role
                  });
                  setShowEditPanel(true);
                }}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Edit User</span>
              </button>
              <button
                onClick={() => {
                  setShowDetailsPanel(false);
                  setShowPasswordResetModal(true);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <span>Reset Password</span>
              </button>
            </div>
          )
        }
      >
        {selectedUser && (
          <div className="space-y-6">
            {/* User Header */}
            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200 dark:border-dark-700">
              <div className="flex-shrink-0 w-24 h-24 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-3xl font-bold text-white">
                  {selectedUser.firstName[0]}{selectedUser.lastName[0]}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedUser.firstName} {selectedUser.lastName}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mt-1">{selectedUser.email}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <UserRoleBadge role={selectedUser.role} />
                  <StatusBadge status={selectedUser.isActive ? 'active' : 'inactive'} />
                  {selectedUser.emailVerified && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Verified
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Personal Information */}
            <DetailSection
              title="Personal Information"
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              }
            >
              <DetailGrid>
                <DetailItem label="User ID" value={<span className="font-mono text-xs">{selectedUser.id}</span>} />
                <DetailItem label="Email Address" value={selectedUser.email} />
                <DetailItem label="Phone Number" value={selectedUser.phoneNumber || <span className="text-gray-400">Not provided</span>} />
                <DetailItem label="Country" value={selectedUser.country || <span className="text-gray-400">Not specified</span>} />
              </DetailGrid>
            </DetailSection>

            {/* Account Information */}
            <DetailSection
              title="Account Information"
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              }
            >
              <DetailGrid>
                <DetailItem
                  label="Account Status"
                  value={
                    <span className={`font-medium ${selectedUser.isActive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {selectedUser.isActive ? 'Active' : 'Inactive'}
                    </span>
                  }
                />
                <DetailItem
                  label="Email Verified"
                  value={
                    <span className={`font-medium ${selectedUser.emailVerified ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
                      {selectedUser.emailVerified ? 'Yes' : 'No'}
                    </span>
                  }
                />
                <DetailItem label="Member Since" value={new Date(selectedUser.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} />
                <DetailItem label="Last Updated" value={new Date(selectedUser.updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} />
                <DetailItem
                  label="Last Login"
                  value={selectedUser.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : <span className="text-gray-400">Never logged in</span>}
                  fullWidth
                />
              </DetailGrid>
            </DetailSection>

            {/* Student-specific Information */}
            {selectedUser.role === 'student' && selectedUser.studentProfile && (
              <DetailSection
                title="Student Information"
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                }
              >
                <DetailGrid>
                  <DetailItem label="Preferred Language" value={selectedUser.studentProfile.preferredLanguage} />
                  <DetailItem label="Total Courses" value={selectedUser.studentProfile.totalCourses} />
                  <DetailItem label="Completed Courses" value={selectedUser.studentProfile.completedCourses} />
                  <DetailItem
                    label="Completion Rate"
                    value={
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-green-600 h-2 rounded-full"
                            style={{ width: `${(selectedUser.studentProfile.completedCourses / selectedUser.studentProfile.totalCourses) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium">
                          {((selectedUser.studentProfile.completedCourses / selectedUser.studentProfile.totalCourses) * 100).toFixed(1)}%
                        </span>
                      </div>
                    }
                  />
                </DetailGrid>
              </DetailSection>
            )}

            {/* Tutor-specific Information */}
            {selectedUser.role === 'tutor' && selectedUser.tutorProfile && (
              <DetailSection
                title="Tutor Information"
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                }
              >
                <DetailGrid>
                  <DetailItem
                    label="Approval Status"
                    value={
                      <span className={`font-medium ${selectedUser.tutorProfile.isApproved ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
                        {selectedUser.tutorProfile.isApproved ? 'Approved' : 'Pending Approval'}
                      </span>
                    }
                  />
                  <DetailItem label="Total Courses" value={selectedUser.tutorProfile.totalCourses} />
                  <DetailItem label="Total Students" value={selectedUser.tutorProfile.totalStudents} />
                  <DetailItem
                    label="Average Rating"
                    value={
                      <div className="flex items-center space-x-1">
                        <span className="font-medium">{selectedUser.tutorProfile.rating.toFixed(1)}</span>
                        <span className="text-gray-400">/</span>
                        <span className="text-gray-600 dark:text-gray-400">5.0</span>
                        <svg className="w-4 h-4 text-yellow-400 ml-1" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      </div>
                    }
                  />
                </DetailGrid>
              </DetailSection>
            )}
          </div>
        )}
      </SlidePanel>

      {/* Edit User Slide Panel */}
      <SlidePanel
        isOpen={showEditPanel}
        onClose={() => {
          setShowEditPanel(false);
          setSelectedUser(null);
        }}
        title="Edit User"
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => {
                setShowEditPanel(false);
                setSelectedUser(null);
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdateUser}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Save Changes
            </button>
          </div>
        }
      >
        {selectedUser && (
          <div className="space-y-6">
            {/* User Header */}
            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200 dark:border-dark-700">
              <div className="flex-shrink-0 w-20 h-20 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-2xl font-bold text-white">
                  {selectedUser.firstName[0]}{selectedUser.lastName[0]}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedUser.firstName} {selectedUser.lastName}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mt-1">{selectedUser.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <UserRoleBadge role={selectedUser.role} />
                  <StatusBadge status={selectedUser.isActive ? 'active' : 'inactive'} />
                </div>
              </div>
            </div>

            {/* Edit Form */}
            <DetailSection
              title="Personal Information"
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              }
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="First Name"
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    required
                  />
                  <Input
                    label="Last Name"
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    required
                  />
                </div>

                <Input
                  label="Email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  required
                />

                <Input
                  label="Phone Number"
                  value={editForm.phoneNumber}
                  onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                  placeholder="Enter phone number"
                />

                <Input
                  label="Country"
                  value={editForm.country}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                  placeholder="Enter country"
                />
              </div>
            </DetailSection>

            <DetailSection
              title="Account Settings"
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              }
            >
              <div className="space-y-4">
                <Select
                  label="Role"
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as any })}
                  options={[
                    { value: 'student', label: 'Student' },
                    { value: 'tutor', label: 'Tutor' },
                    { value: 'admin', label: 'Admin' }
                  ]}
                />

                <div className="pt-2">
                  <Switch
                    label="Account Active"
                    checked={editForm.isActive}
                    onChange={(checked) => setEditForm({ ...editForm, isActive: checked })}
                  />
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {editForm.isActive ? 'User can access their account' : 'User cannot access their account'}
                  </p>
                </div>
              </div>
            </DetailSection>

            {/* Account Information (Read-only) */}
            <DetailSection
              title="Account Information"
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            >
              <DetailGrid>
                <DetailItem label="User ID" value={<span className="font-mono text-xs">{selectedUser.id}</span>} />
                <DetailItem
                  label="Email Verified"
                  value={
                    <span className={`font-medium ${selectedUser.emailVerified ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
                      {selectedUser.emailVerified ? 'Yes' : 'No'}
                    </span>
                  }
                />
                <DetailItem label="Member Since" value={new Date(selectedUser.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} />
                <DetailItem label="Last Updated" value={new Date(selectedUser.updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} />
              </DetailGrid>
            </DetailSection>
          </div>
        )}
      </SlidePanel>

      {/* Password Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={showPasswordResetModal}
        onClose={() => {
          setShowPasswordResetModal(false);
          setSelectedUser(null);
        }}
        onConfirm={handleSendPasswordReset}
        title="Reset User Password"
        message={`Are you sure you want to send a password reset email to ${selectedUser?.email}? The user will receive an email with instructions to reset their password.`}
        confirmText="Send Reset Email"
        type="info"
      />

      {/* Delete User Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedUser(null);
        }}
        onConfirm={handleDeleteUser}
        title="Delete User"
        message={`Are you sure you want to delete ${selectedUser?.firstName} ${selectedUser?.lastName}? This action cannot be undone and will permanently remove all user data.`}
        confirmText="Delete User"
        type="danger"
      />
    </div>
  );
};

export default Users;