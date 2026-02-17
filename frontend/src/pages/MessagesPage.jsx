import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ConversationList from '../components/ConversationList';
import ConversationThread from '../components/ConversationThread';
import MessageForm from '../components/MessageForm';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleMessageSent = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <Link to="/" className="text-blue-600 hover:text-blue-800 text-sm font-medium mb-4 inline-block">
            ← Retour à l'accueil
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Messages</h1>
          <p className="mt-2 text-gray-600">Communiquez avec les autres utilisateurs</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Conversations List */}
          <div className="lg:col-span-1 bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Conversations</h2>
            <ConversationList key={refreshKey} />
          </div>

          {/* Conversation Thread */}
          {conversationId ? (
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-lg shadow p-6 flex flex-col">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Conversation</h2>
                  <button
                    onClick={() => navigate('/messages')}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Messages */}
                <div className="flex-1 mb-6 border-t pt-6">
                  <ConversationThread key={refreshKey} conversationId={conversationId} />
                </div>

                {/* Message Form */}
                <div className="border-t pt-6">
                  <MessageForm conversationId={conversationId} onMessageSent={handleMessageSent} />
                </div>
              </div>
            </div>
          ) : (
            <div className="lg:col-span-2 bg-white rounded-lg shadow p-12 flex items-center justify-center">
              <div className="text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-gray-600 font-medium">Sélectionnez une conversation</p>
                <p className="text-sm text-gray-500 mt-1">Cliquez sur une conversation sur la gauche pour commencer</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
