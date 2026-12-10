import React, { useState, useEffect, useCallback } from 'react';
import Viewer3D from '../../components/public/Viewer3D';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  FiShoppingBag, FiCheck, FiHeart, FiTag,
  FiTruck, FiRefreshCw, FiShield, FiZoomIn, FiX,
  FiChevronDown, FiChevronUp
} from 'react-icons/fi';
import useCartStore from '../../store/cartStore';
import { API_BASE } from '../../config/api';

const SIZES_LIST = ['XS', 'S', 'M', 'L', 'XL'];

// ─── Lightbox ────────────────────────────────────────────────
const Lightbox = ({ images, activeIdx, onClose, onNav }) => (
  <div
    className="fixed inset-0 bg-[#140C08]/90 z-[2000] flex flex-col items-center justify-center backdrop-blur-sm"
    onClick={onClose}
    role="dialog"
    aria-modal="true"
  >
    <button onClick={onClose} className="absolute top-6 right-8 text-white p-2 hover:opacity-75 transition-opacity">
      <FiX size={28} />
    </button>
    <div className="max-w-[90vw] max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
      <img src={images[activeIdx]} alt="Vista ampliada" className="max-w-full max-h-[85vh] object-contain rounded-md shadow-2xl" />
    </div>
    {images.length > 1 && (
      <div className="flex gap-2 mt-5">
        {images.map((_, i) => (
          <button
            key={i}
            onClick={(e) => { e.stopPropagation(); onNav(i); }}
            className={`w-2 h-2 rounded-full transition-opacity ${i === activeIdx ? 'bg-[var(--color-surface)] opacity-100' : 'bg-[var(--color-surface)] opacity-40'}`}
            aria-label={`Imagen ${i + 1}`}
          />
        ))}
      </div>
    )}
  </div>
);

