// ============================================================
//  WeatherBanner Component
//  Displays current weather and flower suggestion (Open-Meteo)
// ============================================================
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { fetchCurrentWeather } from '../api/weather';
import Colors from '../theme/colors';

export const WeatherBanner = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentWeather().then(data => {
      setWeather(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.loadingText}>Obteniendo clima local...</Text>
      </View>
    );
  }

  if (!weather) return null;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.emoji}>{weather.emoji}</Text>
        <View style={styles.info}>
          <Text style={styles.condition}>
            {weather.label} · {weather.temperature}°C
          </Text>
          <Text style={styles.suggestion}>
            🌺 Sugerencia del día: <Text style={styles.bold}>{weather.suggestion}</Text>
          </Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Open-Meteo</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: '#F0D5A0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  emoji: {
    fontSize: 28,
  },
  info: {
    flex: 1,
  },
  condition: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  suggestion: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  bold: {
    fontWeight: '700',
    color: Colors.accent,
  },
  loadingText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginLeft: 8,
  },
  badge: {
    backgroundColor: '#FFF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F0D5A0',
  },
  badgeText: {
    fontSize: 8,
    color: Colors.accent,
    fontWeight: '700',
  },
});

export default WeatherBanner;

