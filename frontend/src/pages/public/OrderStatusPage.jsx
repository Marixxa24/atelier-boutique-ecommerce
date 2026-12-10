import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FiCheck, FiClock, FiAlertCircle } from 'react-icons/fi';
import { API_BASE } from '../../config/api';
import useSettingsStore from '../../store/settingsStore';

// Página a la que vuelve el comprador desde Mercado Pago: /pedido/:id?payment_id=...&status=...
const OrderStatusPage = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { whatsappNumber } = useSettingsStore();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);

  const paymentId = params.get('payment_id') || params.get('collection_id');
  const mpStatus = params.get('status') || params.get('collection_status');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const qs = paymentId && paymentId !== 'null' ? `?payment_id=${encodeURIComponent(paymentId)}` : '';
        const res = await fetch(`${API_BASE}/payments/orders/${id}/status${qs}`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok) setOrder(data);
        else setError(data.message || 'No encontramos el pedido.');
      } catch {
        if (!cancelled) setError('No pudimos conectar con la tienda. Intentá recargar la página.');
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id, paymentId, attempts]);

  // Si el pago está en proceso, volver a consultar cada 5 s (máximo 1 minuto)
  useEffect(() => {
    if (!order || order.status !== 'Pendiente' || attempts >= 12) return undefined;
    if (!['approved', 'pending', 'in_process'].includes(order.paymentStatus || mpStatus)) return undefined;
    const t = setTimeout(() => setAttempts((a) => a + 1), 5000);
    return () => clearTimeout(t);
  }, [order, attempts, mpStatus]);

  const isPaid = order && ['Pagado', 'Enviado', 'Completado'].includes(order.status);
  const isRejected = order && !isPaid && ['rejected', 'cancelled'].includes(order.paymentStatus || mpStatus);
  const waLink = `https://wa.me/${(whatsappNumber || '').replace(/\D/g, '')}?text=${encodeURIComponent(
    `¡Hola Atelier! Te escribo por el pedido #${order?.number || ''}.`
  )}`;

  let icon = <FiClock size={30} />;
  let title = 'Estamos confirmando tu pago';
  let text = 'Mercado Pago está procesando el pago. Te avisamos por email apenas se acredite.';
  if (isPaid) {
    icon = <FiCheck size={30} />;
    title = '¡Pago confirmado!';
    text = 'Recibimos tu pago y ya estamos preparando tu pedido. Te enviamos el detalle por email.';
  } else if (isRejected) {
    icon = <FiAlertCircle size={30} />;
    title = 'El pago no se completó';
    text = 'Mercado Pago no aprobó el pago. Podés intentarlo de nuevo con otro medio o escribirnos por WhatsApp.';
  }

  return (
    <section className="min-h-[70vh] bg-[var(--color-bg-base)] px-5 py-16 font-sans">
      <div className="mx-auto max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        {error ? (
          <>
            <h1 className="font-serif text-3xl text-[var(--color-text-main)]">Pedido no encontrado</h1>
            <p className="mt-3 text-sm text-[var(--color-text-muted)]">{error}</p>
          </>
        ) : !order ? (
          <p className="text-sm text-[var(--color-text-muted)]">Cargando tu pedido...</p>
        ) : (
          <>
            <div
              className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border ${
                isRejected ? 'border-red-200 bg-red-50 text-red-700' : 'border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-main)]'
              }`}
            >
              {icon}
            </div>
            <h1 className="font-serif text-3xl text-[var(--color-text-main)]">{title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-muted)]">{text}</p>

            <div className="mt-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-3 text-sm text-[var(--color-text-main)]">
              <div className="flex justify-between"><span className="text-[var(--color-text-muted)]">Pedido</span><strong>#{order.number}</strong></div>
              <div className="mt-1 flex justify-between"><span className="text-[var(--color-text-muted)]">Total</span><strong>${Number(order.total).toLocaleString('es-AR')}</strong></div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {isRejected && order.paymentUrl && (
                <a
                  href={order.paymentUrl}
                  className="w-full rounded-lg bg-[var(--color-text-main)] py-3.5 text-[13px] font-semibold tracking-[0.12em] text-[var(--color-on-primary)] transition hover:bg-[var(--color-primary-hover)]"
                >
                  REINTENTAR PAGO
                </a>
              )}
              {!isPaid && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full rounded-lg border border-[var(--color-border)] py-3 text-[13px] font-semibold text-[var(--color-text-main)] hover:border-[var(--color-text-main)]"
                >
                  Escribirnos por WhatsApp
                </a>
              )}
              <Link to="/catalogo" className="text-[13px] text-[var(--color-text-muted)] underline underline-offset-4 hover:text-[var(--color-text-main)]">
                Seguir comprando
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default OrderStatusPage;
