import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const statusColors = {
  pending: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', label: 'En attente' },
  accepted: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', label: 'Accepté' },
  refused: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', label: 'Refusé' },
  shipped: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', label: 'Envoyé' },
  completed: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-800', label: 'Terminé' }
};

export default function ExchangeHistory({ userId }) {
  const navigate = useNavigate();
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, accepted, completed
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    fetchExchanges();
  }, [userId, filter]);

  const fetchExchanges = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const query = new URLSearchParams();
      if (filter !== 'all') {
        query.append('status', filter);
      }

      const res = await fetch(`/api/v1/exchanges?${query.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to fetch exchanges');

      const { data } = await res.json();
      setExchanges(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id) => {
    setActionLoading(id);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/accept`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to accept exchange');
      fetchExchanges();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefuse = async (id) => {
    setActionLoading(id);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/refuse`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to refuse exchange');
      fetchExchanges();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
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
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
        {error}
      </div>
    );
  }

  if (!exchanges || exchanges.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-gray-600 font-medium">Aucun échange</p>
        <p className="text-sm text-gray-500 mt-1">Vous n'avez encore aucun historique d'échange</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'accepted', 'shipped', 'completed'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {status === 'all' ? 'Tous' : statusColors[status]?.label || status}
          </button>
        ))}
      </div>

      {/* Exchanges List */}
      <div className="space-y-3">
        {exchanges.map((exchange) => {
          const colors = statusColors[exchange.status] || statusColors.pending;
          const isRequester = exchange.requester._id === userId || exchange.requester === userId;

          return (
            <div key={exchange._id} className={`p-4 border-2 rounded-lg ${colors.bg} ${colors.border}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">
                      {isRequester ? 'Tu proposes' : 'Tu reçois'} un échange
                    </h3>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${colors.text}`}>
                      {colors.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    avec {isRequester ? exchange.owner?.name : exchange.requester?.name}
                  </p>
                </div>
                <p className="text-xs text-gray-500">
                  {new Date(exchange.createdAt).toLocaleDateString('fr-FR')}
                </p>
              </div>

              {/* Items */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                {/* Proposed Items */}
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-2 uppercase">
                    {isRequester ? 'Tu proposes' : 'Il/Elle propose'}
                  </p>
                  <div className="space-y-2">
                    {exchange.itemsOffered?.map((item) => (
                      <div key={item._id} className="flex items-center gap-2 text-sm">
                        {item.images && item.images[0] && (
                          <img src={item.images[0]} alt={item.titre} className="w-8 h-8 object-cover rounded" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 truncate">{item.titre}</p>
                          <p className="text-xs text-gray-600">{item.prix}€</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Requested Items */}
                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-2 uppercase">
                    {isRequester ? 'En échange de' : 'En échange de'}
                  </p>
                  <div className="space-y-2">
                    {exchange.itemsRequested?.map((item) => (
                      <div key={item._id} className="flex items-center gap-2 text-sm">
                        {item.images && item.images[0] && (
                          <img src={item.images[0]} alt={item.titre} className="w-8 h-8 object-cover rounded" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 truncate">{item.titre}</p>
                          <p className="text-xs text-gray-600">{item.prix}€</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Payment Info */}
              {exchange.payment && exchange.payment.amount > 0 && (
                <div className="p-2 bg-white/50 rounded text-sm mb-3">
                  <p className="text-gray-900">
                    <span className="font-medium">Complément d'argent:</span>{' '}
                    {(exchange.payment.amount / 100).toFixed(2)}€
                    {exchange.payment.status === 'blocked' && (
                      <span className="ml-2 text-orange-600 font-medium">⏸ Bloqué</span>
                    )}
                    {exchange.payment.status === 'released' && (
                      <span className="ml-2 text-green-600 font-medium">✓ Libéré</span>
                    )}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 text-xs flex-wrap">
                {exchange.status === 'pending' && !isRequester && (
                  <>
                    <button 
                      onClick={() => handleAccept(exchange._id)}
                      disabled={actionLoading === exchange._id}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 transition"
                    >
                      {actionLoading === exchange._id ? '...' : 'Accepter'}
                    </button>
                    <button 
                      onClick={() => handleRefuse(exchange._id)}
                      disabled={actionLoading === exchange._id}
                      className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:bg-gray-400 transition"
                    >
                      {actionLoading === exchange._id ? '...' : 'Refuser'}
                    </button>
                  </>
                )}
                <button 
                  onClick={() => navigate(`/exchanges/${exchange._id}`)}
                  className="px-3 py-1 border border-gray-400 text-gray-700 rounded hover:bg-gray-100 transition"
                >
                  Détails
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
