import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';
import { MdTrendingUp, MdTrendingDown, MdPeople, MdSchool, MdLibraryBooks, MdAttachMoney } from 'react-icons/md';
import api from '../services/api';

interface AnalyticsData {
  userGrowth: Array<{ month: string; students: number; tutors: number }>;
  courseStats: Array<{ category: string; count: number }>;
  revenueData: Array<{ month: string; revenue: number; enrollments: number }>;
  platformStats: {
    totalUsers: number;
    totalStudents: number;
    totalTutors: number;
    totalCourses: number;
    totalRevenue: number;
    monthlyGrowth: number;
    activeUsers: number;
    completionRate: number;
  };
}

const COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6'];

const Analytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    userGrowth: [
      { month: 'Jan', students: 120, tutors: 15 },
      { month: 'Feb', students: 180, tutors: 22 },
      { month: 'Mar', students: 250, tutors: 30 },
      { month: 'Apr', students: 320, tutors: 38 },
      { month: 'May', students: 410, tutors: 45 },
      { month: 'Jun', students: 520, tutors: 55 }
    ],
    courseStats: [
      { category: 'Programming', count: 45 },
      { category: 'Design', count: 32 },
      { category: 'Business', count: 28 },
      { category: 'Marketing', count: 22 },
      { category: 'Languages', count: 18 },
      { category: 'Other', count: 15 }
    ],
    revenueData: [
      { month: 'Jan', revenue: 12500, enrollments: 85 },
      { month: 'Feb', revenue: 18200, enrollments: 120 },
      { month: 'Mar', revenue: 25000, enrollments: 165 },
      { month: 'Apr', revenue: 32000, enrollments: 210 },
      { month: 'May', revenue: 41000, enrollments: 270 },
      { month: 'Jun', revenue: 52000, enrollments: 340 }
    ],
    platformStats: {
      totalUsers: 575,
      totalStudents: 520,
      totalTutors: 55,
      totalCourses: 160,
      totalRevenue: 180700,
      monthlyGrowth: 26.8,
      activeUsers: 412,
      completionRate: 68.5
    }
  });

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      // In production, fetch from API
      // const response = await api.get('/admin/analytics', { params: { range: timeRange } });
      // setAnalyticsData(response.data);
      
      // Simulate API delay
      setTimeout(() => setLoading(false), 500);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, change, icon, color }: any) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-600">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{value}</p>
          {change && (
            <div className="flex items-center mt-2">
              {change > 0 ? (
                <MdTrendingUp className="w-4 h-4 text-emerald-500 mr-1" />
              ) : (
                <MdTrendingDown className="w-4 h-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm font-medium ${change > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {Math.abs(change)}%
              </span>
              <span className="text-xs text-slate-500 ml-1">vs last month</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg bg-gradient-to-br ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  );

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
          <h1 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h1>
          <p className="text-slate-600 mt-1">Platform performance and insights</p>
        </div>
        <div className="flex items-center space-x-2">
          {(['7d', '30d', '90d', '1y'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                timeRange === range
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {range === '7d' ? 'Last 7 Days' : range === '30d' ? 'Last 30 Days' : range === '90d' ? 'Last 90 Days' : 'Last Year'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={analyticsData.platformStats.totalUsers.toLocaleString()}
          change={analyticsData.platformStats.monthlyGrowth}
          icon={<MdPeople className="w-6 h-6 text-white" />}
          color="from-blue-500 to-blue-600"
        />
        <StatCard
          title="Total Tutors"
          value={analyticsData.platformStats.totalTutors.toLocaleString()}
          change={12.5}
          icon={<MdSchool className="w-6 h-6 text-white" />}
          color="from-purple-500 to-purple-600"
        />
        <StatCard
          title="Total Courses"
          value={analyticsData.platformStats.totalCourses.toLocaleString()}
          change={18.2}
          icon={<MdLibraryBooks className="w-6 h-6 text-white" />}
          color="from-indigo-500 to-indigo-600"
        />
        <StatCard
          title="Total Revenue"
          value={`$${(analyticsData.platformStats.totalRevenue / 1000).toFixed(1)}k`}
          change={32.4}
          icon={<MdAttachMoney className="w-6 h-6 text-white" />}
          color="from-emerald-500 to-emerald-600"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">User Growth Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={analyticsData.userGrowth}>
              <defs>
                <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorTutors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" />
              <YAxis stroke="#64748B" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#FFF', 
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="students" 
                stroke="#6366F1" 
                fillOpacity={1} 
                fill="url(#colorStudents)" 
                name="Students"
              />
              <Area 
                type="monotone" 
                dataKey="tutors" 
                stroke="#8B5CF6" 
                fillOpacity={1} 
                fill="url(#colorTutors)" 
                name="Tutors"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Chart */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Revenue & Enrollments</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" />
              <YAxis yAxisId="left" stroke="#64748B" />
              <YAxis yAxisId="right" orientation="right" stroke="#64748B" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#FFF', 
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="revenue" 
                stroke="#10B981" 
                strokeWidth={2}
                name="Revenue ($)"
                dot={{ fill: '#10B981', r: 4 }}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="enrollments" 
                stroke="#F59E0B" 
                strokeWidth={2}
                name="Enrollments"
                dot={{ fill: '#F59E0B', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Course Distribution */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Course Distribution by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={analyticsData.courseStats}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="count"
              >
                {analyticsData.courseStats.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Comparison */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Monthly Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.userGrowth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" />
              <YAxis stroke="#64748B" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#FFF', 
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Bar dataKey="students" fill="#6366F1" name="Students" radius={[8, 8, 0, 0]} />
              <Bar dataKey="tutors" fill="#8B5CF6" name="Tutors" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Active Users</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {analyticsData.platformStats.activeUsers}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {((analyticsData.platformStats.activeUsers / analyticsData.platformStats.totalUsers) * 100).toFixed(1)}% of total
              </p>
            </div>
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-2xl font-bold text-blue-600">
                {((analyticsData.platformStats.activeUsers / analyticsData.platformStats.totalUsers) * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Completion Rate</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {analyticsData.platformStats.completionRate}%
              </p>
              <p className="text-sm text-slate-500 mt-1">Average course completion</p>
            </div>
            <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
              <span className="text-2xl font-bold text-emerald-600">
                {analyticsData.platformStats.completionRate.toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Avg Revenue/Course</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                ${(analyticsData.platformStats.totalRevenue / analyticsData.platformStats.totalCourses).toFixed(0)}
              </p>
              <p className="text-sm text-slate-500 mt-1">Per course earnings</p>
            </div>
            <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center">
              <MdAttachMoney className="w-8 h-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;