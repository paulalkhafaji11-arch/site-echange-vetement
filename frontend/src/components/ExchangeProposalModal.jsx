import React, { useState, useEffect } from 'react';

export default function ExchangeProposalModal({ itemId, sellerId, onClose }) {
  const [userItems, setUserItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [moneyAmount, setMoneyAmount] = useState('');
  const [requestedItem, setRequestedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchUserItems();
  }, []);

  useEffect(() => {
    fetchRequestedItem();
  }, [itemId]);

  const fetchUserItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/items?proprietaire=me&disponibleEchange=true', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to fetch items');

      const { data } = await res.json();
      // Filter items that are available for exchange and not the item being looked at
      const availableItems = data.filter((item) => item.disponibleEchange && item._id !== itemId);
      setUserItems(availableItems);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRequestedItem = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/items/${itemId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });

      if (!res.ok) throw new Error('Failed to fetch item');

      const { data } = await res.json();
      setRequestedItem(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleItemSelection = (itemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const valueThreshold = 5;
  const getItemValue = (item) => Number(item?.valeurEchange ?? item?.prix ?? 0);
  const offeredTotal = selectedItems.reduce((sum, selectedId) => {
    const item = userItems.find((entry) => entry._id === selectedId);
    return sum + getItemValue(item);
  }, 0);
  const requestedValue = getItemValue(requestedItem);
  const valueDiff = requestedValue - offeredTotal;
  const absDiff = Math.abs(valueDiff);
  const needsComplement = absDiff > valueThreshold;
  const suggestedComplement = needsComplement ? absDiff : 0;
  const suggestionDirection = valueDiff > 0 ? 'payer' : valueDiff < 0 ? 'recevoir' : 'equilibre';

  const applySuggestion = () => {
    if (!suggestedComplement) return;
    setMoneyAmount(suggestedComplement.toFixed(2));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (selectedItems.length === 0) {
      setError('Sélectionnez au moins un article');
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      const body = {
        owner: sellerId,
        itemsRequested: [itemId],
        itemsOffered: selectedItems
      };

      // Add payment info if money amount is provided
      if (moneyAmount && parseFloat(moneyAmount) > 0) {
        body.payment = {
          amount: Math.round(parseFloat(moneyAmount) * 100), // Convert to cents
          currency: 'EUR',
          status: 'pending'
        };
      }

      const res = await fetch('/api/v1/exchanges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to propose exchange');
      }

      setSuccess('Proposition d\'échange envoyée !');
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-lg w-full mx-4 text-center">
          <div className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-700">Chargement de vos articles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Proposer un échange</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-96 overflow-y-auto">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">
              {success}
            </div>
          )}

          {/* Select Items */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">
              Sélectionnez vos articles <span className="text-red-500">*</span>
            </label>

            {userItems.length === 0 ? (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-800 text-sm">
                Vous n'avez aucun article disponible pour l'échange.
              </div>
            ) : (
              <div className="space-y-2">
                {userItems.map((item) => (
                  <label key={item._id} className="flex items-start p-3 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item._id)}
                      onChange={() => toggleItemSelection(item._id)}
                      className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded"
                    />
                    <div className="ml-3 flex-1">
                      <p className="font-medium text-gray-900">{item.titre}</p>
                      <p className="text-sm text-gray-600">{item.marque} • Taille {item.taille} • {item.prix}€</p>
                    </div>
                    {item.images && item.images[0] && (
                      <img src={item.images[0]} alt={item.titre} className="w-12 h-12 object-cover rounded ml-3" />
                    )}
                  </label>
                ))}
              </div>
            )}

            {selectedItems.length > 0 && (
              <p className="text-xs text-gray-600 mt-2">{selectedItems.length} article(s) sélectionné(s)</p>
            )}
          </div>

          {/* Value Comparison */}
          {requestedItem && selectedItems.length > 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
              <p className="font-semibold mb-1">Comparaison de valeur</p>
              <p>Valeur demandee: {requestedValue.toFixed(2)}€</p>
              <p>Valeur proposee: {offeredTotal.toFixed(2)}€</p>
              {needsComplement ? (
                <div className="mt-2">
                  <p className="font-semibold">
                    Difference: {absDiff.toFixed(2)}€ · Suggestion: {suggestedComplement.toFixed(2)}€
                    {suggestionDirection === 'payer' && ' a payer'}
                    {suggestionDirection === 'recevoir' && ' a recevoir'}
                  </p>
                  <button
                    type="button"
                    onClick={applySuggestion}
                    className="mt-2 px-3 py-1.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition text-xs"
                  >
                    Appliquer la suggestion
                  </button>
                </div>
              ) : (
                <p className="mt-2">Equilibre dans la marge ({valueThreshold}€).</p>
              )}
            </div>
          )}

          {/* Money Supplement */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Ajouter un complément d'argent (optionnel)
            </label>
            <div className="relative">
              <input
                type="number"
                value={moneyAmount}
                onChange={(e) => setMoneyAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                max="1000"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none pr-8"
              />
              <span className="absolute right-3 top-2.5 text-gray-600 font-medium">€</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">Montant que vous acceptez de payer/recevoir en plus</p>
          </div>

          {/* Summary */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-900 font-medium mb-2">Résumé</p>
            <div className="space-y-1 text-xs text-gray-600">
              <p>Articles proposés: {selectedItems.length}</p>
              {moneyAmount && parseFloat(moneyAmount) > 0 && (
                <p>Complément: {parseFloat(moneyAmount).toFixed(2)}€</p>
              )}
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t bg-gray-50">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg font-medium text-gray-900 hover:bg-gray-50 transition"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={selectedItems.length === 0 || submitting}
            className={`flex-1 px-4 py-2 rounded-lg font-medium text-white transition ${
              selectedItems.length === 0 || submitting
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
            }`}
          >
            {submitting ? 'Envoi...' : 'Proposer'}
          </button>
        </div>
      </div>
    </div>
  );
}
