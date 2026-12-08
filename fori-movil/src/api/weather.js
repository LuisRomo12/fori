// ============================================================
//  Third-Party API #1: Open-Meteo (Weather)
//  - Free, no API key required
//  - Used to: suggest seasonal flowers based on current weather
//  - Docs: https://open-meteo.com/en/docs
// ============================================================

// Default coordinates: Tijuana (adjust as needed)
const DEFAULT_LAT = 32.5149;
const DEFAULT_LON = -117.0382;

const WMO_CODES = {
  0: { label: 'Cielo despejado', emoji: '☀️', suggestion: 'girasoles y flores tropicales' },
  1: { label: 'Mayormente despejado', emoji: '🌤️', suggestion: 'rosas y tulipanes' },
  2: { label: 'Parcialmente nublado', emoji: '⛅', suggestion: 'lirios y orquídeas' },
  3: { label: 'Nublado', emoji: '☁️', suggestion: 'lavanda y flores de interior' },
  45: { label: 'Niebla', emoji: '🌫️', suggestion: 'flores de temporada húmeda' },
  51: { label: 'Llovizna', emoji: '🌦️', suggestion: 'anturios y helechos' },
  61: { label: 'Lluvia ligera', emoji: '🌧️', suggestion: 'orquídeas y flores de agua' },
  80: { label: 'Chubascos', emoji: '⛈️', suggestion: 'flores de interior y suculentas' },
  95: { label: 'Tormenta', emoji: '🌩️', suggestion: 'flores resistentes y cactus' },
};

/**
 * Fetches current weather for the given coordinates.
 * Returns weather data including WMO code, temperature, and flower suggestion.
 */
export const fetchCurrentWeather = async (lat = DEFAULT_LAT, lon = DEFAULT_LON) => {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Open-Meteo error: ${response.status}`);

    const data = await response.json();
    const { temperature, weathercode, windspeed } = data.current_weather;

    const wmoInfo = WMO_CODES[weathercode] || {
      label: 'Tiempo variable',
      emoji: '🌸',
      suggestion: 'cualquier flor de temporada',
    };

    return {
      temperature: Math.round(temperature),
      windspeed: Math.round(windspeed),
      weathercode,
      label: wmoInfo.label,
      emoji: wmoInfo.emoji,
      suggestion: wmoInfo.suggestion,
    };
  } catch (error) {
    console.warn('Open-Meteo API unavailable:', error.message);
    return null;
  }
};

