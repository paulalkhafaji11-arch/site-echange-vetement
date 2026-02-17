import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function ConversationList() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/conversations', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to fetch conversations');

      const { data } = await res.json();
      setConversations(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin h-8 w-8 text-blue-600">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">{error}</div>;
  }

  if (!conversations || conversations.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-gray-600 font-medium">Aucune conversation</p>
        <p className="text-sm text-gray-500 mt-1">Démarrez une conversation pour échanger avec d'autres utilisateurs</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {conversations.map((conv) => (
        <Link
          key={conv._id}
          to={`/messages/${conv._id}`}
          className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition group"
        >
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 group-hover:text-blue-600">
                {conv.item?.titre || 'Article'}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {conv.participants?.length || 0} participants
              </p>
            </div>
            {conv.unreadCount > 0 && (
              <div className="ml-2 flex-shrink-0">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white text-xs font-semibold">
                  {conv.unreadCount}
                </span>
              </div>
            )}
          </div>

          {conv.lastMessage && (
            <div className="text-sm text-gray-600 truncate">
              <span className={conv.unreadCount > 0 ? 'font-semibold text-gray-900' : ''}>
                {conv.lastMessage.sender?.name}: {conv.lastMessage.contenu}
              </span>
            </div>
          )}

          <p className="text-xs text-gray-500 mt-2">
            {conv.lastActivity ? new Date(conv.lastActivity).toLocaleDateString('fr-FR') : 'Aucun message'}
          </p>
        </Link>
      ))}
    </div>
  );
}
