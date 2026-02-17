import React, { useState, useEffect } from 'react'

// Helper function to format dates without date-fns
const formatDate = (date, format) => {
  const d = new Date(date)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')

  if (format === 'dd MMM yyyy') {
    const months = ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jui', 'aoû', 'sep', 'oct', 'nov', 'déc']
    return `${day} ${months[d.getMonth()]} ${year}`
  }
  if (format === 'dd MMM yyyy HH:mm') {
    const months = ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jui', 'aoû', 'sep', 'oct', 'nov', 'déc']
    return `${day} ${months[d.getMonth()]} ${year} ${hours}:${minutes}`
  }
  if (format === 'dd MMM HH:mm') {
    const months = ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jui', 'aoû', 'sep', 'oct', 'nov', 'déc']
    return `${day} ${months[d.getMonth()]} ${hours}:${minutes}`
  }
  return d.toLocaleDateString('fr-FR')
}

export default function ShipmentTracking({ shipment, exchangeId, onReturnRequest }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [shipmentData, setShipmentData] = useState(shipment)

  useEffect(() => {
    if (shipment) {
      setShipmentData(shipment)
    }
  }, [shipment])

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-gray-100 text-gray-800',
      label_created: 'bg-blue-100 text-blue-800',
      picked_up: 'bg-blue-100 text-blue-800',
      in_transit: 'bg-amber-100 text-amber-800',
      out_for_delivery: 'bg-violet-100 text-violet-800',
      delivered: 'bg-green-100 text-green-800',
      returned: 'bg-gray-100 text-gray-800',
      exception: 'bg-red-100 text-red-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      label_created: '🏷️',
      picked_up: '📦',
      in_transit: '🚚',
      out_for_delivery: '🚗',
      delivered: '✓',
      returned: '↩️',
      exception: '⚠️'
    }
    return icons[status] || '•'
  }

  const handleDownloadLabel = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/v1/shipments/${shipmentData._id}/label`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (res.ok) {
        const data = await res.json()
        // Open label in new window or trigger download
        window.open(data.data.labelUrl, '_blank')
      } else {
        setError('Failed to download label')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSimulateTracking = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/v1/shipments/${shipmentData._id}/simulate-tracking`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })

      if (res.ok) {
        const data = await res.json()
        setShipmentData(data.data.shipment)
        setError(null)
      } else {
        setError('Failed to start tracking simulation')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const trackingSummary = shipmentData?.trackingSummary || {}

  if (!shipmentData) {
    return null
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-gray-800">Suivi du colis</h3>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(shipmentData.status)}`}>
              {getStatusIcon(shipmentData.status)} {trackingSummary.statusLabel}
            </span>
          </div>
          {shipmentData.trackingNumber && (
            <p className="text-sm text-gray-600">
              <span className="font-medium">Numéro de suivi:</span> {shipmentData.trackingNumber}
            </p>
          )}
          {shipmentData.carrier && (
            <p className="text-sm text-gray-600">
              <span className="font-medium">Transporteur:</span> {shipmentData.carrier.toUpperCase()}
            </p>
          )}
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          {isExpanded ? '▼ Réduire' : '▶ Détails'}
        </button>
      </div>

      {/* Summary Info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 pb-4 border-b border-gray-200">
        {trackingSummary.estimatedDelivery && (
          <div className="text-sm">
            <p className="text-gray-500 text-xs mb-1">Livraison estimée</p>
            <p className="font-semibold text-gray-800">
              {formatDate(new Date(trackingSummary.estimatedDelivery), 'dd MMM yyyy')}
            </p>
          </div>
        )}
        {trackingSummary.deliveredAt && (
          <div className="text-sm">
            <p className="text-gray-500 text-xs mb-1">Livré le</p>
            <p className="font-semibold text-green-700">
              {formatDate(new Date(trackingSummary.deliveredAt), 'dd MMM yyyy HH:mm')}
            </p>
          </div>
        )}
        <div className="text-sm">
          <p className="text-gray-500 text-xs mb-1">Dernière mise à jour</p>
          <p className="font-semibold text-gray-800">
            {trackingSummary.lastUpdate
              ? formatDate(new Date(trackingSummary.lastUpdate), 'dd MMM HH:mm')
              : 'Pas encore mise à jour'}
          </p>
        </div>
        <div className="text-sm">
          <p className="text-gray-500 text-xs mb-1">Jours écoulés</p>
          <p className="font-semibold text-gray-800">{trackingSummary.daysSinceShipped || 0} jours</p>
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="space-y-6">
          {/* Timeline */}
          {shipmentData.trackingEvents && shipmentData.trackingEvents.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-4">Historique du suivi</h4>
              <div className="space-y-4">
                {shipmentData.trackingEvents.map((event, index) => (
                  <div key={index} className="flex gap-4">
                    {/* Timeline marker */}
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${getStatusColor(event.status)}`}>
                        {getStatusIcon(event.status)}
                      </div>
                      {index < shipmentData.trackingEvents.length - 1 && (
                        <div className="w-1 h-12 bg-gray-200 my-2"></div>
                      )}
                    </div>

                    {/* Event details */}
                    <div className="flex-1 pt-2 pb-4">
                      <p className="font-medium text-gray-800">{event.message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(new Date(event.timestamp), 'dd MMM yyyy HH:mm')}
                      </p>
                      {event.location && (
                        <p className="text-sm text-gray-600 mt-1">
                          📍 {event.location.city}
                          {event.location.state && `, ${event.location.state}`}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recipient and Sender Info */}
          <div className="grid md:grid-cols-2 gap-4">
            {shipmentData.from && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Expéditeur</p>
                <p className="font-medium text-gray-800">{shipmentData.from.name}</p>
                <p className="text-sm text-gray-600">{shipmentData.from.address.line1}</p>
                {shipmentData.from.address.line2 && (
                  <p className="text-sm text-gray-600">{shipmentData.from.address.line2}</p>
                )}
                <p className="text-sm text-gray-600">
                  {shipmentData.from.address.postcode} {shipmentData.from.address.city}
                </p>
              </div>
            )}

            {shipmentData.to && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Destinataire</p>
                <p className="font-medium text-gray-800">{shipmentData.to.name}</p>
                <p className="text-sm text-gray-600">{shipmentData.to.address.line1}</p>
                {shipmentData.to.address.line2 && (
                  <p className="text-sm text-gray-600">{shipmentData.to.address.line2}</p>
                )}
                <p className="text-sm text-gray-600">
                  {shipmentData.to.address.postcode} {shipmentData.to.address.city}
                </p>
              </div>
            )}
          </div>

          {/* Package Info */}
          {shipmentData.package && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-xs font-semibold text-blue-700 uppercase mb-2">Détails du colis</p>
              <div className="space-y-1 text-sm text-gray-700">
                {shipmentData.package.weight && (
                  <p>
                    <span className="font-medium">Poids:</span> {shipmentData.package.weight}g
                  </p>
                )}
                {shipmentData.package.description && (
                  <p>
                    <span className="font-medium">Description:</span> {shipmentData.package.description}
                  </p>
                )}
                {shipmentData.package.value && (
                  <p>
                    <span className="font-medium">Valeur:</span> {(shipmentData.package.value / 100).toFixed(2)}€
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Exception Info */}
          {shipmentData.hasException && (
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="text-sm font-semibold text-red-700">⚠️ Anomalie détectée</p>
              {shipmentData.exceptionReason && (
                <p className="text-sm text-red-600 mt-1">{shipmentData.exceptionReason}</p>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-4 border-t border-gray-200">
            {shipmentData.labelUrl && (
              <button
                onClick={handleDownloadLabel}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
              >
                📄 Télécharger l'étiquette
              </button>
            )}
            {!shipmentData.isReturn && !shipmentData.isDelivered && (
              <button
                onClick={() => onReturnRequest && onReturnRequest(shipmentData._id)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium text-sm"
              >
                ↩️ Retourner le colis
              </button>
            )}
            {process.env.NODE_ENV === 'development' && !shipmentData.isDelivered && (
              <button
                onClick={handleSimulateTracking}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 font-medium text-sm"
              >
                🧪 Simuler suivi
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
