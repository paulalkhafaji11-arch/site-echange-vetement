const DEFAULT_STATUSES = [
  'proposed',
  'accepted',
  'paiement_en_attente',
  'paiement_effectue',
  'colis_envoye',
  'colis_recu',
  'completed',
  'cancelled',
  'litige'
];

// Allowed transitions map (from -> [to])
const ALLOWED_TRANSITIONS = {
  proposed: ['accepted', 'cancelled', 'litige'],
  accepted: ['paiement_en_attente', 'cancelled', 'litige'],
  paiement_en_attente: ['paiement_effectue', 'cancelled', 'litige'],
  paiement_effectue: ['colis_envoye', 'litige'],
  colis_envoye: ['colis_recu', 'litige'],
  colis_recu: ['completed', 'litige'],
  completed: [],
  cancelled: [],
  litige: ['cancelled', 'completed']
};

const isValidStatus = (s) => DEFAULT_STATUSES.includes(s);

const isValidTransition = (from, to) => {
  if (from === to) return false;
  // if from not known, allow setting to a known status
  if (!isValidStatus(to)) return false;
  if (!from) return true;
  const allowed = ALLOWED_TRANSITIONS[from];
  if (!allowed) return true; // be permissive if no mapping exists
  return allowed.includes(to);
};

module.exports = { DEFAULT_STATUSES, ALLOWED_TRANSITIONS, isValidStatus, isValidTransition };
