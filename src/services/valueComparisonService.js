const DEFAULT_THRESHOLD_EUR = parseFloat(process.env.VALUE_DIFF_THRESHOLD_EUR || '5');

const getItemValue = (item) => {
  if (!item) return 0;
  const raw = item.valeurEchange != null ? item.valeurEchange : item.prix;
  return Number(raw || 0);
};

const calculateItemsValue = (items = []) => items.reduce((sum, item) => sum + getItemValue(item), 0);

const compareValues = (requestedValue, offeredValue, threshold = DEFAULT_THRESHOLD_EUR) => {
  const diff = Number(requestedValue || 0) - Number(offeredValue || 0);
  const absDiff = Math.abs(diff);
  const needsComplement = absDiff > threshold;
  let direction = 'even';
  if (diff > 0) direction = 'requester_pays_owner';
  if (diff < 0) direction = 'owner_pays_requester';

  return {
    requestedValue,
    offeredValue,
    diff,
    absDiff,
    threshold,
    needsComplement,
    suggestedComplement: needsComplement ? Math.round(absDiff * 100) / 100 : 0,
    direction
  };
};

module.exports = {
  DEFAULT_THRESHOLD_EUR,
  getItemValue,
  calculateItemsValue,
  compareValues
};
