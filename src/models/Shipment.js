const mongoose = require('mongoose');

const shipmentTrackingEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true }, // picked_up, in_transit, out_for_delivery, delivered, returned, exception
    timestamp: { type: Date, default: Date.now },
    location: {
      city: String,
      state: String,
      country: String,
      code: String
    },
    message: String,
    eventCode: String // e.g., PICKED_UP, IN_TRANSIT, etc.
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    // Reference to exchange
    exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', required: true, index: true },

    // Shipment sender/recipient
    from: {
      name: String,
      email: String,
      phone: String,
      address: {
        line1: { type: String, required: true },
        line2: String,
        city: { type: String, required: true },
        postcode: { type: String, required: true },
        country: { type: String, default: 'FR' }
      }
    },

    to: {
      name: String,
      email: String,
      phone: String,
      address: {
        line1: { type: String, required: true },
        line2: String,
        city: { type: String, required: true },
        postcode: { type: String, required: true },
        country: { type: String, default: 'FR' }
      }
    },

    // Shipment details
    carrier: {
      type: String,
      enum: ['la_poste', 'dhl', 'ups', 'fedex', 'colis_prive'],
      default: 'la_poste'
    },
    senderRole: {
      type: String,
      enum: ['requester', 'owner']
    },
    trackingNumber: { type: String, index: true },
    labelUrl: String, // URL to download shipping label
    labelFormat: { type: String, default: 'pdf' }, // pdf, png, zpl
    estimatedDelivery: Date,

    // Package details
    package: {
      weight: Number, // in grams
      width: Number, // in cm
      length: Number,
      height: Number,
      description: String, // Item descriptions
      value: Number, // in cents
      currency: { type: String, default: 'EUR' }
    },

    // Tracking status
    status: {
      type: String,
      enum: ['pending', 'label_created', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'returned', 'exception'],
      default: 'pending'
    },

    // Tracking events history
    trackingEvents: [shipmentTrackingEventSchema],

    // Current status message
    currentStatusMessage: String,
    lastUpdate: Date,

    // Insurance & options
    insured: { type: Boolean, default: false },
    insuranceAmount: Number,
    signatureRequired: { type: Boolean, default: false },
    containsElectronics: { type: Boolean, default: false },

    // Return information (if applicable)
    isReturn: { type: Boolean, default: false },
    returnReason: String,
    returnedAt: Date,

    // Exceptions / Issues
    hasException: { type: Boolean, default: false },
    exceptionReason: String,
    exceptionDetails: mongoose.Schema.Types.Mixed,

    // Metadata
    metadata: mongoose.Schema.Types.Mixed,

    createdAt: { type: Date, default: Date.now, index: true },
    updatedAt: { type: Date, default: Date.now },
    deliveredAt: Date
  },
  { timestamps: true }
);

// Index for efficient querying
shipmentSchema.index({ trackingNumber: 1, carrier: 1 });
shipmentSchema.index({ status: 1, createdAt: -1 });
shipmentSchema.index({ 'to.email': 1 });

// Update lastUpdate when tracking events are added
shipmentSchema.methods.addTrackingEvent = function (eventData) {
  this.trackingEvents.push(eventData);
  this.status = eventData.status;
  this.currentStatusMessage = eventData.message;
  this.lastUpdate = new Date();

  if (eventData.status === 'delivered') {
    this.deliveredAt = eventData.timestamp;
    this.status = 'delivered';
  }

  return this;
};

// Get human-readable status
shipmentSchema.methods.getStatusLabel = function () {
  const labels = {
    pending: 'En attente de création d\'étiquette',
    label_created: 'Étiquette créée',
    picked_up: 'Pris en charge par le transporteur',
    in_transit: 'En cours d\'acheminement',
    out_for_delivery: 'En cours de livraison',
    delivered: 'Livré',
    returned: 'Retourné',
    exception: 'Anomalie de livraison'
  };
  return labels[this.status] || this.status;
};

// Calculate days since shipment
shipmentSchema.methods.getDaysSinceShipped = function () {
  if (!this.trackingEvents.length) return 0;
  const firstEvent = this.trackingEvents[0];
  const now = new Date();
  return Math.floor((now - firstEvent.timestamp) / (1000 * 60 * 60 * 24));
};

module.exports = mongoose.model('Shipment', shipmentSchema);
