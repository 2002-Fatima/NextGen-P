import React, { useState } from 'react';
import {
  useGetAllMessagesQuery,
  useReplyToMessageMutation,
  useMarkAsReadMutation,
  useDeleteMessageMutation,
  useGetUnreadCountQuery,
} from '../../redux/api/contactApiSlice';
import { toast } from 'react-toastify';
import {
  FaEnvelope,
  FaEnvelopeOpen,
  FaReply,
  FaTrash,
  FaSearch,
  FaSort,
} from 'react-icons/fa';
import { format, isValid, parseISO } from 'date-fns';

const ContactMessage = () => {
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const { data: messages, isLoading, refetch } = useGetAllMessagesQuery();
  const { data: unreadCount } = useGetUnreadCountQuery();
  const [replyToMessage] = useReplyToMessageMutation();
  const [markAsRead] = useMarkAsReadMutation();
  const [deleteMessage] = useDeleteMessageMutation();

  const handleReply = async (messageId) => {
    try {
      await replyToMessage({ messageId, replyData: { reply: replyText } }).unwrap();
      toast.success('Reply sent successfully');
      setReplyText('');
      refetch();
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to send reply');
    }
  };

  const handleMarkAsRead = async (messageId) => {
    try {
      await markAsRead(messageId).unwrap();
      refetch();
      toast.success('Message marked as read');
    } catch (error) {
      toast.error('Failed to mark message as read');
    }
  };

  const handleDelete = async (messageId) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      try {
        await deleteMessage(messageId).unwrap();
        toast.success('Message deleted successfully');
        setSelectedMessage(null);
        refetch();
      } catch (error) {
        toast.error('Failed to delete message');
      }
    }
  };

  const filteredMessages = messages?.filter((message) => {
    const matchesSearch = message.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      message.message?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || message.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || message.priority === filterPriority;
    const matchesCategory = filterCategory === 'all' || message.category === filterCategory;
    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  const sortedMessages = [...(filteredMessages || [])].sort((a, b) => {
    if (sortOrder === 'newest') {
      return new Date(b.createdAt) - new Date(a.createdAt);
    } else {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }
  });

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'unread': return 'bg-blue-100 text-blue-800';
      case 'read': return 'bg-gray-100 text-gray-800';
      case 'replied': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'complaint':
        return 'bg-red-100 text-red-800';
      case 'support':
        return 'bg-blue-100 text-blue-800';
      case 'suggestion':
        return 'bg-green-100 text-green-800';
      case 'general':
        return 'bg-yellow-100 text-yellow-800';
      case 'other':
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };


  const formatSafeDate = (date) => {
    try {
      const parsed = typeof date === 'string' ? parseISO(date) : new Date(date);
      return isValid(parsed) ? format(parsed, 'MMM d, yyyy') : 'Invalid Date';
    } catch {
      return 'Invalid Date';
    }
  };


  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Contact Messages</h1>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search messages..."
              className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <FaSearch className="absolute left-3 top-3 text-gray-400" />
          </div>
          <div className="flex space-x-2">
            <select
              className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
              <option value="replied">Replied</option>
            </select>
            <select
              className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="all">All Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="general">General</option>
              <option value="support">Support</option>
              <option value="complaint">Complaint</option>
              <option value="suggestion">Suggestion</option>
              <option value="other">Other</option>
            </select>
            <button
              className="flex items-center space-x-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
            >
              <FaSort />
              <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-white rounded-lg shadow overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold">
              Messages ({sortedMessages?.length || 0})
              {unreadCount > 0 && (
                <span className="ml-2 bg-red-500 text-white px-2 py-1 rounded-full text-sm">
                  {unreadCount} unread
                </span>
              )}
            </h2>
          </div>
          <div className="overflow-y-auto max-h-[calc(100vh-200px)]">
            {sortedMessages?.map((msg) => (
              <div
                key={msg._id}
                className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${selectedMessage?._id === msg._id ? 'bg-blue-50' : ''}`}
                onClick={() => {
                  setSelectedMessage(msg);
                  if (msg.status === 'unread') handleMarkAsRead(msg._id);
                }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-medium text-gray-900">{msg.subject.slice(0,20)}</h3>
                    <p className="text-sm text-gray-500 truncate">{msg.message.slice(0, 30)}.....</p>
                  </div>
                  <div className="flex space-x-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${getPriorityColor(msg.priority)}`}>{msg.priority}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(msg.status)}`}>{msg.status}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getCategoryColor(msg.category)}`}>{msg.category}</span>
                  </div>
                </div>
                <div className="mt-2 flex justify-between items-center text-sm text-gray-500">
                  <span>{msg.name}</span>
                  <span>{formatSafeDate(msg.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-lg shadow">
          {selectedMessage ? (
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedMessage.subject}</h2>
                  <div className="mt-2 flex items-center space-x-4">
                    <span className="text-gray-600">{selectedMessage.name}</span>
                    <span className="text-gray-500">{selectedMessage.email}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getPriorityColor(selectedMessage.priority)}`}>{selectedMessage.priority}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(selectedMessage.status)}`}>{selectedMessage.status}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getCategoryColor(selectedMessage.category)}`}>{selectedMessage.category}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button className="p-2 text-blue-500 hover:bg-blue-50 rounded-full" onClick={() => handleMarkAsRead(selectedMessage._id)}>
                    {selectedMessage.status === 'unread' ? <FaEnvelope /> : <FaEnvelopeOpen />}
                  </button>
                  <button className="p-2 text-red-500 hover:bg-red-50 rounded-full" onClick={() => handleDelete(selectedMessage._id)}>
                    <FaTrash />
                  </button>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-gray-700 whitespace-pre-wrap">{selectedMessage.message}</p>
              </div>

              {selectedMessage.replies && selectedMessage.replies.length > 0 && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold mb-2">Admin Replies</h3>
                  <div className="space-y-2">
                    {selectedMessage.replies.map((rep, idx) => (
                      <div key={idx} className="flex items-start space-x-2">
                        <div className="flex-shrink-0">
                          <FaReply className="text-indigo-500 mt-1" />
                        </div>
                        <div>
                          <div className="bg-indigo-50 rounded-lg px-3 py-2 text-sm text-gray-900">
                            {rep.message}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {rep.repliedBy?.username || 'Admin'} &middot; {formatSafeDate(rep.repliedAt)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Reply to Message</h3>
                <textarea
                  className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows="4"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply here..."
                />
                <button
                  className="mt-3 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center space-x-2"
                  onClick={() => handleReply(selectedMessage._id)}
                  disabled={!replyText.trim()}
                >
                  <FaReply />
                  <span>Send Reply</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              Select a message to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactMessage;
