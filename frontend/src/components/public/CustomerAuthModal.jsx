import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import useCustomerAuthStore from '../../store/customerAuthStore';
import {
  FiX, FiMail, FiLock, FiUser, FiPhone,
  FiCheck, FiAlertCircle, FiEye, FiEyeOff, FiKey
} from 'react-icons/fi';

const API_BASE = 'http://localhost:5000/api';

// ── Helpers ──────────────────────────────────────────────────────────────────

// Validación de contraseña fuerte: mínimo 8 chars, 1 mayúscula, 1 número
const validatePassword = (pwd) => {
  const errors = [];
  if (pwd.length < 8) errors.push('Mínimo 8 caracteres');
  if (!/[A-Z]/.test(pwd)) errors.push('Al menos una mayúscula');
  if (!/\d/.test(pwd)) errors.push('Al menos un número');
  return errors;
};

// Capitalizar primera letra de cada palabra
const toTitleCase = (str) =>
  str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());

// Enmascarar email: s***@gmail.com
const maskEmail = (email) => {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.charAt(0);
  return `${visible}***@${domain}`;
};

// Filtrar input de teléfono: solo números, +, -, espacios, paréntesis
const sanitizePhone = (value) => value.replace(/[^0-9+\-\s()]/g, '');

// ────────────────────────────────────────────────────────────────────────────

