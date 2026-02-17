import React from 'react'

const STATUS_LABELS = {
  en_attente: { label: 'En attente', color: 'bg-yellow-100 text-yellow-800' },
  accepté: { label: 'Accepté', color: 'bg-green-100 text-green-800' },
  refusé: { label: 'Refusé', color: 'bg-red-100 text-red-800' },
  envoyé: { label: 'Envoyé', color: 'bg-blue-100 text-blue-800' },
  reçu: { label: 'Reçu', color: 'bg-indigo-100 text-indigo-800' }
}

export default function ExchangeItem({ exchange, onAction }) {
  const s = STATUS_LABELS[exchange.status] || { label: exchange.status, color: 'bg-gray-100 text-gray-800' }

  return (
    <div className="bg-white rounded-xl shadow p-4 flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-gray-50 rounded flex items-center justify-center text-gray-400">👗</div>
        <div>
          <div className="font-medium">{exchange.title}</div>
          <div className="text-sm text-gray-500">Avec {exchange.other.name} • {exchange.updatedAt}</div>
          <div className="mt-2 text-sm text-gray-600">Articles: {exchange.items.join(' • ')}</div>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${s.color}`}>{s.label}</div>

        <div className="flex items-center space-x-2">
          {exchange.status === 'en_attente' && (
            <>
              <button onClick={() => onAction(exchange.id, 'accepté')} className="px-3 py-1 bg-sage text-white rounded">Accepter</button>
              <button onClick={() => onAction(exchange.id, 'refusé')} className="px-3 py-1 border rounded">Refuser</button>
            </>
          )}

          {exchange.status === 'accepté' && (
            <button onClick={() => onAction(exchange.id, 'envoyé')} className="px-3 py-1 bg-beige rounded">Marquer comme envoyé</button>
          )}

          {exchange.status === 'envoyé' && (
            <button onClick={() => onAction(exchange.id, 'reçu')} className="px-3 py-1 bg-sage text-white rounded">Marquer comme reçu</button>
          )}
        </div>
      </div>
    </div>
  )
}
