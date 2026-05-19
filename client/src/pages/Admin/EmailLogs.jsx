import React, { useState } from 'react';
import { useGetEmailLogsQuery, useResendEmailMutation } from '../../redux/api/emailLogsApiSlice';
import { FaSyncAlt, FaSearch, FaSort, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

const EmailLogs = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const { data: logs = [], isLoading, refetch } = useGetEmailLogsQuery({ search, status, sort });
  const [resendEmail, { isLoading: isResending }] = useResendEmailMutation();

  const handleResend = async (logId) => {
    try {
      await resendEmail(logId).unwrap();
      toast.success('Email resent successfully');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to resend email');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Email Logs</h1>
      <div className="flex items-center space-x-4 mb-4">
        <div className="relative">
          <input
            type="text"
            placeholder="Search recipient..."
            className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <FaSearch className="absolute left-3 top-3 text-gray-400" />
        </div>
        <select
          className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={status}
          onChange={e => setStatus(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
        </select>
        <button
          className="flex items-center space-x-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          onClick={() => setSort(sort === '-createdAt' ? 'createdAt' : '-createdAt')}
        >
          <FaSort />
          <span>{sort === '-createdAt' ? 'Newest First' : 'Oldest First'}</span>
        </button>
      </div>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">To</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sent At</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Error</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-8">Loading...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8">No email logs found.</td></tr>
            ) : logs.map(log => (
              <tr key={log._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">{log.to}</td>
                <td className="px-6 py-4 whitespace-nowrap">{log.subject}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {log.status === 'sent' ? (
                    <span className="inline-flex items-center text-green-600"><FaCheckCircle className="mr-1" /> Sent</span>
                  ) : (
                    <span className="inline-flex items-center text-red-600"><FaTimesCircle className="mr-1" /> Failed</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{log.sentAt ? format(new Date(log.sentAt), 'MMM d, yyyy HH:mm') : '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-red-500 max-w-xs truncate">{log.error || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {log.status === 'failed' && (
                    <button
                      className="flex items-center px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                      onClick={() => handleResend(log._id)}
                      disabled={isResending}
                    >
                      <FaSyncAlt className="mr-1" /> Resend
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EmailLogs; 