import React from 'react';
import { FiDroplet, FiRotateCcw } from 'react-icons/fi';
import { DEFAULT_THEME, THEME_FIELDS, THEME_PRESETS, readableOn } from '../../theme/theme';

const HEX = /^#[0-9a-fA-F]{6}$/;

// Editor de la paleta de la marca. Los cambios se ven en vivo en todo el
// panel (y en la tienda al guardar).
const BrandColorsCard = ({ theme, onChange }) => {
  const setColor = (key, value) => {
    let v = value.trim();
    if (v && !v.startsWith('#')) v = `#${v}`;
    onChange({ ...theme, [key]: v.toUpperCase() });
  };

  const safe = (key) => (HEX.test(theme[key] || '') ? theme[key] : DEFAULT_THEME[key]);

  return (
    <div className="card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <h2 style={styles.sectionTitle}>
          <FiDroplet size={18} />
          Colores de la Marca
        </h2>
        <button type="button" onClick={() => onChange({ ...DEFAULT_THEME })} style={styles.resetBtn}>
          <FiRotateCcw size={13} /> Restaurar originales
        </button>
      </div>
      <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '-8px 0 0 0' }}>
        Elegí los colores de tu marca. Vas a ver el cambio al instante en este panel; la tienda se actualiza al guardar.
      </p>

      {/* Paletas sugeridas */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {THEME_PRESETS.map((p) => (
          <button key={p.name} type="button" onClick={() => onChange({ ...p.theme })} style={styles.preset} title={`Usar paleta ${p.name}`}>
            <span style={{ display: 'flex' }}>
              {['background', 'primary', 'accent', 'alert'].map((k) => (
                <span key={k} style={{ ...styles.presetDot, backgroundColor: p.theme[k] }} />
              ))}
            </span>
            {p.name}
          </button>
        ))}
      </div>

      {/* Colores individuales */}
      <div style={styles.grid}>
        {THEME_FIELDS.map(({ key, label, help }) => {
          const valid = HEX.test(theme[key] || '');
          return (
            <div key={key} style={styles.colorRow}>
              <label style={styles.swatchWrap} title={`Elegir ${label.toLowerCase()}`}>
                <input
                  type="color"
                  value={safe(key).toLowerCase()}
                  onChange={(e) => setColor(key, e.target.value)}
                  style={styles.colorInput}
                  aria-label={label}
                />
                <span style={{ ...styles.swatch, backgroundColor: safe(key) }} />
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: 0 }}>
                <span style={styles.label}>{label}</span>
                <input
                  type="text"
                  className="input-field"
                  value={theme[key] || ''}
                  maxLength={7}
                  onChange={(e) => setColor(key, e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '12px', fontFamily: 'monospace', borderColor: valid ? undefined : 'var(--color-accent-alert)' }}
                />
                <span style={styles.hint}>{valid ? help : 'Usá formato #RRGGBB'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Vista previa */}
      <div style={{ ...styles.preview, backgroundColor: safe('background'), borderColor: safe('border') }}>
        <span style={{ fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: safe('textMuted') }}>
          Vista previa
        </span>
        <div style={{ ...styles.previewCard, backgroundColor: safe('surface'), borderColor: safe('border') }}>
          <div style={{ ...styles.previewImg, background: `linear-gradient(135deg, ${safe('surfaceSoft')}, ${safe('accent')})` }}>
            <span style={{ ...styles.previewBadge, backgroundColor: safe('alert') }}>-20%</span>
          </div>
          <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '18px', color: safe('primary') }}>Vestido Lino</strong>
            <span style={{ fontSize: '12px', color: safe('textMuted') }}>Colección Otoño</span>
            <span style={{ fontWeight: 700, color: safe('primary') }}>$ 48.000</span>
            <span style={{ ...styles.previewBtn, backgroundColor: safe('primary'), color: readableOn(safe('primary')) }}>
              Agregar al carrito
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  sectionTitle: { fontSize: '16px', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' },
  label: { fontSize: '13px', fontWeight: '600', color: 'var(--color-text-main)' },
  hint: { fontSize: '11px', color: 'var(--color-text-muted)' },
  resetBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600,
    color: 'var(--color-text-muted)', padding: '6px 12px', borderRadius: '999px', border: '1px solid var(--color-border)'
  },
  preset: {
    display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600,
    color: 'var(--color-text-main)', padding: '6px 12px 6px 8px', borderRadius: '999px',
    border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface)'
  },
  presetDot: { width: '14px', height: '14px', borderRadius: '50%', marginRight: '-4px', border: '1.5px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,0.08)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' },
  colorRow: { display: 'flex', gap: '12px', alignItems: 'flex-start' },
  swatchWrap: { position: 'relative', cursor: 'pointer', flexShrink: 0 },
  colorInput: { position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' },
  swatch: {
    display: 'block', width: '44px', height: '44px', borderRadius: '12px',
    border: '1px solid var(--color-border)', boxShadow: 'inset 0 -6px 12px rgba(0,0,0,0.08), 0 4px 10px rgba(0,0,0,0.06)'
  },
  preview: { padding: '20px', borderRadius: '16px', border: '1px solid', display: 'flex', flexDirection: 'column', gap: '12px' },
  previewCard: { width: '220px', borderRadius: '14px', border: '1px solid', overflow: 'hidden', boxShadow: '0 12px 28px rgba(0,0,0,0.08)' },
  previewImg: { height: '120px', position: 'relative' },
  previewBadge: { position: 'absolute', top: '10px', left: '10px', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '999px' },
  previewBtn: { marginTop: '8px', textAlign: 'center', fontSize: '12px', fontWeight: 600, padding: '9px', borderRadius: '10px' }
};

export default BrandColorsCard;
