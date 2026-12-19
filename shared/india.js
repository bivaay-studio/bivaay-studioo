// The 28 states and 8 union territories. A short fixed list, so a <select> can be used and nobody mistypes a state.
export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const plain = (s) => String(s ?? '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

const ALIASES = {
  'nct of delhi': 'Delhi',
  'delhi': 'Delhi',
  'orissa': 'Odisha',
  'pondicherry': 'Puducherry',
  'uttaranchal': 'Uttarakhand',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'jammu and kashmir': 'Jammu and Kashmir',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
};

const BY_NAME = new Map([...STATES.map((s) => [plain(s), s]), ...Object.entries(ALIASES)]);

/** Maps whatever a PIN lookup returns ("ORISSA", "Dadra & Nagar Haveli"...) to a name from STATES, or '' if unknown. */
export const canonState = (name) => BY_NAME.get(plain(name)) ?? '';

// First PIN digit -> the states that use it. Only used for a soft warning when no PIN lookup is available.
const ZONES = {
  1: ['Delhi', 'Haryana', 'Punjab', 'Himachal Pradesh', 'Jammu and Kashmir', 'Ladakh', 'Chandigarh'],
  2: ['Uttar Pradesh', 'Uttarakhand'],
  3: ['Rajasthan', 'Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'],
  4: ['Maharashtra', 'Goa', 'Madhya Pradesh', 'Chhattisgarh'],
  5: ['Andhra Pradesh', 'Telangana', 'Karnataka', 'Puducherry'],
  6: ['Kerala', 'Tamil Nadu', 'Puducherry', 'Lakshadweep'],
  7: ['West Bengal', 'Odisha', 'Assam', 'Arunachal Pradesh', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Tripura', 'Sikkim', 'Andaman and Nicobar Islands'],
  8: ['Bihar', 'Jharkhand'],
};

/** true/false when the first digit tells us something, null when it cannot say (e.g. army PINs starting with 9). */
export function stateFitsPin(state, pincode) {
  const zone = ZONES[String(pincode)[0]];
  return zone && state ? zone.includes(state) : null;
}
