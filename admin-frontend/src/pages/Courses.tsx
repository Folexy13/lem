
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

interface Course {
  id: string;
  title: string;
  description: string;
  tutorId: string;
  tutorName: string;
  tutorEmail: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  price: number;
  currency: string;
  status: 'draft' | 'published' | 'suspended' | 'archived';
  isApproved: boolean;
  isFeatured: boolean;
  thumbnail?: string;
  duration: number;
  totalModules: number;
  totalLessons: number;
  totalEnrollments: number;
  averageRating: number;
  totalRevenue: number;
  completionRate: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

interface CourseStats {
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  suspendedCourses: number;
  totalEnrollments: number;
  totalRevenue: number;
  averageRating: number;
  coursesNeedingReview: number;
}

interface CourseReview {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt: string;
  isReported: boolean;
  reportReason?: string;
}

export const Courses: React.FC = () => {
  const { showNotification } = useNotification();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<CourseStats | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseReviews, setCourseReviews] = useState<CourseReview[]>([]);
  const [showDetailsPanel, setShowDetailsPanel] = useState(false);
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft' | 'suspended'>('all');
  const [filterApproval, setFilterApproval] = useState<'all' | 'approved' | 'pending'>('all');
  const [suspendReason, setSuspendReason] = useState('');
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    totalItems: 0
  });

  // Form states for editing
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    level: 'beginner' as 'beginner' | 'intermediate' | 'advanced',
    language: '',
    price: 0,
    currency: 'USD',
    status: 'draft' as 'draft' | 'published' | 'suspended' | 'archived',
    isFeatured: false
  });

  useEffect(() => {
    fetchCourses();
    fetchStats();
  }, [activeTab, pagination.currentPage, pagination.pageSize, filterCategory, filterStatus, filterApproval]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      console.log('Fetching courses with params:', {
        page: pagination.currentPage,
        limit: pagination.pageSize,
        search: searchTerm,
        category: filterCategory !== 'all' ? filterCategory : undefined,
        status: filterStatus !== 'all' ? filterStatus : undefined,
        approval: filterApproval !== 'all' ? filterApproval : undefined,
        tab: activeTab
      });
      
      const response = await api.get('/admin/courses', {
        params: {
          page: pagination.currentPage,
          limit: pagination.pageSize,
          search: searchTerm,
          category: filterCategory !== 'all' ? filterCategory : undefined,
          status: filterStatus !== 'all' ? filterStatus : undefined,
          approval: filterApproval !== 'all' ? filterApproval : undefined,
          tab: activeTab
        }
      });

      console.log('Courses API Full Response:', response);
      console.log('Courses API Response Data:', response.data);
      console.log('Response data type:', typeof response.data);
      console.log('Is array?:', Array.isArray(response.data));
      
      // Handle both array and object responses
      const coursesData = Array.isArray(response.data) ? response.data : (response.data.courses || []);
      const totalPages = response.data.totalPages || 1;
      const totalItems = response.data.totalItems || coursesData.length;

      console.log('Extracted courses data:', coursesData);
      console.log('Courses count:', coursesData.length);

      setCourses(coursesData);
      setPagination(prev => ({
        ...prev,
        totalPages,
        totalItems
      }));
    } catch (error: any) {
      console.error('Failed to fetch courses - Full error:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      showNotification('error', 'Failed to fetch courses', error.response?.data?.error || 'Please try again later');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/courses/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch course stats:', error);
    }
  };

  const fetchCourseReviews = async (courseId: string) => {
    try {
      const response = await api.get(`/admin/courses/${courseId}/reviews`);
      setCourseReviews(response.data.reviews || []);
    } catch (error) {
      console.error('Failed to fetch course reviews:', error);
    }
  };

  const handleApproveCourse = async (course: Course) => {
    try {
      await api.post(`/admin/courses/${course.id}/approve`);
      showNotification('success', 'Course Approved', `${course.title} has been approved for publication`);
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to approve course', 'Please try again');
    }
  };

  const handleRejectCourse = async (course: Course, reason: string) => {
    try {
      await api.post(`/admin/courses/${course.id}/reject`, { reason });
      showNotification('success', 'Course Rejected', `${course.title} has been rejected`);
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to reject course', 'Please try again');
    }
  };

  const handleSuspendCourse = async () => {
    if (!selectedCourse || !suspendReason) return;

    try {
      await api.post(`/admin/courses/${selectedCourse.id}/suspend`, {
        reason: suspendReason
      });
      showNotification('success', 'Course Suspended', `${selectedCourse.title} has been suspended`);
      setShowSuspendModal(false);
      setSuspendReason('');
      setSelectedCourse(null);
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to suspend course', 'Please try again');
    }
  };

  const handleReactivateCourse = async (course: Course) => {
    try {
      await api.post(`/admin/courses/${course.id}/reactivate`);
      showNotification('success', 'Course Reactivated', `${course.title} has been reactivated`);
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to reactivate course', 'Please try again');
    }
  };

  const handleUpdateCourse = async () => {
    if (!selectedCourse) return;

    try {
      await api.put(`/admin/courses/${selectedCourse.id}`, editForm);
      showNotification('success', 'Course Updated', 'Course information has been updated successfully');
      setShowEditPanel(false);
      setSelectedCourse(null);
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to update course', 'Please try again');
    }
  };

  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;

    try {
      await api.delete(`/admin/courses/${selectedCourse.id}`);
      showNotification('success', 'Course Deleted', 'Course has been deleted successfully');
      setShowDeleteModal(false);
      setSelectedCourse(null);
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to delete course', 'Please try again');
    }
  };

  const handleToggleFeatured = async (course: Course) => {
    try {
      await api.put(`/admin/courses/${course.id}/featured`, {
        isFeatured: !course.isFeatured
      });
      showNotification(
        'success',
        course.isFeatured ? 'Removed from Featured' : 'Added to Featured',
        `${course.title} has been ${course.isFeatured ? 'removed from' : 'added to'} featured courses`
      );
      fetchCourses();
    } catch (error) {
      showNotification('error', 'Failed to update featured status', 'Please try again');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await api.delete(`/admin/reviews/${reviewId}`);
      showNotification('success', 'Review Deleted', 'The review has been deleted successfully');
      if (selectedCourse) {
        fetchCourseReviews(selectedCourse.id);
      }
    } catch (error) {
      showNotification('error', 'Failed to delete review', 'Please try again');
    }
  };

  const columns = [
    {
      key: 'course',
      header: 'Course',
      accessor: (course: Course) => (
        <div className="flex items-center space-x-3">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-16 h-12 object-cover rounded-lg"
            />
          ) : (
            <div className="w-16 h-12 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
          )}
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{course.title}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">by {course.tutorName}</p>
            <div className="flex items-center mt-1">
              <span className="text-xs text-gray-500 dark:text-gray-400 mr-2">{course.category}</span>
              <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-white rounded">{course.level}</span>
            </div>
          </div>
        </div>
      ),
      sortable: true
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (course: Course) => (
        <div className="space-y-1">
          <StatusBadge
            status={course.status as any}
          />
          {!course.isApproved && course.status === 'published' && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
              Needs Review
            </span>
          )}
          {course.isFeatured && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
              Featured
            </span>
          )}
        </div>
      )
    },
    {
      key: 'metrics',
      header: 'Metrics',
      accessor: (course: Course) => (
        <div className="text-sm space-y-1">
          <p className="text-gray-900 dark:text-white">
            {course.totalEnrollments} enrollments
          </p>
          <p className="text-gray-500 dark:text-gray-400">
            {course.totalModules} modules, {course.totalLessons} lessons
          </p>
          <div className="flex items-center">
            <span className="text-yellow-400">★</span>
            <span className="ml-1 text-gray-600 dark:text-gray-400">
              {course.averageRating.toFixed(1)} rating
            </span>
          </div>
        </div>
      ),
      sortable: true
    },
    {
      key: 'revenue',
      header: 'Revenue',
      accessor: (course: Course) => (
        <div className="text-sm">
          <p className="font-semibold text-gray-900 dark:text-white">
            {course.currency} {course.totalRevenue.toLocaleString()}
          </p>
          <p className="text-gray-500 dark:text-gray-400">
            Price: {course.currency} {course.price}
          </p>
          <p className="text-gray-500 dark:text-gray-400">
            {course.completionRate.toFixed(1)}% completion
          </p>
        </div>
      ),
      sortable: true
    },
    {
      key: 'dates',
      header: 'Dates',
      accessor: (course: Course) => (
        <div className="text-sm">
          <p className="text-gray-900 dark:text-white">
            Created: {new Date(course.createdAt).toLocaleDateString()}
          </p>
          {course.publishedAt && (
            <p className="text-gray-500 dark:text-gray-400">
              Published: {new Date(course.publishedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      ),
      sortable: true
    }
  ];

  const renderActions = (course: Course) => {
    const dropdownItems = [
      {
        label: 'View Details',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        ),
        onClick: () => {
          setSelectedCourse(course);
          setShowDetailsPanel(true);
        }
      },
      {
        label: 'Edit Course',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        ),
        onClick: () => {
          setSelectedCourse(course);
          setEditForm({
            title: course.title,
            description: course.description,
            category: course.category,
            level: course.level,
            language: course.language,
            price: course.price,
            currency: course.currency,
            status: course.status,
            isFeatured: course.isFeatured
          });
          setShowEditPanel(true);
        }
      }
    ];

    // Add approval actions if needed
    if (!course.isApproved && course.status === 'published') {
      dropdownItems.push(
        {
          label: 'Approve Course',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          onClick: () => handleApproveCourse(course)
        },
        {
          label: 'Reject Course',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          onClick: () => {
            const reason = prompt('Please provide a reason for rejection:');
            if (reason) {
              handleRejectCourse(course, reason);
            }
          }
        }
      );
    }

    // Add featured toggle
    dropdownItems.push({
      label: course.isFeatured ? 'Remove from Featured' : 'Add to Featured',
      icon: (
        <svg className="w-5 h-5" fill={course.isFeatured ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      ),
      onClick: () => handleToggleFeatured(course)
    });

    // Add reviews
    dropdownItems.push({
      label: 'View Reviews',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
      onClick: () => {
        setSelectedCourse(course);
        fetchCourseReviews(course.id);
        setShowReviewsModal(true);
      }
    });

    // Add suspend/reactivate
    if (course.status !== 'suspended') {
      dropdownItems.push({
        label: 'Suspend Course',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 15.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
        ),
        onClick: () => {
          setSelectedCourse(course);
          setShowSuspendModal(true);
        }
      });
    } else {
      dropdownItems.push({
        label: 'Reactivate Course',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ),
        onClick: () => handleReactivateCourse(course)
      });
    }

    // Add delete
    dropdownItems.push({
      label: 'Delete Course',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      ),
      onClick: () => {
        setSelectedCourse(course);
        setShowDeleteModal(true);
      }
    });

    return <Dropdown items={dropdownItems} />;
  };

  const tabs = [
    { id: 'all', label: 'All Courses', badge: stats?.totalCourses || 0 },
    { id: 'review', label: 'Needs Review', badge: stats?.coursesNeedingReview || 0 },
    { id: 'published', label: 'Published', badge: stats?.publishedCourses || 0 },
    { id: 'draft', label: 'Drafts', badge: stats?.draftCourses || 0 },
    { id: 'suspended', label: 'Suspended', badge: stats?.suspendedCourses || 0 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Course Management</h1>
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Search courses..."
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
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              { value: 'programming', label: 'Programming' },
              { value: 'design', label: 'Design' },
              { value: 'business', label: 'Business' },
              { value: 'marketing', label: 'Marketing' },
              { value: 'languages', label: 'Languages' }
            ]}
          />
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Draft' },
              { value: 'suspended', label: 'Suspended' }
            ]}
          />
          <Select
            value={filterApproval}
            onChange={(e) => setFilterApproval(e.target.value as any)}
            options={[
              { value: 'all', label: 'All Approval' },
              { value: 'approved', label: 'Approved' },
              { value: 'pending', label: 'Pending' }
            ]}
          />
          <button
            onClick={fetchCourses}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Search
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Courses"
            value={stats.totalCourses}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            }
            color="primary"
          />
          <StatCard
            title="Total Enrollments"
            value={stats.totalEnrollments}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            }
            color="success"
          />
          <StatCard
            title="Total Revenue"
            value={`$${stats.totalRevenue.toLocaleString()}`}
            change={{ value: 15, type: 'increase' }}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            color="info"
          />
          <StatCard
            title="Avg Rating"
            value={`${stats.averageRating.toFixed(1)}/5.0`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            }
            color="warning"
          />
        </div>
      )}

      {/* Courses Table with Tabs */}
      <Tabs tabs={tabs} defaultTab={activeTab} onChange={setActiveTab}>
        <TabPanel tabId="all">
          <Table
            data={courses}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(course) => course.id}
          />
        </TabPanel>
        <TabPanel tabId="review">
          <Table
            data={courses.filter(c => !c.isApproved && c.status === 'published')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(course) => course.id}
          />
        </TabPanel>
        <TabPanel tabId="published">
          <Table
            data={courses.filter(c => c.status === 'published')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(course) => course.id}
          />
        </TabPanel>
        <TabPanel tabId="draft">
          <Table
            data={courses.filter(c => c.status === 'draft')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(course) => course.id}
          />
        </TabPanel>
        <TabPanel tabId="suspended">
          <Table
            data={courses.filter(c => c.status === 'suspended')}
            columns={columns}
            actions={renderActions}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: (page) => setPagination(prev => ({ ...prev, currentPage: page })),
              onPageSizeChange: (size) => setPagination(prev => ({ ...prev, pageSize: size, currentPage: 1 }))
            }}
            getRowKey={(course) => course.id}
          />
        </TabPanel>
      </Tabs>

      {/* Course Details Slide Panel */}
      <SlidePanel
        isOpen={showDetailsPanel}
        onClose={() => {
          setShowDetailsPanel(false);
          setSelectedCourse(null);
        }}
        title="Course Details"
        size="xl"
        footer={
          selectedCourse && (
            <div className="flex justify-end space-x-3">
              {!selectedCourse.isApproved && selectedCourse.status === 'published' && (
                <>
                  <button
                    onClick={() => {
                      handleApproveCourse(selectedCourse);
                      setShowDetailsPanel(false);
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Approve Course
                  </button>
                  <button
                    onClick={() => {
                      const reason = prompt('Please provide a reason for rejection:');
                      if (reason) {
                        handleRejectCourse(selectedCourse, reason);
                        setShowDetailsPanel(false);
                      }
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Reject Course
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  setShowDetailsPanel(false);
                  setEditForm({
                    title: selectedCourse.title,
                    description: selectedCourse.description,
                    category: selectedCourse.category,
                    level: selectedCourse.level,
                    language: selectedCourse.language,
                    price: selectedCourse.price,
                    currency: selectedCourse.currency,
                    status: selectedCourse.status,
                    isFeatured: selectedCourse.isFeatured
                  });
                  setShowEditPanel(true);
                }}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Edit Course</span>
              </button>
            </div>
          )
        }
      >
        {selectedCourse && (
          <div className="space-y-6">
            <div className="flex items-start space-x-4">
              {selectedCourse.thumbnail ? (
                <img
                  src={selectedCourse.thumbnail}
                  alt={selectedCourse.title}
                  className="w-32 h-24 object-cover rounded-lg"
                />
              ) : (
                <div className="w-32 h-24 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
              )}
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {selectedCourse.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {selectedCourse.description}
                </p>
                <div className="mt-3 flex items-center space-x-3">
                  <StatusBadge
                    status={selectedCourse.status as any}
                  />
                  {!selectedCourse.isApproved && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                      Needs Review
                    </span>
                  )}
                  {selectedCourse.isFeatured && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                      Featured
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InfoCard
                title="Course Information"
                items={[
                  { label: 'Course ID', value: selectedCourse.id },
                  { label: 'Category', value: selectedCourse.category },
                  { label: 'Level', value: selectedCourse.level },
                  { label: 'Language', value: selectedCourse.language },
                  { label: 'Duration', value: `${selectedCourse.duration} hours` },
                  { label: 'Price', value: `${selectedCourse.currency} ${selectedCourse.price}` }
                ]}
              />

              <InfoCard
                title="Instructor Information"
                items={[
                  { label: 'Instructor ID', value: selectedCourse.tutorId },
                  { label: 'Instructor Name', value: selectedCourse.tutorName },
                  { label: 'Instructor Email', value: selectedCourse.tutorEmail }
                ]}
              />

              <InfoCard
                title="Course Metrics"
                items={[
                  { label: 'Total Modules', value: selectedCourse.totalModules },
                  { label: 'Total Lessons', value: selectedCourse.totalLessons },
                  { label: 'Total Enrollments', value: selectedCourse.totalEnrollments },
                  { label: 'Average Rating', value: `${selectedCourse.averageRating.toFixed(1)} / 5.0` },
                  { label: 'Completion Rate', value: `${selectedCourse.completionRate.toFixed(1)}%` }
                ]}
              />

              <InfoCard
                title="Financial Information"
                items={[
                  { label: 'Total Revenue', value: `${selectedCourse.currency} ${selectedCourse.totalRevenue.toLocaleString()}` },
                  { label: 'Created Date', value: new Date(selectedCourse.createdAt).toLocaleDateString() },
                  { label: 'Last Updated', value: new Date(selectedCourse.updatedAt).toLocaleDateString() },
                  { label: 'Published Date', value: selectedCourse.publishedAt ? new Date(selectedCourse.publishedAt).toLocaleDateString() : 'Not published' }
                ]}
              />
            </div>

          </div>
        )}
      </SlidePanel>

      {/* Edit Course Slide Panel */}
      <SlidePanel
        isOpen={showEditPanel}
        onClose={() => {
          setShowEditPanel(false);
          setSelectedCourse(null);
        }}
        title="Edit Course"
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => {
                setShowEditPanel(false);
                setSelectedCourse(null);
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdateCourse}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Save Changes
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="Course Title"
            value={editForm.title}
            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
            required
          />

          <Textarea
            label="Description"
            value={editForm.description}
            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            rows={4}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Category"
              value={editForm.category}
              onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              options={[
                { value: 'programming', label: 'Programming' },
                { value: 'design', label: 'Design' },
                { value: 'business', label: 'Business' },
                { value: 'marketing', label: 'Marketing' },
                { value: 'languages', label: 'Languages' }
              ]}
            />

            <Select
              label="Level"
              value={editForm.level}
              onChange={(e) => setEditForm({ ...editForm, level: e.target.value as any })}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' }
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Language"
              value={editForm.language}
              onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
              required
            />

            <div className="flex space-x-2">
              <Select
                label="Currency"
                value={editForm.currency}
                onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}
                options={[
                  { value: 'USD', label: 'USD' },
                  { value: 'EUR', label: 'EUR' },
                  { value: 'GBP', label: 'GBP' }
                ]}
                className="w-32"
              />
              <Input
                label="Price"
                type="number"
                value={editForm.price}
                onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) })}
                required
                className="flex-1"
              />
            </div>
          </div>

          <Select
            label="Status"
            value={editForm.status}
            onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
            options={[
              { value: 'draft', label: 'Draft' },
              { value: 'published', label: 'Published' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'archived', label: 'Archived' }
            ]}
          />

          <Switch
            label="Featured Course"
            checked={editForm.isFeatured}
            onChange={(checked) => setEditForm({ ...editForm, isFeatured: checked })}
          />
        </div>
      </SlidePanel>

      {/* Suspend Course Modal */}
      <Modal
        isOpen={showSuspendModal}
        onClose={() => {
          setShowSuspendModal(false);
          setSuspendReason('');
          setSelectedCourse(null);
        }}
        title="Suspend Course"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-400">
            Are you sure you want to suspend <strong>{selectedCourse?.title}</strong>?
            This will prevent students from accessing the course.
          </p>

          <Textarea
            label="Reason for Suspension"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            rows={4}
            placeholder="Please provide a detailed reason for suspending this course..."
            required
          />

          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={handleSuspendCourse}
              disabled={!suspendReason.trim()}
              className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Suspend Course
            </button>
            <button
              onClick={() => {
                setShowSuspendModal(false);
                setSuspendReason('');
                setSelectedCourse(null);
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      {/* Reviews Modal */}
      <Modal
        isOpen={showReviewsModal}
        onClose={() => {
          setShowReviewsModal(false);
          setCourseReviews([]);
          setSelectedCourse(null);
        }}
        title={`Reviews for ${selectedCourse?.title}`}
        size="lg"
      >
        <div className="space-y-4">
          {courseReviews.length > 0 ? (
            courseReviews.map((review) => (
              <div key={review.id} className="border border-gray-200 dark:border-dark-700 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {review.studentName}
                      </span>
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <svg
                            key={i}
                            className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'}`}
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>
                      {review.isReported && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                          Reported
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                      {review.comment}
                    </p>
                    {review.reportReason && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        Report reason: {review.reportReason}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteReview(review.id)}
                    className="ml-4 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    title="Delete Review"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-500 dark:text-gray-400 py-8">
              No reviews available for this course.
            </p>
          )}
        </div>
      </Modal>

      {/* Delete Course Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedCourse(null);
        }}
        onConfirm={handleDeleteCourse}
        title="Delete Course"
        message={`Are you sure you want to delete "${selectedCourse?.title}"? This action cannot be undone and will permanently remove the course and all associated data.`}
        confirmText="Delete Course"
        type="danger"
      />
    </div>
  );
};

export default Courses;