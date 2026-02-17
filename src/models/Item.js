const mongoose = require('mongoose');

const ALLOWED_SIZES = [
  'XXS',
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'XXXL',
  '34',
  '36',
  '38',
  '40',
  '42',
  '44',
  '46',
  '48',
  '50',
  'TU'
];

const itemSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    titre: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    marque: { type: String, required: true, trim: true, maxlength: 100 },
    categorie: { type: String, required: true, trim: true, maxlength: 100 },
    taille: {
      type: String,
      required: true,
      trim: true,
      enum: {
        values: ALLOWED_SIZES,
        message: `taille must be one of: ${ALLOWED_SIZES.join(', ')}`
      }
    },
    etat: {
      type: String,
      required: true,
      enum: {
        values: ['neuf', 'tres_bon_etat', 'bon_etat', 'correct'],
        message: 'etat must be one of: neuf, tres_bon_etat, bon_etat, correct'
      }
    },
    prix: {
      type: Number,
      required: true,
      min: {
        value: 0,
        message: 'prix must be greater than or equal to 0'
      }
    },
    valeurEchange: {
      type: Number,
      min: {
        value: 0,
        message: 'valeurEchange must be greater than or equal to 0'
      }
    },
    disponibleEchange: { type: Boolean, default: false },
    images: {
      type: [String],
      required: true,
      validate: {
        validator: function (v) {
          return v && v.length > 0;
        },
        message: 'At least 1 image is required'
      }
    },
    statut: {
      type: String,
      enum: {
        values: ['disponible', 'reserve', 'vendu', 'echange_en_cours'],
        message: 'statut must be one of: disponible, reserve, vendu, echange_en_cours'
      },
      default: 'disponible'
    },
    metadata: mongoose.Schema.Types.Mixed,
    location: {
      city: String,
      postcode: String,
      country: String
    },
    isPublished: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Text index for quick search across titre/description
itemSchema.index({ titre: 'text', description: 'text' });
// Indexes to support common filters
itemSchema.index({ marque: 1 });
itemSchema.index({ categorie: 1 });
itemSchema.index({ taille: 1 });
itemSchema.index({ etat: 1 });
itemSchema.index({ prix: 1 });
itemSchema.index({ statut: 1 });
itemSchema.index({ disponibleEchange: 1 });

module.exports = mongoose.model('Item', itemSchema);
