const Joi = require('joi');

const listQuerySchema = Joi.object({
  q: Joi.string().max(200).optional(),
  marque: Joi.string().max(100).optional(),
  categorie: Joi.string().max(100).optional(),
  taille: Joi.string().max(50).optional(),
  etat: Joi.string().valid('neuf', 'tres_bon_etat', 'bon_etat', 'correct').optional(),
  statut: Joi.string().valid('disponible', 'reserve', 'vendu', 'echange_en_cours').optional(),
  disponibleEchange: Joi.boolean().optional(),
  minPrix: Joi.number().min(0).optional(),
  maxPrix: Joi.number().min(0).optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().pattern(/^[a-zA-Z0-9_]+:(asc|desc)$/).optional()
});

module.exports = { listQuerySchema };
