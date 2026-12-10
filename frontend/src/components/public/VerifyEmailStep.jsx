import React, { useEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiCheck, FiMail } from 'react-icons/fi';
import { API_BASE } from '../../config/api';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

const emptyDigits = () => Array(CODE_LENGTH).fill('');

/**
 * Vista de verificación de cuenta con código OTP de 6 dígitos.
 * - onVerified(data): se llama con la respuesta de /verify-email (datos del cliente + token).
 * - initialNotice: mensaje opcional a mostrar al entrar (ej. aviso de cuenta no verificada).
 * - startCooldown: si el servidor acaba de enviar un código, arranca la cuenta regresiva.
 */
const VerifyEmailStep = ({ email, onVerified, onBack, initialNotice = null, startCooldown = true }) => {
  const [digits, setDigits] = useState(emptyDigits);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(initialNotice);
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(startCooldown ? RESEND_SECONDS : 0);
  const inputsRef = useRef([]);

  const code = digits.join('');
  const isComplete = code.length === CODE_LENGTH && /^\d{6}$/.test(code);

  // Foco inicial en la primera casilla
  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  // Cuenta regresiva para reenviar
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const focusAt = (index) => {
    const el = inputsRef.current[Math.max(0, Math.min(CODE_LENGTH - 1, index))];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const fillFrom = (startIndex, text) => {
    const onlyDigits = text.replace(/\D/g, '');
    if (!onlyDigits) return;
    setDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < onlyDigits.length && startIndex + i < CODE_LENGTH; i++) {
        next[startIndex + i] = onlyDigits[i];
      }
      return next;
    });
    focusAt(startIndex + onlyDigits.length);
  };

  const handleChange = (index, value) => {
    setError('');
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }
    // Autocompletado del teléfono (SMS/OTP) puede entregar varios dígitos de golpe
    if (clean.length > 1) {
      fillFrom(index, clean);
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (index < CODE_LENGTH - 1) focusAt(index + 1);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = '';
        return next;
      });
      focusAt(index - 1);
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusAt(index - 1);
    } else if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      e.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (index, e) => {
    e.preventDefault();
    setError('');
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
    if (!pasted) {
      setError('El contenido pegado no es un código válido.');
      return;
    }
    // Si pegan el código completo, se completa desde la primera casilla
    fillFrom(pasted.length >= CODE_LENGTH ? 0 : index, pasted.slice(0, CODE_LENGTH));
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!isComplete || isVerifying) return;
    setError('');
    setNotice(null);
    setIsVerifying(true);

    try {
      const res = await fetch(`${API_BASE}/customers/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.token) {
        setVerified(true);
        setNotice({ type: 'success', text: '¡Cuenta verificada con éxito! Bienvenida a Atelier.' });
        onVerified(data);
      } else {
        const msg = data.message || '';
        if (/expir/i.test(msg)) {
          setError('El código expiró. Pedí uno nuevo con "Reenviar código".');
        } else if (/incorrect|inválid/i.test(msg)) {
          setError('El código es incorrecto. Revisá el correo e intentá de nuevo.');
        } else {
          setError(msg || 'No pudimos verificar el código. Intentá de nuevo.');
        }
        setDigits(emptyDigits());
        focusAt(0);
      }
    } catch {
      setError('No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setError('');
    setNotice(null);
    setIsResending(true);

    try {
      const res = await fetch(`${API_BASE}/customers/resend-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setNotice({ type: 'success', text: data.message || 'Te enviamos un nuevo código.' });
        setDigits(emptyDigits());
        focusAt(0);
        setCooldown(RESEND_SECONDS);
      } else {
        setError(data.message || 'No pudimos reenviar el código. Intentá más tarde.');
        // Si el límite de reenvíos se alcanzó, igual bloqueamos el botón un rato
        if (res.status === 429) setCooldown(RESEND_SECONDS);
      }
    } catch {
      setError('No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form onSubmit={handleVerify} className="flex flex-col gap-5 font-sans" noValidate>
      <div className="flex flex-col items-center text-center gap-3">
        <div className="w-12 h-12 rounded-full bg-[var(--color-bg-base)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-main)]">
          <FiMail size={20} />
        </div>
        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
          Enviamos un código de 6 dígitos a<br />
          <span className="font-semibold text-[var(--color-text-main)] break-all">{email}</span>
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[13px] ${
            notice.type === 'warning'
              ? 'border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-main)]'
              : 'border-green-200 bg-green-50 text-green-800'
          }`}
        >
          {notice.type === 'warning' ? <FiAlertCircle className="mt-0.5 shrink-0" /> : <FiCheck className="mt-0.5 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-800">
          <FiAlertCircle className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <fieldset className="flex justify-center gap-2 sm:gap-3" disabled={isVerifying || verified}>
        <legend className="sr-only">Código de verificación de 6 dígitos</legend>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { inputsRef.current[i] = el; }}
            id={`otp-${i}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            aria-label={`Dígito ${i + 1} de 6`}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onFocus={(e) => e.target.select()}
            className={`w-11 h-14 sm:w-12 sm:h-14 rounded-lg border bg-[var(--color-surface)] text-center text-2xl font-semibold text-[var(--color-text-main)] outline-none transition
              focus:border-[var(--color-text-main)] focus:ring-1 focus:ring-[var(--color-text-main)] disabled:opacity-60
              ${error ? 'border-red-300' : 'border-[var(--color-border)]'}`}
          />
        ))}
      </fieldset>

      <button
        type="submit"
        disabled={!isComplete || isVerifying || verified}
        className="w-full rounded-lg bg-[var(--color-text-main)] py-3.5 text-[13px] font-semibold tracking-[0.12em] text-[var(--color-on-primary)] transition hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[var(--color-text-main)]"
      >
        {isVerifying ? (
          <span className="inline-flex items-center justify-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            VERIFICANDO...
          </span>
        ) : verified ? 'CUENTA VERIFICADA' : 'VERIFICAR CUENTA'}
      </button>

      <div className="flex flex-col items-center gap-2 text-[13px]">
        <span className="text-[var(--color-text-muted)]">¿No recibiste el código? Revisá también la carpeta de spam.</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || isResending || verified}
          className="font-semibold text-[var(--color-text-main)] underline underline-offset-4 decoration-[var(--color-border)] hover:decoration-[var(--color-text-main)] disabled:cursor-not-allowed disabled:text-[var(--color-text-muted)] disabled:no-underline"
        >
          {isResending
            ? 'Reenviando...'
            : cooldown > 0
            ? `Reenviar código en ${cooldown}s`
            : 'Reenviar código'}
        </button>
        {onBack && !verified && (
          <button type="button" onClick={onBack} className="mt-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]">
            ← Usar otro correo
          </button>
        )}
      </div>
    </form>
  );
};

export default VerifyEmailStep;
