import React, { useState, useEffect } from 'react';
import { FiSave, FiCheck, FiLoader, FiPercent, FiTruck, FiPhone, FiMapPin, FiShoppingBag } from 'react-icons/fi';
import useAuthStore from '../../store/authStore';
import useSettingsStore from '../../store/settingsStore';
import BrandColorsCard from '../../components/admin/BrandColorsCard';
import { normalizeTheme } from '../../theme/theme';

const AdminSettings = () => {
  const token = useAuthStore((state) => state.admin?.token);
  const { fetchSettings, saveSettings, isLoaded, previewTheme, resetPreview } = useSettingsStore();
  const [theme, setTheme] = useState(() => normalizeTheme(useSettingsStore.getState().theme));

  const [form, setForm] = useState({
    storeName: '',
    whatsappNumber: '',
    freeShippingThreshold: '',
    flatShippingCost: '',
    transferDiscountPercent: '',
    loginDiscountPercent: '',
    address: ''
  });

  const [status, setStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  // Cargar valores actuales de la tienda al montar
  useEffect(() => {
    const loadSettings = async () => {
      await fetchSettings();
      const s = useSettingsStore.getState();
      setForm({
        storeName: s.storeName,
        whatsappNumber: s.whatsappNumber,
        freeShippingThreshold: String(s.freeShippingThreshold),
        flatShippingCost: String(s.flatShippingCost),
        transferDiscountPercent: String(s.transferDiscountPercent),
        loginDiscountPercent: String(s.loginDiscountPercent),
        address: s.address
      });
      setTheme(normalizeTheme(s.theme));
    };
    loadSettings();
    // Si se sale sin guardar, volver a los colores guardados
    return () => resetPreview();
  }, []);

  const handleThemeChange = (next) => {
    setTheme(next);
    previewTheme(next);
    setStatus('idle');
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setStatus('idle');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus('saving');
    setErrorMsg('');
    try {
      const invalid = Object.values(theme).some((v) => !/^#[0-9a-fA-F]{6}$/.test(v));
      if (invalid) throw new Error('Revisá los colores: usá formato #RRGGBB');
      await saveSettings({ ...form, theme }, token);
      setStatus('saved');
      setTimeout(() => setStatus('idle'), 3000);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'No se pudo guardar la configuración. Intentá de nuevo.');
    }
  };

  if (!isLoaded) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--color-text-muted)', padding: '40px 0' }}>
        <FiLoader size={20} style={{ animation: 'spin 1s linear infinite' }} />
        Cargando configuración de tienda...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', margin: 0 }}>Configuración de Tienda</h1>
        <p style={{ fontSize: '14px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
          Los cambios se guardan en la base de datos y se reflejan en la tienda pública de forma inmediata.
        </p>
      </div>

      {/* Feedback banner */}
      {status === 'saved' && (
        <div style={styles.bannerSuccess}>
          <FiCheck size={18} />
          <span>Configuración guardada. Los cambios ya están activos en la tienda.</span>
        </div>
      )}
      {status === 'error' && (
        <div style={styles.bannerError}>
          <span>⚠ {errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* Datos de la tienda */}
        <div className="card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={styles.sectionTitle}>
            <FiShoppingBag size={18} />
            Datos de la Tienda
          </h2>

          <div style={styles.field}>
            <label style={styles.label}>Nombre de Fantasía de la Tienda</label>
            <input type="text" name="storeName" className="input-field" value={form.storeName} onChange={handleChange} />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Dirección de la Boutique / Retiro</label>
            <input type="text" name="address" className="input-field" value={form.address} onChange={handleChange}
              placeholder="Av. Alvear 1750, Recoleta, Buenos Aires" />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Número de WhatsApp para Pedidos</label>
            <input type="text" name="whatsappNumber" className="input-field" value={form.whatsappNumber} onChange={handleChange}
              placeholder="+54 9 11 4455-6677" />
          </div>
        </div>

        {/* Colores de la marca */}
        <BrandColorsCard theme={theme} onChange={handleThemeChange} />

        {/* Logística de envíos */}
        <div className="card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={styles.sectionTitle}>
            <FiTruck size={18} />
            Logística de Envíos
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '-8px 0 0 0' }}>
            Estos valores se aplican automáticamente al carrito de compras y al checkout.
          </p>

          <div style={styles.row2}>
            <div style={styles.field}>
              <label style={styles.label}>Umbral de Envío Gratis ($ ARS)</label>
              <input type="number" name="freeShippingThreshold" className="input-field" value={form.freeShippingThreshold}
                onChange={handleChange} min="0" step="1000" />
              <span style={styles.hint}>Compras por encima de este monto no pagan envío</span>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Costo Fijo de Envío Estándar ($ ARS)</label>
              <input type="number" name="flatShippingCost" className="input-field" value={form.flatShippingCost}
                onChange={handleChange} min="0" step="100" />
              <span style={styles.hint}>Se aplica cuando no se alcanza el umbral gratuito</span>
            </div>
          </div>
        </div>

        {/* Descuentos y promociones */}
        <div className="card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={styles.sectionTitle}>
            <FiPercent size={18} />
            Descuentos y Promociones
          </h2>

          <div style={styles.row2}>
            <div style={styles.field}>
              <label style={styles.label}>Descuento por Transferencia (%)</label>
              <input type="number" name="transferDiscountPercent" className="input-field" value={form.transferDiscountPercent}
                onChange={handleChange} min="0" max="50" step="1" />
              <span style={styles.hint}>Se aplica al pagar por transferencia bancaria</span>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Descuento Bienvenida por Primer Login (%)</label>
              <input type="number" name="loginDiscountPercent" className="input-field" value={form.loginDiscountPercent}
                onChange={handleChange} min="0" max="30" step="1" />
              <span style={styles.hint}>Se aplica una única vez al primer inicio de sesión</span>
            </div>
          </div>

          {/* Preview en vivo */}
          <div style={styles.previewBox}>
            <strong style={{ fontSize: '12px', color: 'var(--color-text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Vista previa de configuración activa
            </strong>
            <div style={styles.previewGrid}>
              <div style={styles.previewItem}>
                <span style={styles.previewLabel}>Envío gratis desde</span>
                <span style={styles.previewValue}>${Number(form.freeShippingThreshold || 0).toLocaleString('es-AR')}</span>
              </div>
              <div style={styles.previewItem}>
                <span style={styles.previewLabel}>Costo envío</span>
                <span style={styles.previewValue}>${Number(form.flatShippingCost || 0).toLocaleString('es-AR')}</span>
              </div>
              <div style={styles.previewItem}>
                <span style={styles.previewLabel}>Dto. transferencia</span>
                <span style={styles.previewValue}>{form.transferDiscountPercent}%</span>
              </div>
              <div style={styles.previewItem}>
                <span style={styles.previewLabel}>Dto. bienvenida</span>
                <span style={styles.previewValue}>{form.loginDiscountPercent}%</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={status === 'saving'}
          style={{ padding: '16px 32px', alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}
        >
          {status === 'saving' ? (
            <>
              <FiLoader size={16} style={{ animation: 'spin 1s linear infinite' }} />
              Guardando...
            </>
          ) : status === 'saved' ? (
            <>
              <FiCheck size={16} />
              ¡Guardado!
            </>
          ) : (
            <>
              <FiSave size={16} />
              Guardar y Aplicar Cambios
            </>
          )}
        </button>
      </form>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

const styles = {
  sectionTitle: {
    fontSize: '16px',
    fontWeight: '700',
    margin: '0 0 4px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--color-text-main)'
  },
  hint: {
    fontSize: '11px',
    color: 'var(--color-text-muted)',
    marginTop: '2px'
  },
  row2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px'
  },
  previewBox: {
    padding: '16px',
    backgroundColor: 'var(--color-bg-base)',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    border: '1px solid color-mix(in srgb, var(--color-text-muted) 12%, transparent)'
  },
  previewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '12px'
  },
  previewItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  previewLabel: {
    fontSize: '11px',
    color: 'var(--color-text-muted)'
  },
  previewValue: {
    fontSize: '16px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  bannerSuccess: {
    backgroundColor: '#EDF7ED',
    color: '#1E4620',
    padding: '12px 20px',
    borderRadius: '8px',
    marginBottom: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: '600',
    fontSize: '13px'
  },
  bannerError: {
    backgroundColor: '#FDE8E8',
    color: '#c0392b',
    padding: '12px 20px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontWeight: '600',
    fontSize: '13px'
  }
};

export default AdminSettings;