// ─── Accordion ───────────────────────────────────────────────
const Accordion = ({ title, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[var(--color-border)]">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex justify-between items-center w-full py-4 text-left font-sans text-sm font-semibold text-[var(--color-text-main)] uppercase tracking-widest hover:text-[var(--color-text-muted)] transition-colors"
      >
        {title}
        {isOpen ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 pb-4' : 'max-h-0'}`}>
        <div className="text-sm text-[var(--color-text-muted)] leading-relaxed font-sans">
          {children}
        </div>
      </div>
    </div>
  );
};

// ─── Related Card ────────────────────────────────────────────
const RelatedCard = ({ product }) => (
  <Link to={`/producto/${product._id}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="group text-[var(--color-text-main)]">
    <div className="relative aspect-[3/4] bg-[var(--color-surface-soft)] overflow-hidden rounded-md mb-4 shadow-sm">
      <img
        src={product.images?.[0] || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80'}
        alt={product.name}
        loading="lazy"
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {product.isPromo && (
        <span className="absolute top-3 left-3 bg-[var(--color-text-main)] text-[var(--color-on-primary)] text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded">
          {product.promoBadge || 'LOOKBOOK'}
        </span>
      )}
    </div>
    <div className="flex flex-col gap-1">
      <h4 className="font-serif text-lg font-medium leading-tight group-hover:opacity-80 transition-opacity">{product.name}</h4>
      <div className="flex items-baseline gap-2">
        {product.isPromo && product.compareAtPrice > product.price ? (
          <>
            <span className="font-sans font-bold">${product.price?.toLocaleString('es-AR')}</span>
            <span className="font-sans text-sm text-[var(--color-text-muted)] line-through">${product.compareAtPrice?.toLocaleString('es-AR')}</span>
          </>
        ) : (
          <span className="font-sans font-semibold">${product.price?.toLocaleString('es-AR')}</span>
        )}
      </div>
    </div>
  </Link>
);

// ─── Main Page ───────────────────────────────────────────────
const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImg, setActiveImg] = useState(0);
  const [view3d, setView3d] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedAnim, setAddedAnim] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const fetchProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, relRes] = await Promise.all([
        fetch(`${API_BASE}/products/${id}`),
        fetch(`${API_BASE}/products/${id}/related`)
      ]);

      if (!prodRes.ok) {
        if (prodRes.status === 404) navigate('/catalogo', { replace: true });
        throw new Error('Producto no encontrado');
      }

      const prodData = await prodRes.json();
      const relData = relRes.ok ? await relRes.json() : [];

      setProduct(prodData);
      setRelated(relData);
      setSelectedColorIdx(0);
      setActiveImg(0);
      setQuantity(1);

      const firstColor = prodData.inventory?.[0];
      if (firstColor) {
        const firstAvailable = SIZES_LIST.find((s) => (firstColor.sizes?.[s] || 0) > 0) || '';
        setSelectedSize(firstAvailable);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchProduct();
  }, [fetchProduct]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[var(--color-bg-base)]">
        <div className="w-10 h-10 rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-text-main)] animate-spin mb-4" />
        <p className="text-[var(--color-text-muted)] font-sans">Cargando la colección...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[var(--color-bg-base)] text-center p-10">
        <h2 className="font-serif text-3xl font-semibold text-[var(--color-text-main)] mb-4">Pieza no encontrada</h2>
        <Link to="/catalogo" className="bg-[var(--color-text-main)] text-[var(--color-on-primary)] px-6 py-3 uppercase tracking-widest text-xs font-semibold rounded-full hover:bg-[var(--color-primary-hover)] transition-colors">
          Volver al Catálogo
        </Link>
      </div>
    );
  }

  const currentColor = product.inventory?.[selectedColorIdx] || { color: 'Único', hex: '#382923', sizes: {} };
  const images = product.images?.length > 0 ? product.images : [
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80'
  ];
  const currentStock = selectedSize ? (currentColor.sizes?.[selectedSize] || 0) : 0;
  
  const handleColorChange = (idx) => {
    setSelectedColorIdx(idx);
    const nc = product.inventory?.[idx];
    if (nc) {
      const avail = SIZES_LIST.find((sz) => (nc.sizes?.[sz] || 0) > 0) || '';
      setSelectedSize(avail);
    }
    setSizeError(false);
    setActiveImg(0);
    setQuantity(1);
  };

  const handleAddToCart = () => {
    if (!selectedSize) { setSizeError(true); return; }
    if (currentStock <= 0) return;

    addItem({
      product: product._id,
      name: product.name,
      color: currentColor.color,
      size: selectedSize,
      quantity: quantity,
      price: product.price,
      image: images[0]
    });

    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 2000);
  };

  return (
    <>
      {lightboxOpen && (
        <Lightbox images={images} activeIdx={activeImg} onClose={() => setLightboxOpen(false)} onNav={setActiveImg} />
      )}

      <div className="bg-[var(--color-bg-base)] min-h-screen text-[var(--color-text-main)] font-sans pb-20">
        
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          <nav className="text-[11px] tracking-widest text-[var(--color-text-muted)] uppercase flex items-center gap-2">
            <Link to="/" className="hover:text-[var(--color-text-main)] transition-colors">Inicio</Link>
            <span>/</span>
            <Link to="/catalogo" className="hover:text-[var(--color-text-main)] transition-colors">Colección</Link>
            <span>/</span>
            <Link to={`/catalogo?categoria=${product.category}`} className="hover:text-[var(--color-text-main)] transition-colors">{product.category}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-main)] font-semibold">{product.name}</span>
          </nav>
        </div>

        {/* Main Grid */}
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* ── LEFT: Gallery ── */}
          <div className="lg:col-span-7 flex flex-col md:flex-row gap-4 lg:sticky lg:top-24">
            
            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex md:flex-col gap-3 overflow-auto md:w-20 order-2 md:order-1 flex-shrink-0">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`relative w-16 h-20 md:w-20 md:h-24 flex-shrink-0 rounded-md overflow-hidden border-2 transition-all ${i === activeImg ? 'border-[var(--color-text-main)]' : 'border-transparent opacity-60 hover:opacity-100'}`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Main Image */}
            <div className="relative flex-1 aspect-[4/5] bg-[var(--color-surface-soft)] rounded-2xl overflow-hidden shadow-sm order-1 md:order-2 group">
              {view3d ? (
                <Viewer3D
                  images={images}
                  alt={product.name}
                  onSelect={(i) => { setActiveImg(i); setView3d(false); }}
                />
              ) : (
                <img
                  src={images[activeImg]}
                  alt={`${product.name} — ${currentColor.color}`}
                  className="w-full h-full object-cover transition-opacity duration-300"
                />
              )}

              {/* Selector Foto / 3D */}
              <div className="absolute top-4 right-4 z-10 flex p-1 rounded-full bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] backdrop-blur-md shadow-md text-[11px] font-bold tracking-wider">
                {[{ v: false, label: 'FOTO' }, { v: true, label: '3D' }].map(({ v, label }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setView3d(v)}
                    aria-pressed={view3d === v}
                    className={`px-3 py-1.5 rounded-full transition-colors ${view3d === v ? 'bg-[var(--color-text-main)] text-[var(--color-on-primary)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              
              {/* Badges */}
              <div className={`absolute top-4 left-4 flex flex-col gap-2 pointer-events-none ${view3d ? 'hidden' : ''}`}>
                <span className="bg-[var(--color-text-main)] text-[var(--color-on-primary)] text-[10px] uppercase tracking-widest font-bold px-3 py-1.5 rounded-full shadow-lg">
                  EDICIÓN LIMITADA
                </span>
                <span className="bg-[color-mix(in_srgb,var(--color-surface)_90%,transparent)] backdrop-blur-sm text-[var(--color-text-main)] text-[10px] uppercase tracking-widest font-bold px-3 py-1.5 rounded-full shadow-sm">
                  100% LINO ORGÁNICO
                </span>
              </div>

              {/* Zoom BTN */}
              <button
                onClick={() => setLightboxOpen(true)}
                className={`${view3d ? 'hidden' : 'flex'} absolute bottom-5 right-5 w-10 h-10 bg-[color-mix(in_srgb,var(--color-surface)_70%,transparent)] backdrop-blur-md text-[var(--color-text-main)] rounded-full items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-[var(--color-surface)]`}
                aria-label="Pantalla completa"
              >
                <FiZoomIn size={18} />
              </button>
            </div>
          </div>

          {/* ── RIGHT: Info Panel ── */}
          <div className="lg:col-span-5 flex flex-col pt-2 lg:pt-0">
            <span className="text-xs uppercase tracking-widest text-[var(--color-text-muted)] font-semibold mb-2">CÁPSULA SOSTENIBLE Nº 04</span>
            <div className="flex items-center gap-2 mb-4 text-[13px] text-[var(--color-text-muted)]">
              <span className="text-[var(--color-text-main)]">★ 4.9</span> <span>(12 reseñas)</span>
            </div>
            
            <h1 className="font-serif text-3xl md:text-4xl text-[var(--color-text-main)] font-semibold leading-tight mb-4">{product.name}</h1>
            
            <div className="flex items-baseline gap-3 mb-1">
              {product.isPromo && product.compareAtPrice > product.price ? (
                <>
                  <span className="font-sans text-2xl font-bold text-[var(--color-text-main)]">${product.price?.toLocaleString('es-AR')} USD</span>
                  <span className="font-sans text-lg text-[var(--color-text-muted)] line-through">${product.compareAtPrice?.toLocaleString('es-AR')} USD</span>
                </>
              ) : (
                <span className="font-sans text-2xl font-bold text-[var(--color-text-main)]">${product.price?.toLocaleString('es-AR')} USD</span>
              )}
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mb-6">Impuestos incluidos</p>

            <p className="text-[15px] leading-relaxed text-[var(--color-text-muted)] italic mb-8">
              {product.description || 'Una pieza versátil con caída sublime, diseñada meticulosamente para elevar tus esenciales del día a día.'}
            </p>

            {/* Colors */}
            {product.inventory?.length > 0 && (
              <div className="mb-8">
                <div className="text-[11px] uppercase tracking-widest font-semibold text-[var(--color-text-muted)] mb-3">
                  COLOR: <span className="text-[var(--color-text-main)]">{currentColor.color}</span>
                </div>
                <div className="flex gap-3">
                  {product.inventory.map((inv, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleColorChange(idx)}
                      title={inv.color}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${idx === selectedColorIdx ? 'border-[var(--color-text-main)] scale-110' : 'border-transparent hover:scale-105 shadow-sm'}`}
                      style={{ backgroundColor: inv.hex || '#EBE0D6' }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-3 text-[11px] uppercase tracking-widest font-semibold">
                <span className="text-[var(--color-text-muted)]">TALLE: <span className="text-[var(--color-text-main)]">{selectedSize || 'SELECCIONAR'}</span></span>
                <button className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] underline underline-offset-4 decoration-[var(--color-border)]">Guía de Talles</button>
              </div>
              <div className="flex gap-2 flex-wrap mb-2">
                {SIZES_LIST.map((size) => {
                  const stock = currentColor.sizes?.[size] || 0;
                  const isOut = stock === 0;
                  return (
                    <button
                      key={size}
                      onClick={() => { if(!isOut) { setSelectedSize(size); setSizeError(false); setQuantity(1); } }}
                      disabled={isOut}
                      className={`h-11 px-5 border rounded-full text-xs font-bold transition-all
                        ${selectedSize === size 
                          ? 'bg-[var(--color-text-main)] text-[var(--color-on-primary)] border-[var(--color-text-main)]' 
                          : isOut 
                            ? 'bg-transparent text-[var(--color-text-light)] border-[var(--color-border)] opacity-50 cursor-not-allowed line-through' 
                            : 'bg-transparent text-[var(--color-text-main)] border-[var(--color-border)] hover:border-[var(--color-text-main)]'}`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] text-[var(--color-text-muted)] italic">Calce holgado y relajado. Recomendamos tu talle habitual.</p>
              {sizeError && <p className="text-red-700 text-xs mt-2 font-semibold">Por favor seleccioná un talle.</p>}
            </div>

            {/* CTA Row */}
            <div className="flex gap-3 mb-8">
              {/* Qty */}
              <div className="flex items-center justify-between border border-[var(--color-border)] rounded-full h-14 px-4 min-w-[120px]">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-1"
                >-</button>
                <span className="font-semibold text-sm">{quantity}</span>
                <button 
                  onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                  className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-1"
                >+</button>
              </div>

              {/* Add to Bag */}
              <button
                onClick={handleAddToCart}
                disabled={!selectedSize || currentStock <= 0}
                className={`flex-1 h-14 rounded-full uppercase tracking-widest text-xs font-bold transition-all flex justify-center items-center gap-2
                  ${!selectedSize || currentStock <= 0 ? 'bg-[var(--color-border)] text-[var(--color-text-light)] cursor-not-allowed' : 'bg-[var(--color-text-main)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-md hover:shadow-lg'}`}
              >
                {addedAnim ? <><FiCheck size={16}/> AGREGADO</> : 'AGREGAR A LA BOLSA'}
              </button>

              {/* Fav */}
              <button 
                onClick={() => setIsFavorite(!isFavorite)}
                className={`w-14 h-14 rounded-full border flex items-center justify-center transition-colors
                  ${isFavorite ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent-soft)] text-[var(--color-accent-alert)]' : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-text-main)] hover:text-[var(--color-text-main)]'}`}
              >
                <FiHeart size={20} className={isFavorite ? 'fill-current' : ''} />
              </button>
            </div>

            {/* Trust Benefits */}
            <ul className="flex flex-col gap-3 text-[13px] text-[var(--color-text-muted)] mb-8 bg-[var(--color-surface-soft)] p-5 rounded-2xl">
              <li className="flex items-center gap-3"><FiTruck size={18} className="text-[var(--color-text-main)]" /> Envío de cortesía en órdenes seleccionadas.</li>
              <li className="flex items-center gap-3"><FiRefreshCw size={18} className="text-[var(--color-text-main)]" /> 30 días para cambios y devoluciones sin costo.</li>
              <li className="flex items-center gap-3"><FiShield size={18} className="text-[var(--color-text-main)]" /> Empaque compostable e hilo de confección orgánico.</li>
            </ul>

            {/* Accordions */}
            <div className="border-t border-[var(--color-border)]">
              <Accordion title="DESCRIPCIÓN & CALCE" defaultOpen={true}>
                Un diseño atemporal estructurado con fibras naturales que aseguran transpirabilidad y movimiento fluido. Ideal para layering durante transiciones estacionales.
              </Accordion>
              <Accordion title="MATERIALES & CUIDADO">
                Confeccionado en 100% Lino Orgánico certificado. Lavar a mano con agua fría o limpieza en seco delicada. No utilizar secadora. Planchar a temperatura baja del revés.
              </Accordion>
              <Accordion title="TRAZABILIDAD & ARTESANÍA">
                Tejido originario de Normandía, Francia. Confeccionado de manera ética por artesanos en Buenos Aires, respetando prácticas de comercio justo y reduciendo la huella de carbono.
              </Accordion>
            </div>

          </div>
        </div>

        {/* ── Central Section: Fabric Manifesto ── */}
        <section className="max-w-7xl mx-auto px-6 mt-28 mb-28">
          <div className="bg-[var(--color-surface)] rounded-[2rem] p-10 md:p-16 shadow-sm border border-[var(--color-border)] flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1">
              <span className="text-[11px] uppercase tracking-widest text-[var(--color-text-muted)] font-semibold mb-4 block">MANIFIESTO TELA</span>
              <h2 className="font-serif text-4xl md:text-5xl text-[var(--color-text-main)] font-semibold leading-tight mb-6">Evoluciona con cada lavado.</h2>
              <p className="text-[15px] text-[var(--color-text-muted)] leading-relaxed mb-6">
                Creemos en la durabilidad de las fibras nobles. A diferencia de los textiles sintéticos que se deterioran con el uso, nuestro lino orgánico desarrolla una textura más suave y un carácter distintivo con cada uso y lavado.
              </p>
              <p className="text-[15px] text-[var(--color-text-muted)] leading-relaxed">
                Cada prenda es una inversión en confort transpirable que envejece con gracia, diseñada para acompañarte temporada tras temporada.
              </p>
            </div>
            <div className="flex-1 flex gap-4 h-[400px]">
              <img src="https://images.unsplash.com/photo-1599305090598-fe179d501227?auto=format&fit=crop&w=400&q=80" alt="Confección" className="w-1/2 h-full object-cover rounded-2xl" />
              <img src="https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=400&q=80" alt="Perchero Atelier" className="w-1/2 h-full object-cover rounded-2xl mt-8" />
            </div>
          </div>
        </section>

        {/* ── Related Products ── */}
        {related.length > 0 && (
          <section className="max-w-7xl mx-auto px-6 border-t border-[var(--color-border)] pt-20">
            <div className="flex justify-between items-end mb-10">
              <div>
                <span className="text-[11px] uppercase tracking-widest text-[var(--color-text-muted)] font-semibold mb-2 block">ARMONÍA EDITORIAL</span>
                <h3 className="font-serif text-3xl font-semibold text-[var(--color-text-main)]">Diseñados para combinar</h3>
              </div>
              <Link to="/catalogo" className="text-xs uppercase tracking-widest font-semibold text-[var(--color-text-main)] hover:text-[var(--color-text-muted)] transition-colors pb-1">
                VER TODA LA COLECCIÓN →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map(rp => (
                <RelatedCard key={rp._id} product={rp} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
};

export default ProductDetailPage;
