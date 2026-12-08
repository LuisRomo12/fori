// ============================================================
//  AddressFormScreen — Address management with postal code lookup
//  - Third-party API #2: Copomex (auto-fill from ZIP code)
//  - Loads and saves addresses via FastAPI backend
// ============================================================
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, ActivityIndicator, SafeAreaView,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import Colors from '../theme/colors';
import API_CONFIG from '../config/api';
import { useAuth } from '../context/AuthContext';
import { fetchAddressByPostalCode } from '../api/postalCode';

const TIPO_OPTIONS = ['residencial', 'trabajo', 'otro'];

export const AddressFormScreen = () => {
  const { userToken, logout } = useAuth();

  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lookingUpCP, setLookingUpCP] = useState(false);
  const [coloniaOptions, setColoniaOptions] = useState([]);

  // Form state
  const [form, setForm] = useState({
    calle: '',
    codigo_postal: '',
    estado: '',
    municipio: '',
    colonia: '',
    num_interior: '',
    indicaciones: '',
    nombre_contacto: '',
    telefono_contacto: '',
    tipo_domicilio: 'residencial',
    es_principal: false,
    sin_numero: false,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (userToken) loadAddresses();
  }, [userToken]);

  // ── CP Auto-lookup (Copomex API #2) ──────────────────────
  const handleCPChange = async (cp) => {
    setForm(prev => ({ ...prev, codigo_postal: cp, estado: '', municipio: '', colonia: '' }));
    setColoniaOptions([]);

    if (cp.length === 5) {
      setLookingUpCP(true);
      const data = await fetchAddressByPostalCode(cp);
      if (data) {
        setForm(prev => ({
          ...prev,
          estado: data.estado,
          municipio: data.municipio,
          colonia: data.colonias[0] || '',
        }));
        setColoniaOptions(data.colonias);
      }
      setLookingUpCP(false);
    }
  };

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/direcciones`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (!res.ok) throw new Error('Error cargando direcciones');
      const data = await res.json();
      setAddresses(data);
    } catch (e) {
      console.error('loadAddresses:', e.message);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.calle.trim()) newErrors.calle = 'La calle es requerida';
    if (!form.codigo_postal.trim() || form.codigo_postal.length !== 5)
      newErrors.codigo_postal = 'Ingresa un CP de 5 dígitos';
    if (!form.nombre_contacto.trim()) newErrors.nombre_contacto = 'El nombre de contacto es requerido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/direcciones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error guardando dirección');
      Alert.alert('✅ Dirección guardada', 'Tu nueva dirección ha sido registrada.');
      setShowForm(false);
      resetForm();
      loadAddresses();
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    Alert.alert('Eliminar dirección', '¿Deseas eliminar esta dirección?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/direcciones/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${userToken}` },
          });
          if (res.ok) {
            setAddresses(prev => prev.filter(a => a.id !== id));
          }
        },
      },
    ]);
  };

  const handleSetPrincipal = async (id) => {
    const res = await fetch(`${API_CONFIG.BASE_URL}/api/user/direcciones/${id}/principal`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    if (res.ok) {
      setAddresses(prev => prev.map(a => ({ ...a, es_principal: a.id === id })));
    }
  };

  const resetForm = () => {
    setForm({
      calle: '', codigo_postal: '', estado: '', municipio: '',
      colonia: '', num_interior: '', indicaciones: '',
      nombre_contacto: '', telefono_contacto: '',
      tipo_domicilio: 'residencial', es_principal: false, sin_numero: false,
    });
    setErrors({});
    setColoniaOptions([]);
  };

  const field = (label, key, props = {}) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, errors[key] && styles.inputError]}
        value={form[key]}
        onChangeText={v => {
          setForm(prev => ({ ...prev, [key]: v }));
          if (errors[key]) setErrors(prev => ({ ...prev, [key]: null }));
        }}
        placeholderTextColor={Colors.textMuted}
        {...props}
      />
      {errors[key] && <Text style={styles.errorText}>{errors[key]}</Text>}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>📦 Mis Direcciones</Text>
              <Text style={styles.subtitle}>Gestiona tus domicilios de entrega</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {!showForm && (
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => { resetForm(); setShowForm(true); }}
                >
                  <Text style={styles.addBtnText}>+ Nueva</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.addBtn, { backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: Colors.border }]}
                onPress={logout}
              >
                <Text style={[styles.addBtnText, { color: Colors.primaryDark }]}>Salir 🚪</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* API Badges */}
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            <View style={[styles.apiBadge, { backgroundColor: '#E8F0FE', borderColor: '#4285F4' }]}>
              <Text style={[styles.apiBadgeText, { color: '#1A73E8' }]}>🗺️ Google Maps API</Text>
            </View>
            <View style={styles.apiBadge}>
              <Text style={styles.apiBadgeText}>📮 Auto-llenado CP · Copomex API</Text>
            </View>
          </View>

          {/* Saved Addresses */}
          {loadingAddresses ? (
            <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
          ) : (
            addresses.map(addr => (
              <View key={addr.id} style={[styles.addrCard, addr.es_principal && styles.addrCardPrincipal]}>
                <View style={styles.addrRow}>
                  <View style={{ flex: 1 }}>
                    {addr.es_principal && (
                      <View style={styles.principalBadge}>
                        <Text style={styles.principalBadgeText}>⭐ Principal</Text>
                      </View>
                    )}
                    <Text style={styles.addrName}>{addr.nombre_contacto}</Text>
                    <Text style={styles.addrText}>{addr.calle}</Text>
                    <Text style={styles.addrText}>
                      {[addr.colonia, addr.municipio, addr.estado, addr.codigo_postal]
                        .filter(Boolean).join(', ')}
                    </Text>
                    {addr.telefono_contacto && (
                      <Text style={styles.addrText}>📞 {addr.telefono_contacto}</Text>
                    )}
                    <Text style={styles.addrType}>{addr.tipo_domicilio?.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={styles.addrActions}>
                  {!addr.es_principal && (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleSetPrincipal(addr.id)}
                    >
                      <Text style={styles.actionBtnText}>Marcar principal</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => handleDelete(addr.id)}
                  >
                    <Text style={[styles.actionBtnText, styles.deleteBtnText]}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          {addresses.length === 0 && !loadingAddresses && !showForm && (
            <View style={styles.emptyBox}>
              <Text style={{ fontSize: 48 }}>🏠</Text>
              <Text style={styles.emptyText}>Aún no tienes direcciones guardadas</Text>
            </View>
          )}

          {/* ── ADDRESS FORM ── */}
          {showForm && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Nueva Dirección</Text>

              {field('Nombre del contacto *', 'nombre_contacto', { placeholder: 'Ej. Juan García' })}
              {field('Teléfono', 'telefono_contacto', { placeholder: 'Ej. 664 123 4567', keyboardType: 'phone-pad' })}

              {/* Código Postal with auto-lookup */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Código Postal * <Text style={styles.labelApi}>(auto-relleno vía Copomex)</Text></Text>
                <View style={styles.cpRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }, errors.codigo_postal && styles.inputError]}
                    value={form.codigo_postal}
                    onChangeText={handleCPChange}
                    placeholder="5 dígitos"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                  {lookingUpCP && <ActivityIndicator color={Colors.primary} style={{ marginLeft: 10 }} />}
                </View>
                {errors.codigo_postal && <Text style={styles.errorText}>{errors.codigo_postal}</Text>}
              </View>

              {field('Estado', 'estado', { placeholder: 'Auto-relleno' })}
              {field('Municipio / Ciudad', 'municipio', { placeholder: 'Auto-relleno' })}

              {/* Colonia Picker */}
              {coloniaOptions.length > 0 ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Colonia</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                    {coloniaOptions.map((col, i) => (
                      <TouchableOpacity
                        key={i}
                        style={[styles.coloniaChip, form.colonia === col && styles.coloniaChipActive]}
                        onPress={() => setForm(prev => ({ ...prev, colonia: col }))}
                      >
                        <Text style={[styles.coloniaChipText, form.colonia === col && styles.coloniaChipTextActive]}>
                          {col}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : (
                field('Colonia', 'colonia', { placeholder: 'Colonia o fraccionamiento' })
              )}

              {/* Google Maps View */}
              <View style={styles.inputGroup}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={styles.label}>🗺️ Vista de Mapa (Google Maps API)</Text>
                  <Text style={{ fontSize: 10, color: '#1A73E8', fontWeight: '700' }}>Google Maps v3</Text>
                </View>
                <View style={styles.mapContainer}>
                  {Platform.OS === 'web' ? (
                    <iframe
                      title="Google Maps"
                      src={`https://maps.google.com/maps?q=${encodeURIComponent([form.calle, form.colonia, form.municipio, form.estado, 'Mexico'].filter(Boolean).join(', ') || 'Aguascalientes, Mexico')}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                      style={{ width: '100%', height: 160, border: 0, borderRadius: 12 }}
                      loading="lazy"
                    />
                  ) : (
                    <View style={styles.mapFallback}>
                      <Text style={{ fontSize: 32 }}>📍</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textPrimary, marginTop: 4 }}>
                        {form.calle ? `${form.calle}, ${form.municipio || ''}` : 'Ubicación seleccionada en el mapa'}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.mapHelper}>
                    📍 El mapa se actualiza automáticamente con la dirección que ingreses.
                  </Text>
                </View>
              </View>

              {field('Calle y número exterior *', 'calle', { placeholder: 'Ej. Av. Revolución 123' })}
              {field('Número interior', 'num_interior', { placeholder: 'Opcional' })}
              {field('Indicaciones adicionales', 'indicaciones', {
                placeholder: 'Ej. Casa azul con portón negro',
                multiline: true, style: [styles.input, { height: 72, textAlignVertical: 'top' }],
              })}

              {/* Tipo de Domicilio */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Tipo de domicilio</Text>
                <View style={styles.typeRow}>
                  {TIPO_OPTIONS.map(opt => (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.typeChip, form.tipo_domicilio === opt && styles.typeChipActive]}
                      onPress={() => setForm(prev => ({ ...prev, tipo_domicilio: opt }))}
                    >
                      <Text style={[styles.typeChipText, form.tipo_domicilio === opt && styles.typeChipTextActive]}>
                        {opt.charAt(0).toUpperCase() + opt.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Principal toggle */}
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setForm(prev => ({ ...prev, es_principal: !prev.es_principal }))}
              >
                <View style={[styles.checkbox, form.es_principal && styles.checkboxActive]}>
                  {form.es_principal && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.checkLabel}>Establecer como dirección principal</Text>
              </TouchableOpacity>

              {/* Actions */}
              <View style={styles.formActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => { setShowForm(false); resetForm(); }}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving
                    ? <ActivityIndicator color="#FFF" size="small" />
                    : <Text style={styles.saveBtnText}>Guardar Dirección</Text>
                  }
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: 16, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 10,
  },
  title: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  addBtn: {
    backgroundColor: Colors.primary, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  addBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  apiBadge: {
    backgroundColor: '#E3F2FD', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, marginBottom: 14, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: '#90CAF9',
  },
  apiBadgeText: { fontSize: 10, fontWeight: '700', color: '#1565C0' },
  addrCard: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: Colors.borderLight,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  addrCardPrincipal: { borderColor: Colors.primary, borderWidth: 1.5 },
  principalBadge: {
    alignSelf: 'flex-start', backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginBottom: 6,
  },
  principalBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.primaryDark },
  addrRow: { flexDirection: 'row' },
  addrName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 2 },
  addrText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  addrType: {
    marginTop: 4, fontSize: 10, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  addrActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  actionBtn: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
    borderWidth: 1, borderColor: Colors.border,
  },
  actionBtnText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  deleteBtn: { borderColor: Colors.error },
  deleteBtnText: { color: Colors.error },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: Colors.textSecondary, marginTop: 10 },
  formCard: {
    backgroundColor: '#FFF', borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: Colors.borderLight,
    shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3, marginTop: 8,
  },
  formTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, marginBottom: 16 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, marginBottom: 5 },
  labelApi: { fontWeight: '500', color: '#1565C0', fontSize: 10 },
  input: {
    backgroundColor: '#FFF', borderWidth: 1.2, borderColor: Colors.border,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 14, color: Colors.textPrimary,
  },
  inputError: { borderColor: Colors.error, backgroundColor: Colors.errorBackground },
  errorText: { fontSize: 11, color: Colors.error, marginTop: 3 },
  cpRow: { flexDirection: 'row', alignItems: 'center' },
  coloniaChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16,
    backgroundColor: '#FFF', borderWidth: 1, borderColor: Colors.border, marginRight: 8,
  },
  coloniaChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  coloniaChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  coloniaChipTextActive: { color: '#FFF' },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: '#FFF',
  },
  typeChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  typeChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  typeChipTextActive: { color: Colors.primaryDark, fontWeight: '700' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.8,
    borderColor: Colors.border, backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center',
  },
  checkboxActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkmark: { color: '#FFF', fontSize: 13, fontWeight: '900' },
  checkLabel: { flex: 1, fontSize: 13, color: Colors.textPrimary },
  formActions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 4 },
  cancelBtn: {
    paddingVertical: 11, paddingHorizontal: 18, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  cancelBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: 12,
    paddingVertical: 11, paddingHorizontal: 22,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  mapContainer: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#D2E3FC',
    backgroundColor: '#F8F9FA',
    marginBottom: 6,
  },
  mapFallback: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F0FE',
  },
  mapHelper: {
    fontSize: 10,
    color: Colors.textSecondary,
    padding: 6,
    textAlign: 'center',
  },
});

export default AddressFormScreen;

