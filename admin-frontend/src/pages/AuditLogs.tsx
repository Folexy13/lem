import React, { useState, useEffect } from 'react';
import { MdHistory, MdPerson, MdEvent, MdFilterList, MdDownload } from 'react-icons/md';
import api from '../services/api';

interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: 'admin' | 'tutor' | 'student';
  action: string;
  actionType: 'create' | 'update' | 'delete' | 'login' | 'logout' | 'view' | 'approve' | 'reject';
  resource: string;
  resourceId?: string;
  ipAddress: string;
  userAgent: string;
  status: 'success' | 'failed';
  details?: string;
  changes?: Record<string, any>;
}

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 20,
    totalItems: 0
  });

  useEffect(() => {
    fetchAuditLogs();
  }, [pagination.currentPage, filterAction, filterRole, filterStatus, dateRange]);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      // Mock data for demonstration
      const mockLogs: AuditLog[] = [
        {
          id: '1',
          timestamp: new Date().toISOString(),
          userId: 'admin-1',
          userName: 'Admin User',
          userRole: 'admin',
          action: 'Approved tutor application',
          actionType: 'approve',
          resource: 'tutor',
          resourceId: 'tutor-123',
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0...',
          status: 'success',
          details: 'Approved John Doe as a tutor'
        },
        {
          id: '2',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          userId: 'tutor-1',
          userName: 'John Doe',
          userRole: 'tutor',
          action: 'Created new course',
          actionType: 'create',
          resource: 'course',
          resourceId: 'course-456',
          ipAddress: '192.168.1.2',
          userAgent: 'Mozilla/5.0...',
          status: 'success',
          details: 'Created "Introduction to React" course'
        },
        {
          id: '3',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          userId: 'student-1',
          userName: 'Jane Smith',
          userRole: 'student',
          action: 'Enrolled in course',
          actionType: 'create',
          resource: 'enrollment',
          resourceId: 'enroll-789',
          ipAddress: '192.168.1.3',
          userAgent: 'Mozilla/5.0...',
          status: 'success',
          details: 'Enrolled in "Introduction to React"'
        },
        {
          id: '4',
          timestamp: new Date(Date.now() - 10800000).toISOString(),
          userId: 'admin-1',
          userName: 'Admin User',
          userRole: 'admin',
          action: 'Updated platform settings',
          actionType: 'update',
          resource: 'settings',
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0...',
          status: 'success',
          details: 'Changed platform currency to USD'
        },
        {
          id: '5',
          timestamp: new Date(Date.now() - 14400000).toISOString(),
          userId: 'tutor-2',
          userName: 'Bob Wilson',
          userRole: 'tutor',
          action: 'Failed login attempt',
          actionType: 'login',
          resource: 'auth',
          ipAddress: '192.168.1.4',
          userAgent: 'Mozilla/5.0...',
          status: 'failed',
          details: 'Invalid password'
        }
      ];

      setLogs(mockLogs);
      setPagination(prev => ({
        ...prev,
        totalPages: 5,
        totalItems: 100
      }));
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (actionType: string) => {
    const iconClass = "w-5 h-5";
    switch (actionType) {
      case 'create':
        return <span className={`${iconClass} text-emerald-600`}>➕</span>;
      case 'update':
        return <span className={`${iconClass} text-blue-600`}>✏️</span>;
      case 'delete':
        return <span className={`${iconClass} text-red-600`}>🗑️</span>;
      case 'login':
        return <span className={`${iconClass} text-purple-600`}>🔐</span>;
      case 'logout':
        return <span className={`${iconClass} text-gray-600`}>🚪</span>;
      case 'approve':
        return <span className={`${iconClass} text-green-600`}>✅</span>;
      case 'reject':
        return <span className={`${iconClass} text-orange-600`}>❌</span>;
      default:
        return <span className={`${iconClass} text-gray-600`}>📋</span>;
    }
  };

  const getRoleBadge = (role: string) => {
    const baseClass = "px-2 py-1 text-xs font-medium rounded-full";
    switch (role) {
      case 'admin':
        return <span className={`${baseClass} bg-purple-100 text-purple-700`}>Admin</span>;
      case 'tutor':
        return <span className={`${baseClass} bg-blue-100 text-blue-700`}>Tutor</span>;
      case 'student':
        return <span className={`${baseClass} bg-emerald-100 text-emerald-700`}>Student</span>;
      default:
        return <span className={`${baseClass} bg-gray-100 text-gray-700`}>{role}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    return status === 'success' ? (
      <span className="px-2 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-700">
        Success
      </span>
    ) : (
      <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700">
        Failed
      </span>
    );
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const handleExport = () => {
    // Export audit logs to CSV
    const csv = [
      ['Timestamp', 'User', 'Role', 'Action', 'Resource', 'Status', 'IP Address', 'Details'].join(','),
      ...logs.map(log => [
        log.timestamp,
        log.userName,
        log.userRole,
        log.action,
        log.resource,
        log.status,
        log.ipAddress,
        log.details || ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            <MdHistory className="w-8 h-8 mr-3 text-indigo-600" />
            Audit Logs
          </h1>
          <p className="text-slate-600 mt-1">Track all system activities and changes</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <MdDownload className="w-5 h-5" />
          <span>Export Logs</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
        <div className="flex items-center space-x-4">
          <MdFilterList className="w-5 h-5 text-slate-600" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="delete">Delete</option>
            <option value="login">Login</option>
            <option value="approve">Approve</option>
          </select>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="tutor">Tutor</option>
            <option value="student">Student</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Status</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Logs List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Resource
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <MdEvent className="w-4 h-4 text-slate-400 mr-2" />
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {formatTimestamp(log.timestamp)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {new Date(log.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <MdPerson className="w-4 h-4 text-slate-400 mr-2" />
                      <div>
                        <div className="text-sm font-medium text-slate-900">{log.userName}</div>
                        <div className="mt-1">{getRoleBadge(log.userRole)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      {getActionIcon(log.actionType)}
                      <div className="ml-2">
                        <div className="text-sm font-medium text-slate-900">{log.action}</div>
                        {log.details && (
                          <div className="text-xs text-slate-500 mt-1">{log.details}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-slate-900">{log.resource}</div>
                    {log.resourceId && (
                      <div className="text-xs text-slate-500 font-mono">{log.resourceId}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(log.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-slate-900 font-mono">{log.ipAddress}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Showing {((pagination.currentPage - 1) * pagination.pageSize) + 1} to{' '}
            {Math.min(pagination.currentPage * pagination.pageSize, pagination.totalItems)} of{' '}
            {pagination.totalItems} logs
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, currentPage: Math.max(1, prev.currentPage - 1) }))}
              disabled={pagination.currentPage === 1}
              className="px-3 py-1 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-slate-600">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setPagination(prev => ({ ...prev, currentPage: Math.min(prev.totalPages, prev.currentPage + 1) }))}
              disabled={pagination.currentPage === pagination.totalPages}
              className="px-3 py-1 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;