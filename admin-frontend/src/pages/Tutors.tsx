import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, InfoCard } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Badge, StatusBadge, UserRoleBadge } from '../components/ui/Badge';
import { Modal, ConfirmModal } from '../components/ui/Modal';
import { Tabs, TabPanel } from '../components/ui/Tabs';
import { Input, Textarea, Select, Switch } from '../components/ui/Form';
import { Dropdown } from '../components/ui/Dropdown';
import { useNotification } from '../contexts/NotificationContext';
import api from '../services/api';

interface Tutor {
  id: string;
  userId: string;
  user: {
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
    createdAt: string;
  };
  bio: string;
  expertise: string;
  yearsOfExperience: number;
  isApproved: boolean;
  approvedAt?: string;
  approvedBy?: string;
  rating: number;
  totalStudents: number;
  totalEarnings: number;
  totalCourses?: number;
  documents?: Array<{
    type: string;
    url: string;
    verified: boolean;
  }>;
}

export const Tutors: React.FC = () => {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    totalItems: 0
  });

  useEffect(() => {
    fetchTutors();
  }, [activeTab, pagination.currentPage, pagination.pageSize]);

  const fetchTutors = async () => {
    try {
      setLoading(true);
      const endpoint = activeTab === 'pending'
        ? '/admin/tutors/pending'
        : '/admin/tutors';
      
      const response = await api.get(endpoint, {
        params: {
          page: pagination.currentPage,
          limit: pagination.pageSize,
          search: searchTerm,
          status: filterStatus !== 'all' ? filterStatus : undefined
        }
      });

      console.log('Raw API Response:', response.data);

      // Transform snake_case to camelCase
      const rawTutors = Array.isArray(response.data) ? response.data : (response.data.tutors || []);
      console.log('Raw tutors:', rawTutors);
      
      const transformedTutors = rawTutors.map((tutor: any) => {
        console.log('Processing tutor:', tutor);
        
        // Handle User object which might be nested or have different casing
        const userData = tutor.User || tutor.user || {};
        
        return {
          id: tutor.id || tutor.ID,
          userId: tutor.user_id || tutor.UserID || tutor.userId,
          user: {
            email: userData.email || userData.Email || '',
            firstName: userData.first_name || userData.FirstName || userData.firstName || 'Unknown',
            lastName: userData.last_name || userData.LastName || userData.lastName || 'User',
            isActive: userData.is_active ?? userData.IsActive ?? userData.isActive ?? true,
            createdAt: userData.created_at || userData.CreatedAt || userData.createdAt || tutor.created_at || tutor.CreatedAt
          },
          bio: tutor.bio || tutor.Bio || '',
          expertise: tutor.expertise || tutor.Expertise || '',
          yearsOfExperience: tutor.years_of_experience || tutor.YearsOfExperience || tutor.yearsOfExperience || 0,
          isApproved: tutor.is_approved ?? tutor.IsApproved ?? tutor.isApproved ?? false,
          approvedAt: tutor.approved_at || tutor.ApprovedAt || tutor.approvedAt,
          approvedBy: tutor.approved_by || tutor.ApprovedBy || tutor.approvedBy,
          rating: tutor.rating || tutor.Rating || 0,
          totalStudents: tutor.total_students || tutor.TotalStudents || tutor.totalStudents || 0,
          totalEarnings: tutor.total_earnings || tutor.TotalEarnings || tutor.totalEarnings || 0,
          totalCourses: tutor.total_courses || tutor.TotalCourses || tutor.totalCourses || 0
        };
      });

      console.log('Transformed tutors:', transformedTutors);
      setTutors(transformedTutors);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.totalPages || response.data.total_pages || 1,
        totalItems: response.data.totalItems || response.data.total_items || transformedTutors.length
      }));
    } catch (error: any) {
      console.error('Fetch tutors error:', error);
      showNotification('error', 'Failed to fetch tutors', error.response?.data?.error || 'Please try again later');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveTutor = async () => {
    if (!selectedTutor) return;

    try {
      await api.post(`/admin/tutors/${selectedTutor.id}/approve`);
      showNotification('success', 'Tutor Approved', `${selectedTutor.user.firstName} ${selectedTutor.user.lastName} has been approved successfully`);
      setShowApprovalModal(false);
      setSelectedTutor(null);
      fetchTutors();
    } catch (error) {
      showNotification('error', 'Failed to approve tutor', 'Please try again');
    }
  };

  const handleRejectTutor = async () => {
    if (!selectedTutor || !rejectionReason.trim()) {
      showNotification('warning', 'Rejection reason required', 'Please provide a reason for rejection');
      return;
    }

    try {
      await api.post(`/admin/tutors/${selectedTutor.id}/reject`, {
        reason: rejectionReason
      });
      showNotification('success', 'Tutor Rejected', `${selectedTutor.user.firstName} ${selectedTutor.user.lastName} has been rejected`);
      setShowRejectionModal(false);
      setRejectionReason('');
      setSelectedTutor(null);
      fetchTutors();
    } catch (error) {
      showNotification('error', 'Failed to reject tutor', 'Please try again');
    }
  };

  const handleSuspendTutor = async (tutor: Tutor) => {
    try {
      await api.put(`/admin/users/${tutor.userId}/status`, {
        isActive: false
      });
      showNotification('success', 'Tutor Suspended', `${tutor.user.firstName} ${tutor.user.lastName} has been suspended`);
      fetchTutors();
    } catch (error) {
      showNotification('error', 'Failed to suspend tutor', 'Please try again');
    }
  };

  const handleReactivateTutor = async (tutor: Tutor) => {
    try {
      await api.put(`/admin/users/${tutor.userId}/status`, {
        isActive: true
      });
      showNotification('success', 'Tutor Reactivated', `${tutor.user.firstName} ${tutor.user.lastName} has been reactivated`);
      fetchTutors();
    } catch (error) {
      showNotification('error', 'Failed to reactivate tutor', 'Please try again');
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
      key: 'name',
      header: 'Name',
      accessor: (tutor: Tutor) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 w-10 h-10 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center">
            <span className="text-primary-600 dark:text-primary-400 font-semibold">
              {tutor.user.firstName[0]}{tutor.user.lastName[0]}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              {tutor.user.firstName} {tutor.user.lastName}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{tutor.user.email}</p>
          </div>
        </div>
      ),
      sortable: true
    },
    {
      key: 'expertise',
      header: 'Expertise',
      accessor: (tutor: Tutor) => (
        <div>
          <p className="text-sm">{tutor.expertise || 'Not specified'}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {tutor.yearsOfExperience} years experience
          </p>
        </div>
      )
    },
    {
      key: 'stats',
      header: 'Statistics',
      accessor: (tutor: Tutor) => (
        <div className="space-y-1">
          <div className="flex items-center space-x-4 text-sm">
            <span className="text-gray-500 dark:text-gray-400">Students:</span>
            <span className="font-medium">{tutor.totalStudents}</span>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <span className="text-gray-500 dark:text-gray-400">Courses:</span>
            <span className="font-medium">{tutor.totalCourses || 0}</span>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <span className="text-gray-500 dark:text-gray-400">Rating:</span>
            <div className="flex items-center">
              <span className="font-medium mr-1">{tutor.rating.toFixed(1)}</span>
              <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (tutor: Tutor) => (
        <div className="space-y-1">
          {tutor.isApproved ? (
            <StatusBadge status="approved" />
          ) : (
            <StatusBadge status="pending" />
          )}
          {!tutor.user.isActive && <StatusBadge status="suspended" />}
        </div>
      )
    },
    {
      key: 'joinedAt',
      header: 'Joined',
      accessor: (tutor: Tutor) => (
        <span className="text-sm">
          {new Date(tutor.user.createdAt).toLocaleDateString()}
        </span>
      ),
      sortable: true
    }
  ];

  const renderActions = (tutor: Tutor) => {
    const dropdownItems: Array<{
      label: string;
      icon?: React.ReactNode;
      onClick: () => void;
      variant?: 'default' | 'danger' | 'success' | 'warning';
    }> = [
      {
        label: 'View Details',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        ),
        onClick: () => {
          setSelectedTutor(tutor);
          setShowDetailsModal(true);
        }
      }
    ];

    if (!tutor.isApproved) {
      dropdownItems.push(
        {
          label: 'Approve Tutor',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          onClick: () => {
            setSelectedTutor(tutor);
            setShowApprovalModal(true);
          },
          variant: 'success'
        },
        {
          label: 'Reject Application',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          onClick: () => {
            setSelectedTutor(tutor);
            setShowRejectionModal(true);
          },
          variant: 'danger'
        }
      );
    }

    if (tutor.user.isActive) {
      dropdownItems.push({
        label: 'Suspend Account',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 15.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
        ),
        onClick: () => handleSuspendTutor(tutor),
        variant: 'warning'
      });
    } else {
      dropdownItems.push({
        label: 'Reactivate Account',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        ),
        onClick: () => handleReactivateTutor(tutor),
        variant: 'success'
      });
    }

    return <Dropdown items={dropdownItems} align="right" />;
  };

  const tabs = [
    { id: 'pending', label: 'Pending Approval', badge: tutors.filter(t => !t.isApproved).length },
    { id: 'approved', label: 'Approved', badge: tutors.filter(t => t.isApproved).length },
    { id: 'all', label: 'All Tutors', badge: tutors.length }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tutor Management</h1>
        <div className="flex items-center space-x-3">
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' }
            ]}
          />
          <button
            onClick={fetchTutors}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Tutors</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{tutors.length}</p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending Approval</p>
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {tutors.filter(t => !t.isApproved).length}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
              <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Approved</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {tutors.filter(t => t.isApproved).length}
              </p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
              <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Suspended</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {tutors.filter(t => !t.user.isActive).length}
              </p>
            </div>
            <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-lg">
              <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs and Table */}
      <Tabs tabs={tabs} defaultTab={activeTab} onChange={setActiveTab}>
        <TabPanel tabId="pending">
          <Table
            data={tutors.filter(t => !t.isApproved)}
            columns={columns}
            actions={renderActions}
            loading={loading}
            searchable
            searchPlaceholder="Search tutors..."
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(tutor) => tutor.id}
          />
        </TabPanel>
        <TabPanel tabId="approved">
          <Table
            data={tutors.filter(t => t.isApproved)}
            columns={columns}
            actions={renderActions}
            loading={loading}
            searchable
            searchPlaceholder="Search tutors..."
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(tutor) => tutor.id}
          />
        </TabPanel>
        <TabPanel tabId="all">
          <Table
            data={tutors}
            columns={columns}
            actions={renderActions}
            loading={loading}
            searchable
            searchPlaceholder="Search tutors..."
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              onPageSizeChange: handlePageSizeChange
            }}
            getRowKey={(tutor) => tutor.id}
          />
        </TabPanel>
      </Tabs>

      {/* Tutor Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedTutor(null);
        }}
        title="Tutor Details"
        size="lg"
      >
        {selectedTutor && (
          <div className="space-y-6">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-20 h-20 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                  {selectedTutor.user.firstName[0]}{selectedTutor.user.lastName[0]}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {selectedTutor.user.firstName} {selectedTutor.user.lastName}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{selectedTutor.user.email}</p>
                <div className="mt-2 flex items-center space-x-2">
                  {selectedTutor.isApproved ? (
                    <StatusBadge status="approved" />
                  ) : (
                    <StatusBadge status="pending" />
                  )}
                  {!selectedTutor.user.isActive && <StatusBadge status="suspended" />}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InfoCard
                title="Professional Information"
                items={[
                  { label: 'Expertise', value: selectedTutor.expertise || 'Not specified' },
                  { label: 'Experience', value: `${selectedTutor.yearsOfExperience} years` },
                  { label: 'Rating', value: `${selectedTutor.rating.toFixed(1)} / 5.0` },
                  { label: 'Total Students', value: selectedTutor.totalStudents },
                  { label: 'Total Courses', value: selectedTutor.totalCourses || 0 },
                  { label: 'Total Earnings', value: `$${selectedTutor.totalEarnings.toFixed(2)}` }
                ]}
              />

              <InfoCard
                title="Account Information"
                items={[
                  { label: 'User ID', value: selectedTutor.userId },
                  { label: 'Joined Date', value: new Date(selectedTutor.user.createdAt).toLocaleDateString() },
                  { label: 'Approved Date', value: selectedTutor.approvedAt ? new Date(selectedTutor.approvedAt).toLocaleDateString() : 'Not approved' },
                  { label: 'Approved By', value: selectedTutor.approvedBy || 'N/A' },
                  { label: 'Account Status', value: selectedTutor.user.isActive ? 'Active' : 'Suspended' }
                ]}
              />
            </div>

            {selectedTutor.bio && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Biography</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{selectedTutor.bio}</p>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-dark-700">
              {!selectedTutor.isApproved && (
                <>
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      setShowApprovalModal(true);
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Approve Tutor
                  </button>
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      setShowRejectionModal(true);
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Reject Tutor
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedTutor(null);
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Approval Confirmation Modal */}
      <ConfirmModal
        isOpen={showApprovalModal}
        onClose={() => {
          setShowApprovalModal(false);
          setSelectedTutor(null);
        }}
        onConfirm={handleApproveTutor}
        title="Approve Tutor"
        message={`Are you sure you want to approve ${selectedTutor?.user.firstName} ${selectedTutor?.user.lastName} as a tutor? They will be able to create and manage courses immediately.`}
        confirmText="Approve"
        type="info"
      />

      {/* Rejection Modal */}
      <Modal
        isOpen={showRejectionModal}
        onClose={() => {
          setShowRejectionModal(false);
          setRejectionReason('');
          setSelectedTutor(null);
        }}
        title="Reject Tutor Application"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            You are about to reject the tutor application for{' '}
            <span className="font-semibold">
              {selectedTutor?.user.firstName} {selectedTutor?.user.lastName}
            </span>
            . Please provide a reason for rejection.
          </p>
          
          <Textarea
            label="Rejection Reason"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Enter the reason for rejecting this tutor application..."
            rows={4}
            required
          />

          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={() => {
                setShowRejectionModal(false);
                setRejectionReason('');
                setSelectedTutor(null);
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleRejectTutor}
              disabled={!rejectionReason.trim()}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Reject Application
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Tutors;