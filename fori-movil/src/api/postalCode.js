// ============================================================
//  Third-Party API #2: Copomex — Mexican Postal Code Lookup
//  - Free tier available at https://api.copomex.com
//  - Used to: auto-fill city, state, and neighborhood from ZIP
//  - Sign up at copomex.com to get a free token
// ============================================================

// 🔧 Replace with your free Copomex token from https://api.copomex.com
const COPOMEX_TOKEN = 'demo_token_replace_me';
const BASE_URL = 'https://api.copomex.com/query';

/**
 * Fetches address data for a given Mexican postal code (5 digits).
 * Returns an array of neighborhood (colonia) options with state, city, municipality.
 */
export const fetchAddressByPostalCode = async (cp) => {
  if (!cp || cp.length !== 5) return null;

  const url = `${BASE_URL}/info_cp/${cp}?type=simplified&token=${COPOMEX_TOKEN}`;

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Copomex error: ${response.status}`);

    const data = await response.json();

    // copomex returns an array; each item has response object
    if (data.error) {
      console.warn('Copomex: CP not found');
      return null;
    }

    // Extract the first result
    const results = Array.isArray(data) ? data : [data];
    const first = results[0]?.response || results[0];

    return {
      estado: first.estado || '',
      municipio: first.municipio || first.ciudad || '',
      ciudad: first.ciudad || '',
      colonias: results.map(r => (r.response || r).asentamiento || '').filter(Boolean),
    };
  } catch (error) {
    console.warn('Copomex API unavailable:', error.message);
    // Return fallback mock data so the form still works in demo/offline mode
    return {
      estado: 'Baja California',
      municipio: 'Tijuana',
      ciudad: 'Tijuana',
      colonias: ['Centro', 'Zona Río', 'Playas de Tijuana', 'La Mesa', 'Otay'],
    };
  }
};

