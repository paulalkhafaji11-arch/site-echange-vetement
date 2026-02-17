import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import ShipmentTracking from '../components/ShipmentTracking';
import ReviewForm from '../components/ReviewForm';

const statusColors = {
  pending: { bg: 'bg-yellow-50', text: 'text-yellow-800', label: 'En attente' },
  accepted: { bg: 'bg-blue-50', text: 'text-blue-800', label: 'Accepté' },
  refused: { bg: 'bg-red-50', text: 'text-red-800', label: 'Refusé' },
  shipped: { bg: 'bg-purple-50', text: 'text-purple-800', label: 'Envoyé' },
  shipped_by_both: { bg: 'bg-indigo-50', text: 'text-indigo-800', label: 'Envoyé par les deux' },
  completed: { bg: 'bg-green-50', text: 'text-green-800', label: 'Terminé' }
};

const escrowStatusColors = {
  none: { bg: 'bg-gray-50', text: 'text-gray-700' },
  blocked: { bg: 'bg-orange-50', text: 'text-orange-800' },
  released: { bg: 'bg-green-50', text: 'text-green-800' },
  disputed: { bg: 'bg-red-50', text: 'text-red-800' },
  refunded: { bg: 'bg-yellow-50', text: 'text-yellow-800' }
};

export default function ExchangeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exchange, setExchange] = useState(null);
  const [escrowStatus, setEscrowStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [shipments, setShipments] = useState([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [userReviewed, setUserReviewed] = useState(null);
  const [exchangeLogs, setExchangeLogs] = useState(null);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    fetchExchange();
    fetchCurrentUser();
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchShipments();
      fetchExchangeLogs();
    }
  }, [id]);

  const fetchCurrentUser = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch user:', err);
    }
  };

  const fetchExchange = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to fetch exchange');

      const data = await res.json();
      setExchange(data.data);
      setEscrowStatus(data.escrowStatus);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchShipments = async () => {
    try {
      setShipmentsLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/shipments`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setShipments(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch shipments:', err);
    } finally {
      setShipmentsLoading(false);
    }
  };

  const fetchExchangeLogs = async () => {
    try {
      setLogsLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setExchangeLogs(data.data || null);
      }
    } catch (err) {
      console.error('Failed to fetch exchange logs:', err);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleAccept = async () => {
    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/accept`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to accept exchange');

      const data = await res.json();
      setExchange(data.data);
      setEscrowStatus(data.escrowStatus);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefuse = async () => {
    const reason = prompt('Reason for refusal (optional):');
    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/refuse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      if (!res.ok) throw new Error('Failed to refuse exchange');

      const data = await res.json();
      setExchange(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReceipt = async () => {
    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/confirm-receipt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to confirm receipt');

      const data = await res.json();
      setExchange(data.data);
      setEscrowStatus(data.escrowStatus);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenDispute = async () => {
    if (!disputeReason.trim() || disputeReason.length < 10) {
      setError('Reason must be at least 10 characters');
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/exchanges/${id}/dispute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason: disputeReason })
      });

      if (!res.ok) throw new Error('Failed to open dispute');

      const data = await res.json();
      setExchange(data.data);
      setShowDisputeForm(false);
      setDisputeReason('');
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnRequest = async (shipmentId) => {
    const reason = prompt('Motif du retour (minimum 10 caractères):');
    if (!reason || reason.trim().length < 10) {
      setError('Le motif du retour doit contenir au moins 10 caractères');
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/shipments/${shipmentId}/return`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      if (!res.ok) throw new Error('Failed to create return shipment');

      const data = await res.json();
      // Refresh shipments list
      await fetchShipments();
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewSubmit = (review) => {
    // Close form and show success message
    setShowReviewForm(false);
    setUserReviewed(review.to);
    setError('');
    // Refresh exchange to update review count
    fetchExchange();
  };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 text-blue-600">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (error && !exchange) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        </div>
      </div>
    );
  }

  if (!exchange) return null;

  const isRequester = currentUser && exchange.requester._id === currentUser._id;
  const isOwner = currentUser && exchange.owner._id === currentUser._id;
  const colors = statusColors[exchange.status] || statusColors.pending;
  const escColors = escrowStatusColors[escrowStatus?.escrowStatus] || escrowStatusColors.none;
  const hasAnyShipment = (shipments || []).some((entry) => entry?.shipment);
  const hasTransit = (shipments || []).some((entry) => ['in_transit', 'out_for_delivery'].includes(entry?.shipment?.status));
  const hasDelivered = (shipments || []).some((entry) => entry?.shipment?.status === 'delivered');
  const bothDelivered = !!(exchange.shippingBy?.requester?.deliveredAt && exchange.shippingBy?.owner?.deliveredAt);
  const hasShipped = exchange.status === 'shipped' || exchange.status === 'shipped_by_both' || hasAnyShipment;

  const timelineSteps = [
    { label: 'Proposition envoyee', isDone: !!exchange.createdAt },
    { label: 'Acceptee', isDone: ['accepted', 'shipped', 'shipped_by_both', 'completed'].includes(exchange.status) },
    { label: 'Colis expedie', isDone: hasShipped },
    { label: 'En transit', isDone: hasTransit || hasDelivered || bothDelivered },
    { label: 'Recu', isDone: hasDelivered || bothDelivered },
    { label: 'Confirme', isDone: !!escrowStatus?.bothConfirmedReceipt },
    { label: 'Transaction terminee', isDone: exchange.status === 'completed' || escrowStatus?.escrowStatus === 'released' }
  ];
  const lastDoneIndex = timelineSteps.reduce((acc, step, index) => (step.isDone ? index : acc), -1);
  const progressPercent = Math.max(0, (lastDoneIndex / (timelineSteps.length - 1)) * 100);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-4xl mx-auto px-6 py-12">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className={`p-6 ${colors.bg} border-b`}>
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-semibold text-gray-900">Détails de l'échange</h1>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${colors.text}`}>
                {colors.label}
              </span>
            </div>
            <p className="text-sm text-gray-600">
              Créé le {new Date(exchange.createdAt).toLocaleDateString('fr-FR')}
            </p>
          </div>

          {/* Content */}
          <div className="p-6 space-y-8">
            {/* Timeline */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Timeline de l'echange</h2>
                <span className="text-xs text-gray-500">{Math.round(progressPercent)}%</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                {timelineSteps.map((step, index) => (
                  <div key={step.label} className="flex items-start gap-2">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-semibold ${
                        step.isDone ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div className="text-sm text-gray-800">
                      <span className={step.isDone ? 'font-semibold' : ''}>{step.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Value Comparison */}
            {exchange.metadata?.valueComparison && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm font-semibold text-blue-900 mb-3">Comparaison de valeur</p>
                <div className="grid grid-cols-3 gap-4 text-sm text-blue-800">
                  <div>
                    <p className="text-xs font-semibold text-gray-600">Demande</p>
                    <p className="text-lg font-bold">{exchange.metadata.valueComparison.requestedValue.toFixed(2)}€</p>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-xs font-semibold text-gray-600">Difference</p>
                    <p className={`text-lg font-bold ${exchange.metadata.valueComparison.diff > 0 ? 'text-red-600' : exchange.metadata.valueComparison.diff < 0 ? 'text-green-600' : 'text-gray-600'}`}>
                      {exchange.metadata.valueComparison.diff > 0 ? '+' : ''}{exchange.metadata.valueComparison.diff.toFixed(2)}€
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-600">Offre</p>
                    <p className="text-lg font-bold">{exchange.metadata.valueComparison.offeredValue.toFixed(2)}€</p>
                  </div>
                </div>
                {exchange.metadata.valueComparison.needsComplement && (
                  <p className="mt-3 text-xs text-blue-700">
                    💡 Suggestion: complément de {exchange.metadata.valueComparison.suggestedComplement.toFixed(2)}€ recommandé ({exchange.metadata.valueComparison.direction}).
                  </p>
                )}
              </div>
            )}

            {/* Participants */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border-l-4 border-blue-600 pl-4">
                <p className="text-xs font-semibold text-gray-600 uppercase mb-2">Demandeur</p>
                <p className="text-lg font-semibold text-gray-900">{exchange.requester.name}</p>
                <p className="text-sm text-gray-600">{exchange.requester.email}</p>
              </div>

              <div className="border-l-4 border-green-600 pl-4">
                <p className="text-xs font-semibold text-gray-600 uppercase mb-2">Propriétaire</p>
                <p className="text-lg font-semibold text-gray-900">{exchange.owner.name}</p>
                <p className="text-sm text-gray-600">{exchange.owner.email}</p>
              </div>
            </div>

            {/* Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Offered Items */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm font-semibold text-gray-900 mb-4">Articles proposés</p>
                <div className="space-y-3">
                  {exchange.itemsOffered?.map((item) => (
                    <div key={item._id} className="bg-white p-3 rounded flex items-start gap-3">
                      {item.images?.[0] && (
                        <img src={item.images[0]} alt={item.titre} className="w-12 h-12 object-cover rounded" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{item.titre}</p>
                        <p className="text-xs text-gray-600">{item.marque} • Taille {item.taille}</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{item.prix}€</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Requested Items */}
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm font-semibold text-gray-900 mb-4">En contrepartie</p>
                <div className="space-y-3">
                  {exchange.itemsRequested?.map((item) => (
                    <div key={item._id} className="bg-white p-3 rounded flex items-start gap-3">
                      {item.images?.[0] && (
                        <img src={item.images[0]} alt={item.titre} className="w-12 h-12 object-cover rounded" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{item.titre}</p>
                        <p className="text-xs text-gray-600">{item.marque} • Taille {item.taille}</p>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{item.prix}€</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Escrow & Payment */}
            {escrowStatus?.isPaymentRequired && (
              <div className={`p-4 rounded-lg border ${escColors.bg}`}>
                <div className="flex items-center justify-between mb-4">
                  <p className="font-semibold text-gray-900">Paiement sécurisé (Escrow)</p>
                  <span className={`px-3 py-1 rounded text-xs font-semibold ${escColors.text}`}>
                    {escrowStatus.escrowStatus.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Montant bloqué:</span>
                    <span className="font-semibold">{(escrowStatus.amount / 100).toFixed(2)}€</span>
                  </div>

                  {escrowStatus.escrowStatus === 'blocked' && (
                    <div className="bg-orange-100 border border-orange-300 rounded p-3 mt-3">
                      <p className="text-xs text-orange-800">
                        Les fonds sont bloqués et seront libérés dès que les deux parties confirmeront la réception.
                      </p>
                    </div>
                  )}

                  {/* Receipt Confirmations */}
                  {escrowStatus.escrowStatus === 'blocked' && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-semibold text-gray-700 uppercase">Confirmations de réception</p>
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full ${escrowStatus.requesterConfirmed ? 'bg-green-600' : 'bg-gray-300'}`} />
                        <span className="text-sm">{exchange.requester.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full ${escrowStatus.ownerConfirmed ? 'bg-green-600' : 'bg-gray-300'}`} />
                        <span className="text-sm">{exchange.owner.name}</span>
                      </div>
                    </div>
                  )}

                  {escrowStatus.escrowStatus === 'released' && (
                    <div className="bg-green-100 border border-green-300 rounded p-3 mt-3">
                      <p className="text-xs text-green-800">
                        ✓ Les fonds ont été libérés le {new Date(exchange.escrow?.releasedAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Dispute Info */}
            {exchange.dispute?.status !== 'none' && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="font-semibold text-red-900 mb-2">Litige ouvert</p>
                <p className="text-sm text-red-800 mb-2">{exchange.dispute.reason}</p>
                {exchange.dispute.status === 'open' && (
                  <p className="text-xs text-red-700">Ouvert le {new Date(exchange.dispute.openedAt).toLocaleDateString('fr-FR')}</p>
                )}
                {exchange.dispute.resolution && (
                  <p className="text-xs text-red-700 mt-2">
                    Résolution: <span className="font-semibold">{exchange.dispute.resolution}</span>
                  </p>
                )}
              </div>
            )}

            {/* Shipment Tracking */}
            {shipments && shipments.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Livraisons</h3>
                {shipments.map((shipmentData) => (
                  <ShipmentTracking
                    key={shipmentData.shipment._id}
                    shipment={shipmentData.shipment}
                    exchangeId={id}
                    onReturnRequest={handleReturnRequest}
                  />
                ))}
              </div>
            )}

            {/* Action History */}
            {exchangeLogs && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Historique des actions</h3>
                {logsLoading ? (
                  <p className="text-sm text-gray-600">Chargement...</p>
                ) : (
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    {(exchangeLogs.actionHistory || []).length === 0 && (exchangeLogs.logs || []).length === 0 && (
                      <p className="text-sm text-gray-600">Aucune action enregistrée.</p>
                    )}
                    {(exchangeLogs.actionHistory || []).map((entry, index) => (
                      <div key={`status-${index}`} className="text-sm text-gray-800">
                        <span className="font-semibold">Statut:</span> {entry.status} · {new Date(entry.at || entry.createdAt || Date.now()).toLocaleString('fr-FR')}
                      </div>
                    ))}
                    {(exchangeLogs.logs || []).map((log, index) => (
                      <div key={`log-${index}`} className="text-sm text-gray-800">
                        <span className="font-semibold">Action:</span> {log.message} · {new Date(log.at || Date.now()).toLocaleString('fr-FR')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Conversation Log */}
            {exchangeLogs && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Conversation liee a l'echange</h3>
                {logsLoading ? (
                  <p className="text-sm text-gray-600">Chargement...</p>
                ) : (
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                    {(exchangeLogs.messages || []).length === 0 ? (
                      <p className="text-sm text-gray-600">Aucun message pour cet echange.</p>
                    ) : (
                      exchangeLogs.messages.map((message) => (
                        <div key={message._id} className="text-sm text-gray-800">
                          <span className="font-semibold">{message.sender?.name || 'Utilisateur'}</span>: {message.contenu}
                          <span className="text-xs text-gray-500"> · {new Date(message.date).toLocaleString('fr-FR')}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Review Section */}
            {exchange.status === 'completed' && !showReviewForm && (
              <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Partager votre avis</h3>
                <p className="text-sm text-blue-700 mb-4">
                  Aidez-nous en évaluant votre expérience avec le participant à cet échange
                </p>
                <button
                  onClick={() => {
                    const otherUserId = isRequester ? exchange.owner._id : exchange.requester._id;
                    const otherUserName = isRequester ? exchange.owner.name : exchange.requester.name;
                    setShowReviewForm({ exchangeId: id, recipientId: otherUserId, recipientName: otherUserName });
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-sm"
                >
                  📝 Laisser un avis
                </button>
              </div>
            )}

            {userReviewed && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200 text-green-700 text-sm">
                ✓ Merci ! Votre avis a été publié avec succès.
              </div>
            )}

            {showReviewForm && (
              <div className="bg-white p-6 rounded-lg border border-blue-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Laisser un avis</h3>
                <ReviewForm
                  exchangeId={showReviewForm.exchangeId}
                  recipientId={showReviewForm.recipientId}
                  recipientName={showReviewForm.recipientName}
                  onSubmit={handleReviewSubmit}
                  onCancel={() => setShowReviewForm(false)}
                />
              </div>
            )}

            {/* Actions */}
            <div className="pt-6 border-t">
              <div className="space-y-3">
                {/* Pending Actions - For Owner */}
                {exchange.status === 'pending' && isOwner && (
                  <>
                    <button
                      onClick={handleAccept}
                      disabled={actionLoading}
                      className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition font-medium"
                    >
                      {actionLoading ? 'Traitement...' : 'Accepter l\'échange'}
                    </button>
                    <button
                      onClick={handleRefuse}
                      disabled={actionLoading}
                      className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 transition font-medium"
                    >
                      {actionLoading ? 'Traitement...' : 'Refuser'}
                    </button>
                  </>
                )}

                {/* Receipt Confirmation - When Shipped */}
                {(exchange.status === 'shipped' || exchange.status === 'shipped_by_both') && escrowStatus?.canConfirmReceipt && !escrowStatus?.bothConfirmedReceipt && (
                  <button
                    onClick={handleConfirmReceipt}
                    disabled={actionLoading || (isRequester && escrowStatus.requesterConfirmed) || (isOwner && escrowStatus.ownerConfirmed)}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-medium"
                  >
                    {actionLoading ? 'Traitement...' : 'Confirmer la réception des articles'}
                  </button>
                )}

                {/* Dispute */}
                {escrowStatus?.canOpenDispute && exchange.dispute?.status === 'none' && (
                  <>
                    {!showDisputeForm ? (
                      <button
                        onClick={() => setShowDisputeForm(true)}
                        className="w-full px-4 py-3 bg-red-100 text-red-900 rounded-lg hover:bg-red-200 transition font-medium text-sm"
                      >
                        Signaler un probleme
                      </button>
                    ) : (
                      <div className="bg-red-50 p-4 rounded-lg space-y-3">
                        <textarea
                          value={disputeReason}
                          onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder="Décrivez le motif du litige (minimum 10 caractères)..."
                          className="w-full px-3 py-2 border border-red-300 rounded-lg resize-none focus:ring-2 focus:ring-red-500 outline-none"
                          rows={4}
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={handleOpenDispute}
                            disabled={actionLoading || disputeReason.length < 10}
                            className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 transition text-sm"
                          >
                            {actionLoading ? 'Envoi...' : 'Envoyer le signalement'}
                          </button>
                          <button
                            onClick={() => {
                              setShowDisputeForm(false);
                              setDisputeReason('');
                            }}
                            className="flex-1 px-3 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 transition text-sm"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                <button
                  onClick={() => navigate('/exchanges')}
                  className="w-full px-4 py-3 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 transition font-medium"
                >
                  Retour aux échanges
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );

