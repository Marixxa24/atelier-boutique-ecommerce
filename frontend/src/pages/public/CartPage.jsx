import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiShoppingBag, FiTrash2, FiPlus, FiMinus, FiArrowRight,
  FiArrowLeft, FiTruck, FiMapPin, FiUser, FiCheck,
  FiPackage, FiAlertCircle, FiShield, FiGift
} from 'react-icons/fi';
import useCartStore from '../../store/cartStore';
import useCustomerAuthStore from '../../store/customerAuthStore';
import useSettingsStore from '../../store/settingsStore';

const INTERIOR_PROVINCES = [
  'Córdoba', 'Santa Fe', 'Mendoza', 'Entre Ríos', 'Otras Provincias',
  'Tucumán', 'Salta', 'Misiones', 'Corrientes', 'Chaco', 'Santiago del Estero',
  'San Juan', 'Jujuy', 'Río Negro', 'Neuquén', 'Formosa', 'San Luis',
  'Catamarca', 'La Pampa', 'La Rioja', 'Chubut', 'Santa Cruz', 'Tierra del Fuego'
];

const PROVINCES = [
  'CABA', 'Buenos Aires', 'Córdoba', 'Santa Fe', 'Mendoza',
  'Entre Ríos', 'Tucumán', 'Salta', 'Misiones', 'Corrientes',
  'Chaco', 'Santiago del Estero', 'San Juan', 'Jujuy', 'Río Negro',
  'Neuquén', 'Formosa', 'San Luis', 'Catamarca', 'La Pampa',
  'La Rioja', 'Chubut', 'Santa Cruz', 'Tierra del Fuego'
];

