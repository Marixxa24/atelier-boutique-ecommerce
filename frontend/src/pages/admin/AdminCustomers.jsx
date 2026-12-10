import React, { useState, useEffect } from 'react';
import useAuthStore from '../../store/authStore';
import {
  FiUsers, FiMail, FiPhone, FiShoppingBag, FiSearch,
  FiFilter, FiRefreshCw, FiGift, FiClock, FiCheckCircle, FiXCircle
} from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { API_BASE } from '../../config/api';


const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(new Date(dateStr));
  } catch { return '—'; }
};

const formatDateShort = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit', month: 'short', year: 'numeric'
    }).format(new Date(dateStr));
  } catch { return '—'; }
};

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState({ total: 0, verified: 0, google: 0, withOrders: 0, discountUsed: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('todos'); // todos | google | email
  const [filterStatus, setFilterStatus] = useState('todos'); // todos | verified | unverified
  const [filterDiscount, setFilterDiscount] = useState('todos'); // todos | used | unused
  const [expandedRow, setExpandedRow] = useState(null);

  const token = useAuthStore((state) => state.admin?.token);

  useEffect(() => {
    fetchCustomersData();
  }, []);

  const fetchCustomersData = async () => {
    try {
      setIsLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      let registeredList = [];
      try {
        const custRes = await fetch(`${API_BASE}/customers`, { headers });
        if (custRes.ok) registeredList = await custRes.json();
      } catch (e) {}

      let ordersList = [];
      try {
        const ordRes = await fetch(`${API_BASE}/orders`, { headers });
        if (ordRes.ok) ordersList = await ordRes.json();
      } catch (e) {}

      const customerMap = new Map();

      registeredList.forEach((c) => {
        customerMap.set(c.email.toLowerCase(), {
          _id: c._id,
          name: c.name,
          email: c.email,
          phone: c.phone || '',
          dni: c.dni || '',
          isGoogle: Boolean(c.googleId),
          isVerified: Boolean(c.isVerified),
          loginDiscountUsed: Boolean(c.loginDiscountUsed),
          ordersCount: c.ordersCount || 0,
          totalSpent: c.totalSpent || 0,
          city: c.address?.city || '',
          province: c.address?.province || '',
          createdAt: c.createdAt,
          lastLogin: c.lastLogin,
          source: 'registered'
        });
      });

      ordersList.forEach((o) => {
        if (!o.customer?.email) return;
        const key = o.customer.email.toLowerCase();
        if (customerMap.has(key)) {
          const item = customerMap.get(key);
          item.ordersCount = Math.max(item.ordersCount, 1);
          item.totalSpent += (o.total || 0);
          if (o.customer.phone && !item.phone) item.phone = o.customer.phone;
          if (o.customer.address?.city && !item.city) item.city = o.customer.address.city;
        } else {
          customerMap.set(key, {
            _id: o._id,
            name: o.customer.name,
            email: o.customer.email,
            phone: o.customer.phone || '',
            dni: o.customer.dni || '',
            isGoogle: false,
            isVerified: false,
            loginDiscountUsed: false,
            ordersCount: 1,
            totalSpent: o.total || 0,
            city: o.customer.address?.city || '',
            province: o.customer.address?.province || '',
            createdAt: o.createdAt,
            lastLogin: null,
            source: 'order'
          });
        }
      });

      const finalArray = Array.from(customerMap.values()).sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setCustomers(finalArray);

      setStats({
        total: finalArray.length,
        verified: finalArray.filter(c => c.isVerified).length,
        google: finalArray.filter(c => c.isGoogle).length,
        withOrders: finalArray.filter(c => c.ordersCount > 0).length,
        discountUsed: finalArray.filter(c => c.loginDiscountUsed).length
      });
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Filtros
  const filtered = customers.filter((c) => {
    const matchSearch = !searchTerm ||
      c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone?.includes(searchTerm);

    const matchType = filterType === 'todos' ||
      (filterType === 'google' && c.isGoogle) ||
      (filterType === 'email' && !c.isGoogle);

    const matchStatus = filterStatus === 'todos' ||
      (filterStatus === 'verified' && c.isVerified) ||
      (filterStatus === 'unverified' && !c.isVerified);

    const matchDiscount = filterDiscount === 'todos' ||
      (filterDiscount === 'used' && c.loginDiscountUsed) ||
      (filterDiscount === 'unused' && !c.loginDiscountUsed);

    return matchSearch && matchType && matchStatus && matchDiscount;
  });

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '32px', margin: 0 }}>Usuarios & Cartera de Clientes</h1>
          <p style={{ fontSize: '14px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
            Cuentas registradas, acceso verificado y estado del descuento de bienvenida.
          </p>
        </div>
        <button
          onClick={fetchCustomersData}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--color-text-muted)', cursor: 'pointer', padding: '8px 14px', border: '1px solid var(--color-surface-soft)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-surface)' }}
        >
          <FiRefreshCw size={14} />
          Actualizar
        </button>
      </div>

      {/* KPI Cards */}
      <div style={styles.kpiGrid}>
        <div style={styles.kpiCard}>
          <div style={styles.kpiIconWrapper}>
            <FiUsers size={22} style={{ color: 'var(--color-text-main)' }} />
          </div>
          <div>
            <span style={styles.kpiLabel}>Total en Base de Datos</span>
            <strong style={styles.kpiValue}>{stats.total}</strong>
          </div>
        </div>

        <div style={styles.kpiCard}>
          <div style={{ ...styles.kpiIconWrapper, backgroundColor: '#EDF7ED', color: '#16a34a' }}>
            <FiCheckCircle size={22} />
          </div>
          <div>
            <span style={styles.kpiLabel}>Cuentas Verificadas</span>
            <strong style={{ ...styles.kpiValue, color: '#15803d' }}>{stats.verified}</strong>
          </div>
        </div>

        <div style={styles.kpiCard}>
          <div style={{ ...styles.kpiIconWrapper, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}>
            <FcGoogle size={22} />
          </div>
          <div>
            <span style={styles.kpiLabel}>Acceso con Google</span>
            <strong style={{ ...styles.kpiValue, color: '#1D4ED8' }}>{stats.google}</strong>
          </div>
        </div>

        <div style={styles.kpiCard}>
          <div style={{ ...styles.kpiIconWrapper, backgroundColor: '#FEF3C7', color: '#D97706' }}>
            <FiGift size={22} />
          </div>
          <div>
            <span style={styles.kpiLabel}>Descuento Bienvenida Usado</span>
            <strong style={{ ...styles.kpiValue, color: '#D97706' }}>{stats.discountUsed}</strong>
          </div>
        </div>

        <div style={styles.kpiCard}>
          <div style={{ ...styles.kpiIconWrapper, backgroundColor: '#EDF7ED', color: '#15803d' }}>
            <FiShoppingBag size={22} />
          </div>
          <div>
            <span style={styles.kpiLabel}>Clientes con Compras</span>
            <strong style={{ ...styles.kpiValue, color: '#15803d' }}>{stats.withOrders}</strong>
          </div>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div style={styles.filtersBar}>
        <div style={styles.searchBox}>
          <FiSearch style={{ position: 'absolute', left: '12px', color: 'var(--color-text-muted)', pointerEvents: 'none' }} />
          <input
            type="text"
            className="input-field"
            placeholder="Buscar por nombre, email o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '36px' }}
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="input-field"
          style={styles.filterSelect}
        >
          <option value="todos">Todos los accesos</option>
          <option value="google">Solo Google</option>
          <option value="email">Solo Email/Contraseña</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="input-field"
          style={styles.filterSelect}
        >
          <option value="todos">Todo estado</option>
          <option value="verified">Verificadas</option>
          <option value="unverified">No verificadas</option>
        </select>

        <select
          value={filterDiscount}
          onChange={(e) => setFilterDiscount(e.target.value)}
          className="input-field"
          style={styles.filterSelect}
        >
          <option value="todos">Todos los descuentos</option>
          <option value="used">Descuento ya usado</option>
          <option value="unused">Sin usar descuento</option>
        </select>

        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
          {filtered.length} de {customers.length}
        </span>
      </div>

      {/* Tabla */}
      <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: 'var(--color-bg-base)', borderBottom: '1px solid var(--color-surface-soft)' }}>
              <th style={styles.th}>CLIENTE</th>
              <th style={styles.th}>ACCESO</th>
              <th style={styles.th}>CONTACTO</th>
              <th style={styles.th}>ESTADO</th>
              <th style={styles.th}>DESCUENTO</th>
              <th style={styles.th}>ÚLTIMO ACCESO</th>
              <th style={styles.th}>COMPRAS</th>
              <th style={{ ...styles.th, textAlign: 'right' }}>TOTAL HISTÓRICO</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '48px', color: 'var(--color-text-muted)' }}>
                  <FiRefreshCw size={20} style={{ animation: 'spin 1s linear infinite', marginBottom: '8px' }} />
                  <div>Cargando cartera de clientes...</div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '48px', color: 'var(--color-text-muted)' }}>
                  No se encontraron clientes con los filtros aplicados.
                </td>
              </tr>
            ) : (
              filtered.map((c, i) => (
                <React.Fragment key={c._id || i}>
                  <tr
                    style={{
                      borderBottom: expandedRow === i ? 'none' : '1px solid var(--color-surface-soft)',
                      cursor: 'pointer',
                      backgroundColor: expandedRow === i ? 'var(--color-bg-base)' : 'transparent',
                      transition: 'background-color 0.15s ease'
                    }}
                    onClick={() => setExpandedRow(expandedRow === i ? null : i)}
                  >
                    {/* Cliente */}
                    <td style={styles.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={styles.avatarMini}>
                          {c.name?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <div>
                          <strong style={{ fontSize: '13px' }}>{c.name}</strong>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                            {formatDateShort(c.createdAt)}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Tipo de acceso */}
                    <td style={styles.td}>
                      {c.isGoogle ? (
                        <span style={styles.googleBadge}>
                          <FcGoogle size={14} />
                          <span>Google</span>
                        </span>
                      ) : (
                        <span style={styles.emailBadge}>
                          <FiMail size={12} />
                          <span>Email</span>
                        </span>
                      )}
                    </td>

                    {/* Contacto */}
                    <td style={styles.td}>
                      <div style={{ fontSize: '12px' }}>{c.email}</div>
                      {c.phone && (
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <FiPhone size={10} />
                          {c.phone}
                        </div>
                      )}
                    </td>

                    {/* Estado de verificación */}
                    <td style={styles.td}>
                      {c.isVerified ? (
                        <span style={styles.verifiedBadge}>
                          <FiCheckCircle size={12} />
                          Verificada
                        </span>
                      ) : (
                        <span style={styles.unverifiedBadge}>
                          <FiXCircle size={12} />
                          Pendiente
                        </span>
                      )}
                    </td>

                    {/* Descuento bienvenida */}
                    <td style={styles.td}>
                      {c.loginDiscountUsed ? (
                        <span style={styles.discountUsedBadge}>
                          <FiGift size={12} />
                          Usado
                        </span>
                      ) : c.isVerified ? (
                        <span style={styles.discountAvailBadge}>
                          <FiGift size={12} />
                          Disponible
                        </span>
                      ) : (
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Último acceso */}
                    <td style={styles.td}>
                      {c.lastLogin ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                          <FiClock size={11} />
                          {formatDate(c.lastLogin)}
                        </div>
                      ) : (
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Sin acceso</span>
                      )}
                    </td>

                    {/* Compras */}
                    <td style={styles.td}>
                      <span style={styles.ordersBadge}>
                        {c.ordersCount} {c.ordersCount === 1 ? 'pedido' : 'pedidos'}
                      </span>
                    </td>

                    {/* Total histórico */}
                    <td style={{ ...styles.td, textAlign: 'right' }}>
                      <strong style={{ fontSize: '15px' }}>
                        ${(c.totalSpent || 0).toLocaleString('es-AR')}
                      </strong>
                    </td>
                  </tr>

                  {/* Fila expandida con detalles */}
                  {expandedRow === i && (
                    <tr style={{ borderBottom: '1px solid var(--color-surface-soft)', backgroundColor: 'var(--color-bg-base)' }}>
                      <td colSpan="8" style={{ padding: '16px 20px 20px 60px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                          <div>
                            <span style={styles.detailLabel}>DNI</span>
                            <span style={styles.detailValue}>{c.dni || '—'}</span>
                          </div>
                          <div>
                            <span style={styles.detailLabel}>Ciudad / Provincia</span>
                            <span style={styles.detailValue}>{[c.city, c.province].filter(Boolean).join(', ') || '—'}</span>
                          </div>
                          <div>
                            <span style={styles.detailLabel}>Registro</span>
                            <span style={styles.detailValue}>{formatDate(c.createdAt)}</span>
                          </div>
                          <div>
                            <span style={styles.detailLabel}>Tipo de cuenta</span>
                            <span style={styles.detailValue}>{c.source === 'order' ? 'Comprador invitado' : 'Cuenta registrada'}</span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

const styles = {
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: '14px',
    marginBottom: '24px'
  },
  kpiCard: {
    backgroundColor: 'var(--color-surface)',
    padding: '18px 20px',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-subtle)',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    border: '1px solid color-mix(in srgb, var(--color-text-muted) 8%, transparent)'
  },
  kpiIconWrapper: {
    width: '42px',
    height: '42px',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--color-surface-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  kpiLabel: {
    fontSize: '11px',
    color: 'var(--color-text-muted)',
    display: 'block'
  },
  kpiValue: {
    fontSize: '20px',
    fontWeight: '700',
    color: 'var(--color-text-main)',
    display: 'block'
  },
  filtersBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '16px',
    flexWrap: 'wrap'
  },
  searchBox: {
    position: 'relative',
    flex: 1,
    minWidth: '220px'
  },
  filterSelect: {
    width: 'auto',
    fontSize: '12px',
    padding: '8px 12px'
  },
  th: {
    padding: '14px 16px',
    fontSize: '11px',
    fontWeight: '700',
    color: 'var(--color-text-muted)',
    letterSpacing: '0.05em',
    textTransform: 'uppercase'
  },
  td: {
    padding: '14px 16px',
    fontSize: '13px',
    verticalAlign: 'middle'
  },
  avatarMini: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: 'var(--color-text-main)',
    color: 'white',
    fontSize: '13px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  googleBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 9px',
    borderRadius: '12px',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    fontSize: '11px',
    fontWeight: '600'
  },
  emailBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 9px',
    borderRadius: '12px',
    backgroundColor: 'var(--color-bg-base)',
    color: 'var(--color-text-muted)',
    fontSize: '11px',
    fontWeight: '600'
  },
  verifiedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 9px',
    borderRadius: '12px',
    backgroundColor: '#EDF7ED',
    color: '#15803d',
    fontSize: '11px',
    fontWeight: '600'
  },
  unverifiedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 9px',
    borderRadius: '12px',
    backgroundColor: '#FDE8E8',
    color: '#c0392b',
    fontSize: '11px',
    fontWeight: '600'
  },
  discountUsedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 9px',
    borderRadius: '12px',
    backgroundColor: '#FEF3C7',
    color: '#92400e',
    fontSize: '11px',
    fontWeight: '600'
  },
  discountAvailBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 9px',
    borderRadius: '12px',
    backgroundColor: '#f0fdf4',
    color: '#16a34a',
    fontSize: '11px',
    fontWeight: '600'
  },
  ordersBadge: {
    padding: '3px 8px',
    borderRadius: 'var(--radius-xs)',
    backgroundColor: 'var(--color-surface-soft)',
    fontSize: '12px',
    fontWeight: '600'
  },
  detailLabel: {
    fontSize: '11px',
    color: 'var(--color-text-muted)',
    display: 'block',
    marginBottom: '2px'
  },
  detailValue: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--color-text-main)'
  }
};

export default AdminCustomers;
