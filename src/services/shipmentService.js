const fs = require('fs');
const path = require('path');
const Shipment = require('../models/Shipment');
const AppError = require('../utils/AppError');

const LABELS_DIR = path.join(__dirname, '..', '..', 'uploads', 'labels');

const ensureLabelsDir = () => {
  if (!fs.existsSync(LABELS_DIR)) {
    fs.mkdirSync(LABELS_DIR, { recursive: true });
  }
};

const escapePdfText = (value) => String(value || '').replace(/[()\\]/g, '\\$&');

const buildSimplePdf = (lines) => {
  const contentLines = lines.map((line, index) => {
    const y = 180 - index * 16;
    return `BT /F1 12 Tf 20 ${y} Td (${escapePdfText(line)}) Tj ET`;
  });
  const content = contentLines.join('\n');
  const objects = [];

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 220] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n');
  objects.push(`4 0 obj\n<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  let offset = 0;
  const parts = [];
  const offsets = [0];

  const header = '%PDF-1.4\n';
  parts.push(header);
  offset += header.length;

  objects.forEach((obj) => {
    offsets.push(offset);
    parts.push(obj);
    offset += obj.length;
  });

  const xrefOffset = offset;
  let xref = `xref\n0 ${offsets.length}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    const value = offsets[i].toString().padStart(10, '0');
    xref += `${value} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  parts.push(xref);
  parts.push(trailer);

  return Buffer.from(parts.join(''), 'ascii');
};

// Mock shipping provider integration
// In production, integrate with Shippo, La Poste API, DHL, etc.

class ShipmentService {
  /**
   * Generate shipping label for an exchange
   * @param {Object} shipmentData - Shipment information
   * @returns {Promise<Shipment>}
   */
  async generateLabel(shipmentData) {
    try {
      // Validate required fields
      if (!shipmentData.exchange || !shipmentData.from || !shipmentData.to) {
        throw new AppError('Shipment data incomplete', 400);
      }

      // Create shipment record
      const shipment = new Shipment({
        ...shipmentData,
        status: 'pending'
      });

      // Simulate label generation (mocked carrier API call)
      await this._generateMockedLabel(shipment);

      await shipment.save();
      return shipment.populate('exchange');
    } catch (error) {
      throw new AppError(`Failed to generate label: ${error.message}`, 500);
    }
  }

  /**
   * Mock label generation - simulates API call to shipping provider
   * In production: call real API (Shippo, La Poste SOCOLISSIMO, etc.)
   */
  async _generateMockedLabel(shipment) {
    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Generate mock tracking number based on carrier
    const trackingNumber = this._generateMockTrackingNumber(shipment.carrier);

    shipment.trackingNumber = trackingNumber;
    ensureLabelsDir();

    const fileName = `${trackingNumber}.pdf`;
    const filePath = path.join(LABELS_DIR, fileName);
    const labelPdf = buildSimplePdf([
      'Shipping Label',
      `Carrier: ${shipment.carrier}`,
      `Tracking: ${trackingNumber}`,
      `From: ${shipment.from?.name || ''}`,
      `To: ${shipment.to?.name || ''}`
    ]);

    fs.writeFileSync(filePath, labelPdf);

    shipment.labelUrl = `/uploads/labels/${fileName}`;
    shipment.status = 'label_created';
    shipment.lastUpdate = new Date();

    // Add initial tracking event
    shipment.trackingEvents.push({
      status: 'label_created',
      timestamp: new Date(),
      message: `Étiquette créée - Numéro de suivi: ${trackingNumber}`,
      eventCode: 'LABEL_CREATED',
      location: {
        city: shipment.from.address.city,
        country: shipment.from.address.country
      }
    });

    return shipment;
  }

  /**
   * Generate mock tracking number by carrier
   */
  _generateMockTrackingNumber(carrier) {
    const now = Date.now();
    const random = Math.floor(Math.random() * 1000000);
    const carrierPrefix = {
      la_poste: '3S',
      dhl: 'DHL',
      ups: 'Z',
      fedex: '794',
      colis_prive: 'CP'
    };

    const prefix = carrierPrefix[carrier] || 'PKG';
    return `${prefix}${now}${random}`.slice(0, 20);
  }

  /**
   * Update shipment tracking status
   * In production: called via webhook from shipping provider
   */
  async updateTracking(identifier, eventData) {
    try {
      let shipment = null;
      if (typeof identifier === 'string' && /^[a-f\d]{24}$/i.test(identifier)) {
        shipment = await Shipment.findById(identifier);
      }
      if (!shipment) {
        shipment = await Shipment.findOne({ trackingNumber: identifier });
      }

      if (!shipment) {
        throw new AppError('Shipment not found', 404);
      }

      // Add tracking event
      shipment.addTrackingEvent({
        status: eventData.status,
        timestamp: eventData.timestamp || new Date(),
        location: eventData.location,
        message: eventData.message,
        eventCode: eventData.eventCode
      });

      await shipment.save();
      return shipment;
    } catch (error) {
      throw new AppError(`Failed to update tracking: ${error.message}`, 500);
    }
  }

  /**
   * Simulate tracking updates (for testing)
   * Progressively updates shipment status through delivery stages
   */
  async simulateTracking(shipmentId) {
    try {
      const shipment = await Shipment.findById(shipmentId);

      if (!shipment) {
        throw new AppError('Shipment not found', 404);
      }

      const trackingStatuses = [
        { status: 'picked_up', delay: 2, message: 'Colis pris en charge' },
        { status: 'in_transit', delay: 5, message: 'En cours d\'acheminement' },
        { status: 'out_for_delivery', delay: 3, message: 'En cours de livraison' },
        { status: 'delivered', delay: 1, message: 'Livré avec succès' }
      ];

      // Start simulation (async, doesn't wait)
      this._progressTracking(shipment, trackingStatuses, 0);

      return shipment;
    } catch (error) {
      throw new AppError(`Failed to simulate tracking: ${error.message}`, 500);
    }
  }

  /**
   * Recursively progress through tracking statuses
   * @private
   */
  _progressTracking(shipment, statuses, index) {
    if (index >= statuses.length) {
      return; // Done
    }

    const current = statuses[index];
    const delayMs = current.delay * 24 * 60 * 60 * 1000; // Convert days to ms (for demo, could be seconds)

    setTimeout(async () => {
      try {
        const updated = await this.updateTracking(shipment.trackingNumber, {
          status: current.status,
          timestamp: new Date(),
          message: current.message,
          location: current.location || {
            city: 'In Transit',
            country: 'FR'
          }
        });

        console.log(`[Tracking Update] ${shipment.trackingNumber}: ${current.status}`);

        // Continue with next status
        this._progressTracking(updated, statuses, index + 1);
      } catch (error) {
        console.error(`Failed to update tracking: ${error.message}`);
      }
    }, delayMs);
  }

  /**
   * Get shipment details with tracking history
   */
  async getShipment(shipmentId) {
    try {
      const shipment = await Shipment.findById(shipmentId).populate('exchange');

      if (!shipment) {
        throw new AppError('Shipment not found', 404);
      }

      return shipment;
    } catch (error) {
      throw new AppError(`Failed to get shipment: ${error.message}`, 500);
    }
  }

  /**
   * Get shipments for an exchange
   */
  async getExchangeShipments(exchangeId) {
    try {
      const shipments = await Shipment.find({ exchange: exchangeId }).populate('exchange');
      return shipments;
    } catch (error) {
      throw new AppError(`Failed to get exchange shipments: ${error.message}`, 500);
    }
  }

  /**
   * Create return shipment
   */
  async createReturnShipment(originalShipmentId, returnReason) {
    try {
      const original = await Shipment.findById(originalShipmentId);

      if (!original) {
        throw new AppError('Original shipment not found', 404);
      }

      // Create return shipment with reversed addresses
      const returnShipment = new Shipment({
        exchange: original.exchange,
        from: original.to, // Return address
        to: original.from, // Original sender
        carrier: original.carrier,
        package: original.package,
        isReturn: true,
        returnReason,
        status: 'pending'
      });

      // Generate label for return
      await this._generateMockedLabel(returnShipment);

      await returnShipment.save();
      return returnShipment.populate('exchange');
    } catch (error) {
      throw new AppError(`Failed to create return shipment: ${error.message}`, 500);
    }
  }

  /**
   * Get tracking status summary
   */
  getStatusSummary(shipment) {
    const lastEvent = shipment.trackingEvents[shipment.trackingEvents.length - 1];

    return {
      trackingNumber: shipment.trackingNumber,
      carrier: shipment.carrier,
      status: shipment.status,
      statusLabel: shipment.getStatusLabel(),
      currentMessage: shipment.currentStatusMessage,
      lastUpdate: shipment.lastUpdate,
      estimatedDelivery: shipment.estimatedDelivery,
      deliveredAt: shipment.deliveredAt,
      daysSinceShipped: shipment.getDaysSinceShipped(),
      isDelivered: shipment.status === 'delivered',
      hasException: shipment.hasException,
      lastEvent: lastEvent ? {
        status: lastEvent.status,
        timestamp: lastEvent.timestamp,
        location: lastEvent.location,
        message: lastEvent.message
      } : null,
      labelUrl: shipment.labelUrl
    };
  }

  /**
   * Cancel shipment (if not yet shipped)
   */
  async cancelShipment(shipmentId, reason) {
    try {
      const shipment = await Shipment.findById(shipmentId);

      if (!shipment) {
        throw new AppError('Shipment not found', 404);
      }

      if (['picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(shipment.status)) {
        throw new AppError('Cannot cancel shipment that has already been picked up', 400);
      }

      shipment.status = 'exception';
      shipment.exceptionReason = 'Cancelled by user';
      shipment.exceptionDetails = { reason };

      await shipment.save();
      return shipment;
    } catch (error) {
      throw new AppError(`Failed to cancel shipment: ${error.message}`, 500);
    }
  }
}

// Export singleton
module.exports = new ShipmentService();