const CartPage = () => {
  const navigate = useNavigate();
  const {
    items, updateQuantity, removeItem, clearCart,
    getSubtotal, getShippingCost, getMissingForFreeShipping,
    getMemberDiscount, openCheckout
  } = useCartStore();

  const { customer, openAuthModal } = useCustomerAuthStore();
  const isLoggedIn = !!customer;
  const loginDiscountUsed = customer?.loginDiscountUsed ?? false;
  const { freeShippingThreshold, flatShippingCost, loginDiscountPercent, transferDiscountPercent, address: storeAddress } = useSettingsStore();

  const [deliveryMethod, setDeliveryMethod] = useState('envio'); // 'envio' | 'retiro'
  const [address, setAddress] = useState({
    street: customer?.address?.street || '',
    number: customer?.address?.number || '',
    zipCode: customer?.address?.zipCode || '',
    city: customer?.address?.city || '',
    province: customer?.address?.province || 'Buenos Aires'
  });
  const [addressError, setAddressError] = useState('');

  // Sync address if customer logs in
  useEffect(() => {
    if (customer?.address) {
      setAddress({
        street: customer.address.street || '',
        number: customer.address.number || '',
        zipCode: customer.address.zipCode || '',
        city: customer.address.city || '',
        province: customer.address.province || 'Buenos Aires'
      });
    }
  }, [customer]);

  const subtotal = getSubtotal();
  const memberDiscount = getMemberDiscount(isLoggedIn, loginDiscountUsed);
  const shippingCost = deliveryMethod === 'retiro' ? 0 : getShippingCost();
  const missingForFree = getMissingForFreeShipping();
  const total = subtotal + shippingCost - memberDiscount;
  const progressPercent = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const isInterior = INTERIOR_PROVINCES.includes(address.province);

  const handleAddressChange = (e) => {
    setAddress((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setAddressError('');
  };

  const handleCheckout = () => {
    if (deliveryMethod === 'envio') {
      if (!address.street.trim() || !address.number.trim()) {
        setAddressError('Por favor completá la calle y altura antes de continuar.');
        return;
      }
      if (!address.city.trim() || !address.zipCode.trim()) {
        setAddressError('Por favor completá la ciudad y el código postal.');
        return;
      }
    }
    // Save delivery context to sessionStorage so GuestCheckoutModal picks it up
    sessionStorage.setItem('atelier_delivery', JSON.stringify({ deliveryMethod, address }));
    openCheckout();
  };

  if (items.length === 0) {
    return (
      <div style={styles.emptyPage}>
        <div style={styles.emptyIcon}>
          <FiShoppingBag size={52} />
        </div>
        <h1 style={styles.emptyTitle}>Tu bolsa está vacía</h1>
        <p style={styles.emptySubtitle}>
          Explorá nuestra colección y encontrá la pieza perfecta para tu estilo.
        </p>
        <Link to="/catalogo" className="btn-accent" style={{ marginTop: '8px', display: 'inline-flex', gap: '8px', alignItems: 'center', padding: '14px 28px' }}>
          <FiArrowLeft size={18} />
          Ir al Catálogo
        </Link>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Page Header */}
      <div style={styles.pageHeader}>
        <div className="container-wide" style={styles.pageHeaderInner}>
          <Link to="/catalogo" style={styles.backLink}>
            <FiArrowLeft size={16} />
            Seguir comprando
          </Link>
          <h1 style={styles.pageTitle}>
            <FiShoppingBag size={26} />
            Mi Bolsa de Compras
            <span style={styles.pageTitleCount}>({items.reduce((s, i) => s + i.quantity, 0)} artículos)</span>
          </h1>
        </div>
      </div>

      <div className="container-wide" style={styles.layout}>

        {/* ── LEFT COLUMN ─────────────────────────────── */}
        <div style={styles.leftCol}>

          {/* Login Nudge / Member Status */}
          <div style={isLoggedIn ? (loginDiscountUsed ? styles.memberCard : styles.memberCardNew) : styles.nudgeCard}>
            {isLoggedIn ? (
              loginDiscountUsed ? (
                // Ya usó el descuento antes
                <>
                  <div style={styles.memberIcon}>
                    <FiCheck size={20} style={{ color: 'var(--color-text-muted)' }} />
                  </div>
                  <div style={styles.nudgeBody}>
                    <strong style={{ fontSize: '14px' }}>
                      Hola, {customer.name?.split(' ')[0]}
                    </strong>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      Tu descuento de bienvenida ya fue aplicado en tu primer acceso. ¡Gracias por ser parte de Atelier!
                    </span>
                  </div>
                </>
              ) : (
                // Primera vez — descuento activo!
                <>
                  <div style={styles.memberIcon}>
                    <FiGift size={20} style={{ color: '#16a34a' }} />
                  </div>
                  <div style={styles.nudgeBody}>
                    <strong style={{ color: '#15803d', fontSize: '14px' }}>
                      ¡{loginDiscountPercent}% de descuento de bienvenida aplicado!
                    </strong>
                    <span style={{ fontSize: '12px', color: '#166534' }}>
                      Comprando como {customer.name} — tus compras quedan guardadas en tu historial.
                    </span>
                  </div>
                </>
              )
            ) : (
              <>
                <div style={styles.nudgeIcon}>
                  <FiUser size={20} style={{ color: 'var(--color-accent-secondary)' }} />
                </div>
                <div style={styles.nudgeBody}>
                  <strong style={{ fontSize: '14px' }}>¿Querés guardar el registro de tus compras?</strong>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    Iniciá sesión y obtené un <strong>{loginDiscountPercent}% de descuento</strong> en tu primera compra.
                    Podés seguir comprando sin cuenta si preferís.
                  </span>
                </div>
                <button
                  onClick={() => openAuthModal('login')}
                  className="btn-primary"
                  style={{ padding: '10px 18px', fontSize: '13px', whiteSpace: 'nowrap' }}
                  id="cart-page-login-btn"
                >
                  Iniciar Sesión
                </button>
              </>
            )}
          </div>

          {/* Items List */}
          <div style={styles.card}>
            <h2 style={styles.sectionTitle}>
              <FiPackage size={18} />
              Tus artículos
            </h2>
            <div style={styles.itemsList}>
              {items.map((item, idx) => (
                <div key={`${item.product}-${item.color}-${item.size}-${idx}`} style={styles.itemRow}>
                  <img
                    src={item.image || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=300&q=80'}
                    alt={item.name}
                    style={styles.itemImage}
                  />
                  <div style={styles.itemInfo}>
                    <div style={styles.itemTopRow}>
                      <h3 style={styles.itemName}>{item.name}</h3>
                      <button
                        onClick={() => removeItem(item.product, item.color, item.size)}
                        style={styles.removeBtn}
                        title="Eliminar"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                    <div style={styles.itemTags}>
                      <span style={styles.tag}>Color: {item.color}</span>
                      <span style={styles.tag}>Talle: {item.size}</span>
                    </div>
                    <div style={styles.itemBottomRow}>
                      <div style={styles.stepper}>
                        <button
                          style={styles.stepBtn}
                          onClick={() => updateQuantity(item.product, item.color, item.size, item.quantity - 1)}
                          aria-label="Menos"
                        >
                          <FiMinus size={13} />
                        </button>
                        <span style={styles.stepQty}>{item.quantity}</span>
                        <button
                          style={styles.stepBtn}
                          onClick={() => updateQuantity(item.product, item.color, item.size, item.quantity + 1)}
                          aria-label="Más"
                        >
                          <FiPlus size={13} />
                        </button>
                      </div>
                      <div style={styles.itemPriceCol}>
                        <span style={styles.itemUnitPrice}>${item.price.toLocaleString('es-AR')} c/u</span>
                        <span style={styles.itemTotal}>${(item.price * item.quantity).toLocaleString('es-AR')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={clearCart}
              style={styles.clearBtn}
            >
              <FiTrash2 size={14} />
              Vaciar bolsa
            </button>
          </div>

          {/* Delivery Method */}
          <div style={styles.card}>
            <h2 style={styles.sectionTitle}>
              <FiTruck size={18} />
              Método de Entrega
            </h2>

            <div style={styles.deliveryOptions}>
              {/* Envío a domicilio */}
              <label
                style={{ ...styles.deliveryCard, ...(deliveryMethod === 'envio' ? styles.deliveryCardActive : {}) }}
                htmlFor="delivery-envio"
              >
                <input
                  id="delivery-envio"
                  type="radio"
                  name="delivery"
                  value="envio"
                  checked={deliveryMethod === 'envio'}
                  onChange={() => setDeliveryMethod('envio')}
                  style={{ display: 'none' }}
                />
                <div style={styles.deliveryCardInner}>
                  <div style={styles.deliveryIcon}>
                    <FiTruck size={22} style={{ color: deliveryMethod === 'envio' ? 'var(--color-accent-secondary)' : 'var(--color-text-muted)' }} />
                  </div>
                  <div style={styles.deliveryInfo}>
                    <strong style={{ fontSize: '15px' }}>Envío a Domicilio</strong>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {subtotal >= 50000 ? '✨ ¡ENVÍO GRATIS!' : 'Costo fijo: $3.500 a todo el país'}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      Entrega estimada: 2–5 días hábiles
                    </span>
                  </div>
                  {deliveryMethod === 'envio' && (
                    <FiCheck size={18} style={{ color: 'var(--color-accent-secondary)', marginLeft: 'auto' }} />
                  )}
                </div>
              </label>

              {/* Retiro en local */}
              <label
                style={{ ...styles.deliveryCard, ...(deliveryMethod === 'retiro' ? styles.deliveryCardActive : {}) }}
                htmlFor="delivery-retiro"
              >
                <input
                  id="delivery-retiro"
                  type="radio"
                  name="delivery"
                  value="retiro"
                  checked={deliveryMethod === 'retiro'}
                  onChange={() => setDeliveryMethod('retiro')}
                  style={{ display: 'none' }}
                />
                <div style={styles.deliveryCardInner}>
                  <div style={styles.deliveryIcon}>
                    <FiMapPin size={22} style={{ color: deliveryMethod === 'retiro' ? 'var(--color-accent-sage)' : 'var(--color-text-muted)' }} />
                  </div>
                  <div style={styles.deliveryInfo}>
                    <strong style={{ fontSize: '15px' }}>Retiro en Boutique</strong>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      📍 {storeAddress} — Sin cargo
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      Lun–Sáb 10:00–20:00 • Coordinamos por WhatsApp
                    </span>
                  </div>
                  {deliveryMethod === 'retiro' && (
                    <FiCheck size={18} style={{ color: 'var(--color-accent-sage)', marginLeft: 'auto' }} />
                  )}
                </div>
              </label>
            </div>

            {/* Address form — solo si eligió envío */}
            {deliveryMethod === 'envio' && (
              <div style={styles.addressSection}>
                <h3 style={styles.subSectionTitle}>Dirección de entrega</h3>

                <div style={styles.formRow2}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Calle *</label>
                    <input
                      id="addr-street"
                      type="text"
                      name="street"
                      className="input-field"
                      placeholder="Av. Santa Fe"
                      value={address.street}
                      onChange={handleAddressChange}
                    />
                  </div>
                  <div style={{ ...styles.formGroup, maxWidth: '140px' }}>
                    <label style={styles.label}>Altura *</label>
                    <input
                      id="addr-number"
                      type="text"
                      name="number"
                      className="input-field"
                      placeholder="2140, 4°B"
                      value={address.number}
                      onChange={handleAddressChange}
                    />
                  </div>
                </div>

                <div style={styles.formRow3}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Cód. Postal *</label>
                    <input
                      id="addr-zip"
                      type="text"
                      name="zipCode"
                      className="input-field"
                      placeholder="1425"
                      value={address.zipCode}
                      onChange={handleAddressChange}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Ciudad / Localidad *</label>
                    <input
                      id="addr-city"
                      type="text"
                      name="city"
                      className="input-field"
                      placeholder="Palermo / CABA"
                      value={address.city}
                      onChange={handleAddressChange}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Provincia *</label>
                    <select
                      id="addr-province"
                      name="province"
                      className="input-field"
                      value={address.province}
                      onChange={handleAddressChange}
                    >
                      {PROVINCES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Aviso interior */}
                {isInterior && (
                  <div style={styles.interiorNotice}>
                    <span style={{ fontSize: '18px' }}>📦</span>
                    <span>
                      <strong>Envío al interior del país:</strong> Los envíos fuera de CABA y GBA pueden demorar{' '}
                      <strong>1 a 2 días hábiles adicionales</strong> según la distancia y operadora logística.
                      Te avisaremos por email cuando tu pedido sea despachado.
                    </span>
                  </div>
                )}

                {addressError && (
                  <div style={styles.addressError}>
                    <FiAlertCircle size={14} />
                    <span>{addressError}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN — Sticky Summary ───────────── */}
        <div style={styles.rightCol}>
          <div style={styles.summaryCard}>
            <h2 style={styles.summaryTitle}>Resumen de Compra</h2>

            {/* Free shipping bar */}
            <div style={styles.freeShipBar}>
              <div style={styles.freeShipText}>
                <FiTruck size={14} style={{ color: missingForFree === 0 ? '#16a34a' : 'var(--color-accent-alert)' }} />
                <span style={{ fontSize: '12px' }}>
                  {missingForFree === 0
                    ? <strong style={{ color: '#16a34a' }}>¡Tenés envío gratis!</strong>
                    : <>Faltán <strong>${missingForFree.toLocaleString('es-AR')}</strong> para envío gratis</>}
                </span>
              </div>
              <div style={styles.freeShipTrack}>
                <div style={{
                  ...styles.freeShipFill,
                  width: `${progressPercent}%`,
                  backgroundColor: missingForFree === 0 ? '#16a34a' : 'var(--color-accent-alert)'
                }} />
              </div>
            </div>

            {/* Breakdown */}
            <div style={styles.breakdown}>
              <div style={styles.breakRow}>
                <span>Subtotal</span>
                <span>${subtotal.toLocaleString('es-AR')}</span>
              </div>
              {memberDiscount > 0 && (
                <div style={{ ...styles.breakRow, color: '#16a34a', fontWeight: '600' }}>
                  <span>Descuento miembro (5%)</span>
                  <span>−${memberDiscount.toLocaleString('es-AR')}</span>
                </div>
              )}
              <div style={styles.breakRow}>
                <span>
                  {deliveryMethod === 'retiro' ? 'Retiro en boutique' : 'Envío a domicilio'}
                </span>
                <span style={{ color: shippingCost === 0 ? '#16a34a' : 'var(--color-text-main)', fontWeight: '600' }}>
                  {shippingCost === 0 ? '¡GRATIS!' : `$${shippingCost.toLocaleString('es-AR')}`}
                </span>
              </div>
              <div style={styles.totalRow}>
                <span>Total Final</span>
                <span style={styles.totalAmount}>${total.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <button
              id="btn-checkout-from-cart-page"
              onClick={handleCheckout}
              className="btn-accent"
              style={styles.checkoutBtn}
            >
              <span>Continuar al Pago</span>
              <FiArrowRight size={18} />
            </button>

            <p style={styles.secureNote}>
              <FiShield size={12} />
              Compra segura • Sin cuenta obligatoria • Stock verificado en tiempo real
            </p>

            {/* Policy reminders */}
            <div style={styles.policyList}>
              <div style={styles.policyItem}>
                <FiCheck size={12} style={{ color: '#16a34a', flexShrink: 0 }} />
                <span>Podés comprar como invitado sin registrarte</span>
              </div>
              <div style={styles.policyItem}>
                <FiCheck size={12} style={{ color: '#16a34a', flexShrink: 0 }} />
                <span>Recibirás comprobante por email</span>
              </div>
              <div style={styles.policyItem}>
                <FiCheck size={12} style={{ color: '#16a34a', flexShrink: 0 }} />
                <span>{transferDiscountPercent}% adicional pagando con transferencia</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

const styles = {
  page: {
    backgroundColor: 'var(--color-bg-base)',
    minHeight: '100vh',
    paddingBottom: '80px'
  },
  pageHeader: {
    backgroundColor: 'var(--color-surface)',
    borderBottom: '1px solid var(--color-surface-soft)',
    padding: '20px 0'
  },
  pageHeaderInner: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    flexWrap: 'wrap'
  },
  backLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    color: 'var(--color-text-muted)',
    fontWeight: '500',
    transition: 'color 0.2s ease'
  },
  pageTitle: {
    fontFamily: 'var(--font-serif)',
    fontSize: '28px',
    fontWeight: '600',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  pageTitleCount: {
    fontSize: '16px',
    fontWeight: '400',
    color: 'var(--color-text-muted)'
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: '1fr 380px',
    gap: '28px',
    marginTop: '32px',
    alignItems: 'start'
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  rightCol: {
    position: 'sticky',
    top: '120px'
  },
  card: {
    backgroundColor: 'var(--color-surface)',
    borderRadius: 'var(--radius-md)',
    padding: '24px',
    boxShadow: 'var(--shadow-sm)'
  },
  sectionTitle: {
    fontFamily: 'var(--font-serif)',
    fontSize: '20px',
    fontWeight: '600',
    margin: '0 0 20px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  subSectionTitle: {
    fontSize: '14px',
    fontWeight: '700',
    margin: '20px 0 14px 0',
    color: 'var(--color-text-main)'
  },
  // Nudge / Member banner
  nudgeCard: {
    backgroundColor: '#fef9f0',
    border: '1px solid #fde68a',
    borderRadius: 'var(--radius-md)',
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  memberCard: {
    backgroundColor: 'var(--color-surface-soft)',
    border: '1px solid color-mix(in srgb, var(--color-text-muted) 20%, transparent)',
    borderRadius: 'var(--radius-md)',
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  memberCardNew: {
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: 'var(--radius-md)',
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  nudgeIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#fff7ed',
    border: '1px solid #fed7aa',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  memberIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#dcfce7',
    border: '1px solid #86efac',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  nudgeBody: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  // Items
  itemsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0'
  },
  itemRow: {
    display: 'flex',
    gap: '16px',
    padding: '18px 0',
    borderBottom: '1px solid var(--color-surface-soft)'
  },
  itemImage: {
    width: '90px',
    height: '120px',
    objectFit: 'cover',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--color-surface-soft)',
    flexShrink: 0
  },
  itemInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between'
  },
  itemTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  itemName: {
    fontFamily: 'var(--font-serif)',
    fontSize: '18px',
    fontWeight: '600',
    margin: 0,
    lineHeight: 1.2
  },
  removeBtn: {
    color: 'var(--color-text-muted)',
    padding: '4px',
    cursor: 'pointer',
    transition: 'color 0.2s'
  },
  itemTags: { display: 'flex', gap: '6px', margin: '6px 0' },
  tag: {
    fontSize: '11px',
    color: 'var(--color-text-muted)',
    backgroundColor: 'var(--color-surface-soft)',
    padding: '2px 8px',
    borderRadius: '4px'
  },
  itemBottomRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  stepper: {
    display: 'inline-flex',
    alignItems: 'center',
    border: '1px solid color-mix(in srgb, var(--color-text-muted) 25%, transparent)',
    borderRadius: 'var(--radius-xs)'
  },
  stepBtn: {
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: 'var(--color-text-main)'
  },
  stepQty: {
    minWidth: '28px',
    textAlign: 'center',
    fontSize: '14px',
    fontWeight: '700'
  },
  itemPriceCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '2px'
  },
  itemUnitPrice: {
    fontSize: '11px',
    color: 'var(--color-text-muted)'
  },
  itemTotal: {
    fontSize: '17px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  clearBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '14px',
    fontSize: '12px',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    background: 'none',
    border: 'none',
    padding: '4px 0',
    transition: 'color 0.2s'
  },
  // Delivery
  deliveryOptions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  deliveryCard: {
    display: 'block',
    border: '2px solid var(--color-surface-soft)',
    borderRadius: 'var(--radius-sm)',
    padding: '16px',
    cursor: 'pointer',
    transition: 'border-color 0.2s, background-color 0.2s',
    backgroundColor: 'var(--color-bg-base)'
  },
  deliveryCardActive: {
    borderColor: 'var(--color-text-main)',
    backgroundColor: 'var(--color-surface)'
  },
  deliveryCardInner: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  deliveryIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    backgroundColor: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  deliveryInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  // Address form
  addressSection: {
    marginTop: '20px',
    paddingTop: '20px',
    borderTop: '1px solid var(--color-surface-soft)'
  },
  formRow2: {
    display: 'flex',
    gap: '12px',
    marginBottom: '12px'
  },
  formRow3: {
    display: 'grid',
    gridTemplateColumns: '1fr 1.5fr 1.5fr',
    gap: '12px',
    marginBottom: '12px'
  },
  formGroup: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--color-text-main)'
  },
  interiorNotice: {
    marginTop: '12px',
    padding: '12px 16px',
    backgroundColor: '#fffbeb',
    border: '1px solid #fde68a',
    borderRadius: 'var(--radius-xs)',
    fontSize: '12px',
    color: '#92400e',
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    lineHeight: 1.5
  },
  addressError: {
    marginTop: '10px',
    padding: '10px 14px',
    backgroundColor: '#fde8e8',
    color: '#c0392b',
    borderRadius: 'var(--radius-xs)',
    fontSize: '12px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  // Right summary
  summaryCard: {
    backgroundColor: 'var(--color-surface)',
    borderRadius: 'var(--radius-md)',
    padding: '24px',
    boxShadow: 'var(--shadow-md)'
  },
  summaryTitle: {
    fontFamily: 'var(--font-serif)',
    fontSize: '22px',
    fontWeight: '600',
    margin: '0 0 20px 0'
  },
  freeShipBar: {
    marginBottom: '20px'
  },
  freeShipText: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '8px'
  },
  freeShipTrack: {
    height: '6px',
    backgroundColor: 'color-mix(in srgb, var(--color-text-muted) 15%, transparent)',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  freeShipFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.4s ease'
  },
  breakdown: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginBottom: '20px'
  },
  breakRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    color: 'var(--color-text-muted)'
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--color-text-main)',
    paddingTop: '12px',
    borderTop: '1px solid var(--color-surface-soft)',
    marginTop: '4px'
  },
  totalAmount: {
    fontFamily: 'var(--font-sans)',
    fontSize: '22px',
    color: 'var(--color-text-main)'
  },
  checkoutBtn: {
    width: '100%',
    padding: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    fontSize: '15px',
    fontWeight: '700',
    marginBottom: '12px'
  },
  secureNote: {
    fontSize: '11px',
    textAlign: 'center',
    color: 'var(--color-text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    marginBottom: '16px'
  },
  policyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '14px',
    backgroundColor: 'var(--color-bg-base)',
    borderRadius: 'var(--radius-xs)'
  },
  policyItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    fontSize: '11px',
    color: 'var(--color-text-muted)',
    lineHeight: 1.4
  },
  // Empty state
  emptyPage: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    textAlign: 'center',
    padding: '40px 20px'
  },
  emptyIcon: {
    width: '96px',
    height: '96px',
    borderRadius: '50%',
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '24px',
    boxShadow: 'var(--shadow-sm)'
  },
  emptyTitle: {
    fontFamily: 'var(--font-serif)',
    fontSize: '32px',
    fontWeight: '600',
    margin: '0 0 10px'
  },
  emptySubtitle: {
    fontSize: '15px',
    color: 'var(--color-text-muted)',
    maxWidth: '380px',
    lineHeight: 1.6,
    margin: '0 0 24px'
  }
};

export default CartPage;
