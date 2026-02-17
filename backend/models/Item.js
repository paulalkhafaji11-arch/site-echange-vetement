const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema(
  {
    // Basic Info
    title: {
      type: String,
      required: [true, 'Le titre est requis'],
      trim: true,
      minlength: [5, 'Le titre doit avoir au moins 5 caractères'],
      maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères'],
    },
    description: {
      type: String,
      required: [true, 'La description est requise'],
      minlength: [20, 'La description doit avoir au moins 20 caractères'],
      maxlength: [2000, 'La description ne peut pas dépasser 2000 caractères'],
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [50, 'La marque ne peut pas dépasser 50 caractères'],
    },
    price: {
      type: Number,
      required: [true, 'Le prix est requis'],
      min: [0, 'Le prix ne peut pas être négatif'],
    },
    estimatedValue: {
      type: Number,
      min: [0, 'La valeur estimée ne peut pas être négative'],
    },

    // Category & Condition
    category: {
      type: String,
      required: [true, 'La catégorie est requise'],
      enum: [
        'tops',
        'bottoms',
        'dresses',
        'jackets',
        'shoes',
        'accessories',
        'activewear',
        'other',
      ],
    },
    condition: {
      type: String,
      required: [true, 'L\'état est requis'],
      enum: ['excellent', 'good', 'fair', 'poor'],
    },
    size: {
      type: String,
      required: [true, 'La taille est requise'],
      enum: [
        'XS',
        'S',
        'M',
        'L',
        'XL',
        'XXL',
        'oneSize',
      ],
    },

    // Media
    images: [
      {
        type: String,
        default: null,
      },
    ],

    // Exchange Info
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isExchangeable: {
      type: Boolean,
      default: true,
    },
    tags: [String],

    // Visibility
    isActive: {
      type: Boolean,
      default: true,
    },
    isSold: {
      type: Boolean,
      default: false,
    },

    // Analytics
    viewCount: {
      type: Number,
      default: 0,
    },
    favoriteCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better query performance
ItemSchema.index({ owner: 1 });
ItemSchema.index({ category: 1 });
ItemSchema.index({ brand: 1 });
ItemSchema.index({ size: 1 });
ItemSchema.index({ isActive: 1, isSold: 1 });
ItemSchema.index({ createdAt: -1 });
ItemSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Item', ItemSchema);
