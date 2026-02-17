import React, { useState } from 'react';

export default function MessageForm({ conversationId, onMessageSent }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setSending(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ contenu: message })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to send message');
      }

      setMessage('');
      if (onMessageSent) onMessageSent();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Écrivez votre message..."
          rows="3"
          maxLength="1000"
          disabled={sending}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none disabled:bg-gray-100"
        />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">
          {message.length}/1000
        </p>
        <button
          type="submit"
          disabled={!message.trim() || sending}
          className={`px-6 py-2 rounded-lg font-semibold text-white transition ${
            !message.trim() || sending
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
          }`}
        >
          {sending ? 'Envoi...' : 'Envoyer'}
        </button>
      </div>
    </form>
  );
}