const CustomerAuthModal = () => {
  const { isAuthModalOpen, authModalTab, closeAuthModal, openAuthModal, loginCustomer } = useCustomerAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifyEmailTarget, setVerifyEmailTarget] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Errores de validación en tiempo real para registro y reset
  const passwordErrors = authModalTab === 'register' && password.length > 0
    ? validatePassword(password)
    : [];
  const newPasswordErrors = authModalTab === 'reset' && newPassword.length > 0
    ? validatePassword(newPassword)
    : [];

  if (!isAuthModalOpen) return null;

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setNewPassword('');
    setName('');
    setPhone('');
    setShowPassword(false);
    setShowNewPassword(false);
    setVerificationCode('');
    setVerifyEmailTarget('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSuccess = (data, message) => {
    setSuccessMessage(message);
    setTimeout(() => {
      loginCustomer(data);
      closeAuthModal();
      resetForm();
    }, 700);
  };

  // ── Nombre: capitalizar automáticamente ──────────────────────────────────
  const handleNameChange = (e) => {
    const raw = e.target.value;
    // Solo capitalizar si el usuario no está en medio de una palabra
    setName(raw);
  };

  const handleNameBlur = () => {
    if (name.trim()) setName(toTitleCase(name));
  };

  // ── Teléfono: solo caracteres válidos ────────────────────────────────────
  const handlePhoneChange = (e) => {
    setPhone(sanitizePhone(e.target.value));
  };

  // ── Email / Password Auth ─────────────────────────────────────────────────
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const isLogin = authModalTab === 'login';

    if (!isLogin && validatePassword(password).length > 0) {
      setErrorMessage('La contraseña no cumple los requisitos de seguridad.');
      return;
    }

    setIsLoading(true);
    const endpoint = isLogin ? `${API_BASE}/customers/login` : `${API_BASE}/customers/register`;
    const payload = isLogin
      ? { email, password }
      : { name, email, password, phone };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        if (data.requiresVerification) {
          setSuccessMessage(data.message || 'Código enviado. Revisa tu bandeja de entrada.');
          setVerifyEmailTarget(data.email || email);
          openAuthModal('verify');
        } else {
          handleSuccess(data, isLogin ? '¡Sesión iniciada con éxito!' : '¡Cuenta creada con éxito!');
        }
      } else {
        if (data.unverified) {
          setErrorMessage(data.message || 'Cuenta no verificada. Ingresa el código.');
          setVerifyEmailTarget(data.email || email);
          openAuthModal('verify');
        } else {
          setErrorMessage(data.message || 'Error en la autenticación.');
        }
      }
    } catch {
      setErrorMessage('Error al conectar con el servidor de Atelier.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Verificar código de email ─────────────────────────────────────────────
  const handleVerify = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/customers/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verifyEmailTarget, code: verificationCode })
      });
      const data = await res.json();

      if (res.ok) {
        handleSuccess(data, '¡Cuenta verificada con éxito!');
      } else {
        setErrorMessage(data.message || 'Código incorrecto o expirado.');
      }
    } catch {
      setErrorMessage('Error al verificar el código.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/customers/resend-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verifyEmailTarget })
      });
      const data = await res.json();

      if (res.ok) {
        setSuccessMessage(data.message || 'Nuevo código enviado.');
      } else {
        setErrorMessage(data.message || 'Error al reenviar código.');
      }
    } catch {
      setErrorMessage('Error al reenviar el código.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Recuperar contraseña: solicitar código ───────────────────────────────
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/customers/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();

      if (res.ok) {
        setSuccessMessage(data.message);
        setVerifyEmailTarget(email);
        // Pasar a la pantalla de reset después de un momento
        setTimeout(() => {
          setSuccessMessage('');
          openAuthModal('reset');
        }, 1500);
      } else {
        setErrorMessage(data.message || 'Error al procesar la solicitud.');
      }
    } catch {
      setErrorMessage('Error al conectar con el servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Recuperar contraseña: cambiar con el código ──────────────────────────
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (validatePassword(newPassword).length > 0) {
      setErrorMessage('La contraseña no cumple los requisitos de seguridad.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/customers/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verifyEmailTarget, code: verificationCode, newPassword })
      });
      const data = await res.json();

      if (res.ok) {
        setSuccessMessage(data.message);
        setTimeout(() => {
          openAuthModal('login');
          resetForm();
        }, 2000);
      } else {
        setErrorMessage(data.message || 'Error al restablecer la contraseña.');
      }
    } catch {
      setErrorMessage('Error al conectar con el servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Google OAuth ──────────────────────────────────────────────────────────
  const handleGoogleSuccess = async (credentialResponse) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await fetch(`${API_BASE}/customers/google-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: credentialResponse.credential })
      });
      const data = await res.json();
      if (res.ok) {
        handleSuccess(data, '¡Ingresaste con Google exitosamente!');
      } else {
        setErrorMessage(data.message || 'Error al autenticar con Google.');
      }
    } catch {
      setErrorMessage('Error de conexión al autenticar con Google.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setErrorMessage('El inicio de sesión con Google fue cancelado o falló.');
  };

  // ── Helpers de UI ─────────────────────────────────────────────────────────
  const getTitle = () => {
    switch (authModalTab) {
      case 'login':    return 'Bienvenida de nuevo';
      case 'register': return 'Crear tu Cuenta';
      case 'verify':   return 'Verificar tu Cuenta';
      case 'forgot':   return 'Recuperar Contraseña';
      case 'reset':    return 'Nueva Contraseña';
      default:         return 'Mi Cuenta';
    }
  };

  const getSubtitle = () => {
    switch (authModalTab) {
      case 'login':    return 'Accede a tus compras, seguimiento de envíos y promociones exclusivas.';
      case 'register': return 'Únete para una experiencia de compra más ágil, segura y personalizada.';
      case 'verify':   return `Ingresa el código de 6 dígitos que enviamos a ${maskEmail(verifyEmailTarget)}.`;
      case 'forgot':   return 'Ingresa tu email y te enviaremos un código para restablecer tu contraseña.';
      case 'reset':    return `Ingresa el código que enviamos a ${maskEmail(verifyEmailTarget)} y tu nueva contraseña.`;
      default:         return '';
    }
  };

  const isTabView = authModalTab === 'login' || authModalTab === 'register';

  return (
    <div className="modal-backdrop" onClick={closeAuthModal}>
      <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div style={styles.header}>
          <div>
            <span style={styles.badge}>MI CUENTA ATELIER</span>
            <h2 style={styles.title}>{getTitle()}</h2>
            <p style={styles.subtitle}>{getSubtitle()}</p>
          </div>
          <button onClick={() => { closeAuthModal(); resetForm(); }} style={styles.closeBtn} aria-label="Cerrar modal">
            <FiX size={22} />
          </button>
        </div>

        {/* Tab Selector */}
        {isTabView && (
          <div style={styles.tabsContainer}>
            <button
              onClick={() => { openAuthModal('login'); resetForm(); }}
              style={{ ...styles.tabBtn, ...(authModalTab === 'login' ? styles.tabBtnActive : {}) }}
            >
              Iniciar Sesión
            </button>
            <button
              onClick={() => { openAuthModal('register'); resetForm(); }}
              style={{ ...styles.tabBtn, ...(authModalTab === 'register' ? styles.tabBtnActive : {}) }}
            >
              Crear Cuenta
            </button>
          </div>
        )}

        {/* Feedback Alerts */}
        {errorMessage && (
          <div style={styles.alertError}>
            <FiAlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div style={styles.alertSuccess}>
            <FiCheck size={16} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Modal Body */}
        <div style={styles.body}>

          {/* Google Button — solo en login/register */}
          {isTabView && (
            <>
              <div id="btn-google-login" style={{ width: '100%' }}>
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  text="continue_with"
                  shape="rectangular"
                  logo_alignment="left"
                  width="404"
                  locale="es"
                  theme="outline"
                />
              </div>

              <div style={styles.dividerRow}>
                <span style={styles.dividerLine} />
                <span style={styles.dividerText}>o con tu correo electrónico</span>
                <span style={styles.dividerLine} />
              </div>
            </>
          )}

          {/* ── Verify Form ─────────────────────────────────── */}
          {authModalTab === 'verify' && (
            <form onSubmit={handleVerify} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Código de Verificación (6 dígitos) *</label>
                <div style={styles.inputWithIcon}>
                  <FiCheck style={styles.inputIcon} />
                  <input
                    id="verify-code"
                    type="text"
                    inputMode="numeric"
                    className="input-field"
                    placeholder="123456"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    maxLength={6}
                    style={{ letterSpacing: '6px', textAlign: 'center', fontSize: '20px', fontWeight: 'bold' }}
                  />
                </div>
              </div>

              <button
                id="btn-email-auth"
                type="submit"
                disabled={isLoading || verificationCode.length < 6}
                className="btn-primary"
                style={{ width: '100%', padding: '14px', marginTop: '6px', fontSize: '14px' }}
              >
                {isLoading ? 'Verificando...' : 'Verificar Código'}
              </button>

              <button
                type="button"
                onClick={handleResendCode}
                disabled={isLoading}
                style={styles.linkBtn}
              >
                ¿No recibiste el código? Reenviar
              </button>
            </form>
          )}

          {/* ── Forgot Password Form ─────────────────────────── */}
          {authModalTab === 'forgot' && (
            <form onSubmit={handleForgotPassword} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Correo Electrónico *</label>
                <div style={styles.inputWithIcon}>
                  <FiMail style={styles.inputIcon} />
                  <input
                    id="forgot-email"
                    type="email"
                    className="input-field"
                    placeholder="ejemplo@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <button
                id="btn-forgot-submit"
                type="submit"
                disabled={isLoading}
                className="btn-primary"
                style={{ width: '100%', padding: '14px', marginTop: '6px', fontSize: '14px' }}
              >
                {isLoading ? 'Enviando...' : 'Enviar Código de Recuperación'}
              </button>

              <button
                type="button"
                onClick={() => { openAuthModal('login'); resetForm(); }}
                style={styles.linkBtn}
              >
                ← Volver al inicio de sesión
              </button>
            </form>
          )}

          {/* ── Reset Password Form ──────────────────────────── */}
          {authModalTab === 'reset' && (
            <form onSubmit={handleResetPassword} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Código de Recuperación (6 dígitos) *</label>
                <div style={styles.inputWithIcon}>
                  <FiKey style={styles.inputIcon} />
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    className="input-field"
                    placeholder="123456"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    maxLength={6}
                    style={{ letterSpacing: '6px', textAlign: 'center', fontSize: '20px', fontWeight: 'bold' }}
                  />
                </div>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Nueva Contraseña *</label>
                <div style={styles.inputWithIcon}>
                  <FiLock style={styles.inputIcon} />
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    className="input-field"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    style={{ paddingRight: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    style={styles.eyeBtn}
                    aria-label={showNewPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    tabIndex={-1}
                  >
                    {showNewPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
                {newPassword.length > 0 && (
                  <div style={styles.passwordHints}>
                    {[
                      { label: 'Mínimo 8 caracteres', ok: newPassword.length >= 8 },
                      { label: 'Al menos una mayúscula', ok: /[A-Z]/.test(newPassword) },
                      { label: 'Al menos un número', ok: /\d/.test(newPassword) }
                    ].map((hint) => (
                      <span key={hint.label} style={{ ...styles.passwordHint, color: hint.ok ? '#16a34a' : 'var(--color-text-muted)' }}>
                        {hint.ok ? '✓' : '○'} {hint.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                id="btn-reset-submit"
                type="submit"
                disabled={isLoading || newPasswordErrors.length > 0 || verificationCode.length < 6}
                className="btn-primary"
                style={{ width: '100%', padding: '14px', marginTop: '6px', fontSize: '14px' }}
              >
                {isLoading ? 'Actualizando...' : 'Restablecer Contraseña'}
              </button>

              <button
                type="button"
                onClick={() => { openAuthModal('forgot'); setVerificationCode(''); setNewPassword(''); }}
                style={styles.linkBtn}
              >
                ¿No recibiste el código? Solicitar otro
              </button>
            </form>
          )}

          {/* ── Login / Register Form ────────────────────────── */}
          {isTabView && (
            <form onSubmit={handleEmailAuth} style={styles.form}>
              {/* Nombre — solo en registro */}
              {authModalTab === 'register' && (
                <>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Nombre Completo *</label>
                    <div style={styles.inputWithIcon}>
                      <FiUser style={styles.inputIcon} />
                      <input
                        id="register-name"
                        type="text"
                        className="input-field"
                        placeholder="Ej. Sofía Alvear"
                        value={name}
                        onChange={handleNameChange}
                        onBlur={handleNameBlur}
                        autoCapitalize="words"
                        required
                      />
                    </div>
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.label}>Teléfono / WhatsApp</label>
                    <div style={styles.inputWithIcon}>
                      <FiPhone style={styles.inputIcon} />
                      <input
                        id="register-phone"
                        type="tel"
                        inputMode="tel"
                        className="input-field"
                        placeholder="+54 9 11 2345-6789"
                        value={phone}
                        onChange={handlePhoneChange}
                        maxLength={20}
                      />
                    </div>
                    <span style={styles.fieldHint}>Solo números, guiones y paréntesis</span>
                  </div>
                </>
              )}

              {/* Email */}
              <div style={styles.formGroup}>
                <label style={styles.label}>Correo Electrónico *</label>
                <div style={styles.inputWithIcon}>
                  <FiMail style={styles.inputIcon} />
                  <input
                    id="auth-email"
                    type="email"
                    className="input-field"
                    placeholder="ejemplo@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Contraseña */}
              <div style={styles.formGroup}>
                <label style={styles.label}>Contraseña *</label>
                <div style={styles.inputWithIcon}>
                  <FiLock style={styles.inputIcon} />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className="input-field"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={authModalTab === 'register' ? 8 : 1}
                    autoComplete={authModalTab === 'login' ? 'current-password' : 'new-password'}
                    style={{ paddingRight: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    style={styles.eyeBtn}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    tabIndex={-1}
                  >
                    {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>

                {/* Indicadores de fortaleza — solo en registro */}
                {authModalTab === 'register' && password.length > 0 && (
                  <div style={styles.passwordHints}>
                    {[
                      { label: 'Mínimo 8 caracteres', ok: password.length >= 8 },
                      { label: 'Al menos una mayúscula', ok: /[A-Z]/.test(password) },
                      { label: 'Al menos un número', ok: /\d/.test(password) }
                    ].map((hint) => (
                      <span key={hint.label} style={{ ...styles.passwordHint, color: hint.ok ? '#16a34a' : 'var(--color-text-muted)' }}>
                        {hint.ok ? '✓' : '○'} {hint.label}
                      </span>
                    ))}
                  </div>
                )}

                {/* Link ¿Olvidaste tu contraseña? — solo en login */}
                {authModalTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => { openAuthModal('forgot'); setErrorMessage(''); setSuccessMessage(''); }}
                    style={{ ...styles.linkBtn, textAlign: 'right', marginTop: '4px' }}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>

              <button
                id="btn-email-auth"
                type="submit"
                disabled={isLoading || (authModalTab === 'register' && passwordErrors.length > 0)}
                className="btn-primary"
                style={{ width: '100%', padding: '14px', marginTop: '6px', fontSize: '14px' }}
              >
                {isLoading
                  ? 'Procesando...'
                  : authModalTab === 'login'
                  ? 'Iniciar Sesión'
                  : 'Registrarme y Continuar'}
              </button>
            </form>
          )}

          {/* Security note */}
          <div style={styles.securityNote}>
            <span>🔒 Tus datos están protegidos. Acceso seguro con JWT y verificación de email.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  modalCard: {
    backgroundColor: 'var(--color-surface)',
    borderRadius: 'var(--radius-lg)',
    width: '100%',
    maxWidth: '460px',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
    animation: 'modalScaleUp 0.2s ease'
  },
  header: {
    padding: '24px 28px 16px 28px',
    backgroundColor: 'var(--color-bg-base)',
    borderBottom: '1px solid var(--color-surface-soft)',
    position: 'relative',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  badge: {
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '0.1em',
    color: 'var(--color-accent-secondary)',
    textTransform: 'uppercase',
    display: 'block',
    marginBottom: '4px'
  },
  title: {
    fontFamily: 'var(--font-serif)',
    fontSize: '24px',
    margin: 0,
    fontWeight: '600'
  },
  subtitle: {
    fontSize: '12px',
    color: 'var(--color-text-muted)',
    marginTop: '4px',
    lineHeight: '1.4'
  },
  closeBtn: {
    color: 'var(--color-text-muted)',
    padding: '4px'
  },
  tabsContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    borderBottom: '1px solid var(--color-surface-soft)'
  },
  tabBtn: {
    padding: '12px',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--color-text-muted)',
    backgroundColor: 'var(--color-surface)',
    borderBottom: '2px solid transparent',
    transition: 'all 0.2s ease'
  },
  tabBtnActive: {
    color: 'var(--color-text-main)',
    borderBottom: '2px solid var(--color-text-main)',
    backgroundColor: 'var(--color-surface-soft)'
  },
  body: {
    padding: '24px 28px 28px 28px'
  },
  dividerRow: {
    display: 'flex',
    alignItems: 'center',
    margin: '20px 0 16px 0'
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    backgroundColor: 'rgba(125, 110, 101, 0.15)'
  },
  dividerText: {
    padding: '0 10px',
    fontSize: '11px',
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--color-text-main)'
  },
  fieldHint: {
    fontSize: '10px',
    color: 'var(--color-text-muted)',
    marginTop: '2px'
  },
  inputWithIcon: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--color-text-muted)',
    fontSize: '16px',
    zIndex: 1,
    pointerEvents: 'none'
  },
  eyeBtn: {
    position: 'absolute',
    right: '12px',
    color: 'var(--color-text-muted)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center'
  },
  passwordHints: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    marginTop: '6px'
  },
  passwordHint: {
    fontSize: '11px',
    transition: 'color 0.2s ease'
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '12px',
    color: 'var(--color-text-muted)',
    textDecoration: 'underline',
    padding: '0',
    fontFamily: 'inherit',
    transition: 'color 0.2s ease'
  },
  alertError: {
    margin: '16px 28px 0 28px',
    padding: '10px 14px',
    backgroundColor: '#FDE8E8',
    color: 'var(--color-accent-alert)',
    borderRadius: 'var(--radius-xs)',
    fontSize: '12px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  alertSuccess: {
    margin: '16px 28px 0 28px',
    padding: '10px 14px',
    backgroundColor: '#EDF7ED',
    color: '#1E4620',
    borderRadius: 'var(--radius-xs)',
    fontSize: '12px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  securityNote: {
    marginTop: '20px',
    textAlign: 'center',
    fontSize: '11px',
    color: 'var(--color-text-muted)'
  }
};

export default CustomerAuthModal;
