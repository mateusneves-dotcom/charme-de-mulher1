import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';

/* ---------- categorias (chave sem acento / rótulo com acento) ---------- */
const CATEGORY_META = {
  pulseiras: { label: 'Pulseiras', icon: (p) => (
    <svg viewBox="0 0 64 64" {...p}>
      <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="32" cy="11" r="2.6" fill="currentColor" />
      <circle cx="53" cy="32" r="2.6" fill="currentColor" />
      <circle cx="32" cy="53" r="2.6" fill="currentColor" />
      <circle cx="11" cy="32" r="2.6" fill="currentColor" />
    </svg>
  ) },
  colares: { label: 'Colares', icon: (p) => (
    <svg viewBox="0 0 64 64" {...p}>
      <path d="M8 13 Q32 48 56 13" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="32" cy="45" r="4.5" fill="currentColor" />
    </svg>
  ) },
  brincos: { label: 'Brincos', icon: (p) => (
    <svg viewBox="0 0 64 64" {...p}>
      <circle cx="32" cy="15" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M32 20.5 L32 38" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="32" cy="44" r="4.5" fill="currentColor" />
    </svg>
  ) },
  aneis: { label: 'Anéis', icon: (p) => (
    <svg viewBox="0 0 64 64" {...p}>
      <circle cx="32" cy="39" r="15" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M23 25 L32 9 L41 25 Z" fill="currentColor" />
    </svg>
  ) },
};
const icon = (children) => (p) => (<svg viewBox="0 0 64 64" {...p}>{children}</svg>);
CATEGORY_META.conjuntos = { label: 'Conjuntos', icon: icon(<>
  <circle cx="22" cy="24" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="42" cy="24" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <path d="M12 46 Q32 62 52 46" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="32" cy="55" r="3" fill="currentColor" />
</>) };
CATEGORY_META.piercings = { label: 'Piercings', icon: icon(<>
  <circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="32" cy="18" r="3.4" fill="currentColor" />
</>) };
CATEGORY_META.pingentes = { label: 'Pingentes', icon: icon(<>
  <circle cx="32" cy="11" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <path d="M32 14 L32 22" stroke="currentColor" strokeWidth="1.6" />
  <path d="M32 22 C44 34 44 50 32 54 C20 50 20 34 32 22 Z" fill="currentColor" />
</>) };
CATEGORY_META.tornozeleiras = { label: 'Tornozeleiras', icon: icon(<>
  <ellipse cx="32" cy="32" rx="22" ry="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="32" cy="44" r="3" fill="currentColor" />
  <circle cx="14" cy="38" r="2.4" fill="currentColor" />
  <circle cx="50" cy="38" r="2.4" fill="currentColor" />
</>) };
CATEGORY_META.broches = { label: 'Broches', icon: icon(<>
  <circle cx="32" cy="32" r="6" fill="currentColor" />
  <circle cx="32" cy="16" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="32" cy="48" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="16" cy="32" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
  <circle cx="48" cy="32" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
</>) };
const CAT_KEYS = Object.keys(CATEGORY_META);

/* categorias que NÃO podem aparecer em certos públicos (ex.: piercing não é infantil) */
const CATEGORY_BLOCKED_FOR = {
  piercings: ['infantil'],
  tornozeleiras: ['infantil', 'masculino'],
  broches: ['infantil', 'masculino'],
  pingentes: ['masculino'],
};
const isAllowed = (cat, pub) => !(CATEGORY_BLOCKED_FOR[cat] || []).includes(pub);
const norm = (t) => (t || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const PUBLICO_META = {
  feminino: { label: 'Feminino' },
  masculino: { label: 'Masculino' },
  infantil: { label: 'Infantil' },
};
const PUBLICO_KEYS = Object.keys(PUBLICO_META);

const DEFAULT_CONFIG = {
  adminPassword: 'charme2026',
  whatsappNumber: '',
  pixKey: '',
  cardPaymentLink: '',
  sobreTexto: 'Criada por Laiana e Taiana, a Charme de Mulher nasceu para oferecer semijoias delicadas que valorizam o brilho do dia a dia. Cada peça é escolhida com carinho para durar e combinar com você.',
  promoBarText: 'Frete grátis para compras acima de R$ 150',
  heroImage: '',
};

const fmt = (n) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const uid = () => Math.random().toString(36).slice(2, 10);
const onlyDigits = (s) => (s || '').replace(/\D/g, '');
const DELIVERY_FEE = 10;

const rowToConfig = (row) => ({
  adminPassword: row.admin_password || DEFAULT_CONFIG.adminPassword,
  whatsappNumber: row.whatsapp_number || '',
  pixKey: row.pix_key || '',
  cardPaymentLink: row.card_payment_link || '',
  sobreTexto: row.sobre_texto || DEFAULT_CONFIG.sobreTexto,
  promoBarText: row.promo_bar_text ?? DEFAULT_CONFIG.promoBarText,
  heroImage: row.hero_image || '',
});
const configToRow = (cfg) => ({
  admin_password: cfg.adminPassword,
  whatsapp_number: cfg.whatsappNumber,
  pix_key: cfg.pixKey,
  card_payment_link: cfg.cardPaymentLink,
  sobre_texto: cfg.sobreTexto,
  promo_bar_text: cfg.promoBarText,
  hero_image: cfg.heroImage,
});

const rowToProduct = (row) => ({ ...row, originalPrice: row.original_price ?? null, publico: row.publico || 'feminino' });
const productToRow = (p) => {
  const { originalPrice, ...rest } = p;
  return { ...rest, original_price: originalPrice ? Number(originalPrice) : null, publico: p.publico || 'feminino' };
};

function resizeImage(file, maxDim = 640, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) { height = Math.round(height * (maxDim / width)); width = maxDim; }
        else if (height > maxDim) { width = Math.round(width * (maxDim / height)); height = maxDim; }
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState(false);

  const [publico, setPublico] = useState('feminino');
  const [category, setCategory] = useState('todas');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [myOrdersOpen, setMyOrdersOpen] = useState(false);

  const isAdminHash = () => typeof window !== 'undefined' && window.location.hash === '#admin';
  const [page, setPage] = useState(() => (isAdminHash() ? 'admin-login' : 'shop'));
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [adminTab, setAdminTab] = useState('pedidos');
  const [reviews, setReviews] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);

  /* --------- acesso do lojista pelo endereço #admin --------- */
  useEffect(() => {
    const onHash = () => {
      if (isAdminHash()) setPage((p) => (p === 'admin' ? p : 'admin-login'));
      else setPage('shop');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const leaveAdmin = () => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setPage('shop');
  };

  /* --------- avaliações (carregam à parte: se a tabela ainda não existir, a loja continua normal) --------- */
  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase.from('avaliacoes').select('*').order('created_at', { ascending: false });
        if (!error && data) setReviews(data);
      } catch (e) { console.error(e); }
    })();
  }, []);
  const submitReview = async ({ nome, nota, texto, foto }) => {
    try {
      const row = { id: uid(), nome, nota, texto, foto: foto || null, aprovado: false };
      const { error } = await supabase.from('avaliacoes').insert(row);
      if (error) throw error;
      setReviews((r) => [{ ...row, created_at: new Date().toISOString() }, ...r]);
      return true;
    } catch (e) { console.error(e); return false; }
  };
  const approveReview = async (id, aprovado) => {
    const { error } = await supabase.from('avaliacoes').update({ aprovado }).eq('id', id);
    if (!error) setReviews((r) => r.map((x) => x.id === id ? { ...x, aprovado } : x));
  };
  const deleteReview = async (id) => {
    const { error } = await supabase.from('avaliacoes').delete().eq('id', id);
    if (!error) setReviews((r) => r.filter((x) => x.id !== id));
  };

  /* --------- carregar dados do Supabase --------- */
  useEffect(() => {
    (async () => {
      try {
        const [prodRes, orderRes, configRes] = await Promise.all([
          supabase.from('produtos').select('*').order('name'),
          supabase.from('pedidos').select('*').order('date', { ascending: false }),
          supabase.from('config').select('*').eq('id', 1).maybeSingle(),
        ]);
        if (prodRes.error) throw prodRes.error;
        if (orderRes.error) throw orderRes.error;
        if (configRes.error) throw configRes.error;
        setProducts((prodRes.data || []).map(rowToProduct));
        setOrders(orderRes.data || []);
        setConfig(configRes.data ? rowToConfig(configRes.data) : DEFAULT_CONFIG);
      } catch (e) {
        console.error(e);
        setStorageError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /* --------- funções de leitura/escrita --------- */
  const saveProduct = async (form) => {
    const isNew = !form.id;
    const clean = { ...form, id: isNew ? uid() : form.id, price: parseFloat(form.price) || 0, stock: parseInt(form.stock) || 0, originalPrice: form.originalPrice ? parseFloat(form.originalPrice) || null : null };
    try {
      const { error } = await supabase.from('produtos').upsert(productToRow(clean));
      if (error) throw error;
      setProducts((prev) => isNew ? [...prev, clean] : prev.map((p) => p.id === clean.id ? clean : p));
      setEditingProduct(null);
    } catch (e) { console.error(e); setStorageError(true); }
  };

  const deleteProduct = async (id) => {
    try {
      const { error } = await supabase.from('produtos').delete().eq('id', id);
      if (error) throw error;
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e) { console.error(e); setStorageError(true); }
  };

  const adjustStock = async (id, delta) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const newStock = Math.max(0, target.stock + delta);
    setProducts((prev) => prev.map((p) => p.id === id ? { ...p, stock: newStock } : p));
    try {
      const { error } = await supabase.from('produtos').update({ stock: newStock }).eq('id', id);
      if (error) throw error;
    } catch (e) { console.error(e); setStorageError(true); }
  };

  const updateOrderStatus = async (id, status) => {
    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, status } : o));
    try {
      const { error } = await supabase.from('pedidos').update({ status }).eq('id', id);
      if (error) throw error;
    } catch (e) { console.error(e); setStorageError(true); }
  };

  const saveConfig = async (next) => {
    try {
      const { error } = await supabase.from('config').update(configToRow(next)).eq('id', 1);
      if (error) throw error;
      setConfig(next);
      return true;
    } catch (e) { console.error(e); setStorageError(true); return false; }
  };

  /* --------- carrinho --------- */
  const addToCart = (product, qty = 1) => {
    setCart((c) => {
      const found = c.find((i) => i.id === product.id);
      if (found) return c.map((i) => i.id === product.id ? { ...i, qty: Math.min(i.qty + qty, product.stock) } : i);
      return [...c, { id: product.id, name: product.name, price: product.price, qty: Math.min(qty, product.stock) }];
    });
    setCartOpen(true);
  };
  const updateQty = (id, qty) => setCart((c) => c.map((i) => i.id === id ? { ...i, qty: Math.max(1, qty) } : i).filter((i) => i.qty > 0));
  const removeFromCart = (id) => setCart((c) => c.filter((i) => i.id !== id));
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const finalizeOrder = async (form) => {
    const total = cartTotal + (form.deliveryFee || 0);
    let paymentLink = null;
    let reservedId = null;
    if (form.payment === 'Cartão') {
      try {
        reservedId = uid().toUpperCase();
        const { data, error: fnError } = await supabase.functions.invoke('create-payment-link', {
          body: { orderId: reservedId, total },
        });
        if (fnError || !data?.paymentLink) throw fnError || new Error('Link não retornado');
        paymentLink = data.paymentLink;
      } catch (e) {
        console.error('Falha ao gerar link de pagamento automático:', e);
        reservedId = null;
      }
    }
    const order = { id: reservedId || uid().toUpperCase(), items: cart, total, customer: { ...form, paymentLink }, status: 'Novo', date: new Date().toISOString() };
    try {
      const { error } = await supabase.from('pedidos').insert(order);
      if (error) throw error;
      setOrders((prev) => [order, ...prev]);
      const updates = cart.map((i) => {
        const p = products.find((pp) => pp.id === i.id);
        if (!p) return Promise.resolve();
        const newStock = Math.max(0, p.stock - i.qty);
        return supabase.from('produtos').update({ stock: newStock }).eq('id', i.id);
      });
      await Promise.all(updates);
      setProducts((prev) => prev.map((p) => {
        const inCart = cart.find((i) => i.id === p.id);
        return inCart ? { ...p, stock: Math.max(0, p.stock - inCart.qty) } : p;
      }));
    } catch (e) {
      console.error(e); setStorageError(true);
    }
    setCart([]); setCheckoutOpen(false); setCartOpen(false); setConfirmedOrder(order);
  };

  const productsByPublico = products.filter((p) => (p.publico || 'feminino') === publico && isAllowed(p.category, publico));
  const visibleProducts = productsByPublico.filter((p) => category === 'todas' || p.category === category);

  if (loading) {
    return <div style={{ background: '#FBF7F2', minHeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9A7432', fontFamily: 'Jost, sans-serif' }}>Carregando…</div>;
  }

  return (
    <div className="cdm-root">
      <Style />
      {page === 'shop' && (
        <Shop
          products={visibleProducts} carouselProducts={productsByPublico} allProducts={products} publico={publico} setPublico={setPublico}
          category={category} setCategory={setCategory}
          addToCart={addToCart} cart={cart} cartOpen={cartOpen} setCartOpen={setCartOpen}
          updateQty={updateQty} removeFromCart={removeFromCart} cartTotal={cartTotal} cartCount={cartCount}
          detailProduct={detailProduct} setDetailProduct={setDetailProduct}
          checkoutOpen={checkoutOpen} setCheckoutOpen={setCheckoutOpen} finalizeOrder={finalizeOrder}
          confirmedOrder={confirmedOrder} setConfirmedOrder={setConfirmedOrder}
          myOrdersOpen={myOrdersOpen} setMyOrdersOpen={setMyOrdersOpen} orders={orders}
          goAdmin={() => setPage('admin-login')} storageError={storageError} config={config}
          reviews={reviews.filter((r) => r.aprovado)} submitReview={submitReview}
        />
      )}
      {page === 'admin-login' && (
        <AdminLogin loginPass={loginPass} setLoginPass={setLoginPass} loginError={loginError}
          onBack={leaveAdmin}
          onSubmit={() => {
            if (loginPass === config.adminPassword) { setPage('admin'); setLoginError(''); setLoginPass(''); }
            else setLoginError('Senha incorreta.');
          }}
        />
      )}
      {page === 'admin' && (
        <Admin products={products} orders={orders} config={config} adminTab={adminTab} setAdminTab={setAdminTab}
          saveProduct={saveProduct} deleteProduct={deleteProduct} adjustStock={adjustStock}
          updateOrderStatus={updateOrderStatus} saveConfig={saveConfig}
          editingProduct={editingProduct} setEditingProduct={setEditingProduct} onExit={leaveAdmin}
          reviews={reviews} approveReview={approveReview} deleteReview={deleteReview}
        />
      )}
    </div>
  );
}

/* ==================================================================== LOJA */
function ProductCard({ p, onOpen, onAdd }) {
  const meta = CATEGORY_META[p.category] || CATEGORY_META.pulseiras;
  const hasDiscount = p.originalPrice && p.originalPrice > p.price;
  const discountPct = hasDiscount ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  return (
    <article className="card" onClick={() => onOpen(p)}>
      <div className="card-visual">
        {p.image ? <img src={p.image} alt={p.name} /> : meta.icon({ className: 'card-icon' })}
        {p.stock === 0 && <span className="badge-out">Esgotado</span>}
        {hasDiscount && p.stock > 0 && <span className="badge-discount">-{discountPct}%</span>}
      </div>
      <div className="card-body">
        <span className="card-cat">{meta.label}</span>
        <h3 className="card-name">{p.name}</h3>
        <div className="card-row">
          <div className="card-price-wrap">
            {hasDiscount && <span className="card-price-old">{fmt(p.originalPrice)}</span>}
            <span className="card-price">{fmt(p.price)}</span>
          </div>
          <button className="card-add" disabled={p.stock === 0} onClick={(e) => { e.stopPropagation(); onAdd(p, 1); }}>
            {p.stock === 0 ? 'Indisponível' : 'Adicionar'}
          </button>
        </div>
      </div>
    </article>
  );
}

function CategoryCarousel({ catKey, products, onOpen, onAdd, onVerMais }) {
  const items = products.filter((p) => p.category === catKey);
  if (items.length === 0) return null;
  const meta = CATEGORY_META[catKey];
  return (
    <section className="carousel-section">
      <div className="carousel-head">
        <div>
          <span className="carousel-eyebrow">Coleção</span>
          <h2>{meta.label}</h2>
        </div>
        <button className="ver-mais-btn" onClick={() => onVerMais(catKey)}>Ver todas →</button>
      </div>
      <div className="carousel-track">
        {items.slice(0, 8).map((p) => (
          <div className="carousel-item" key={p.id}>
            <ProductCard p={p} onOpen={onOpen} onAdd={onAdd} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Shop({ products, carouselProducts, allProducts, publico, setPublico, category, setCategory, addToCart, cart, cartOpen, setCartOpen,
  updateQty, removeFromCart, cartTotal, cartCount, detailProduct, setDetailProduct,
  checkoutOpen, setCheckoutOpen, finalizeOrder, confirmedOrder, setConfirmedOrder,
  myOrdersOpen, setMyOrdersOpen, orders, goAdmin, storageError, config, reviews, submitReview }) {

  const heroRef = useRef(null);
  const [shown, setShown] = useState(12);
  const [openMenu, setOpenMenu] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navRef = useRef(null);
  const canHover = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(hover: hover)').matches;

  useEffect(() => {
    const onDown = (e) => { if (navRef.current && !navRef.current.contains(e.target)) setOpenMenu(null); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpenMenu(null); setSearchOpen(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  const goTo = (pub, cat) => {
    setPublico(pub); setCategory(cat); setOpenMenu(null);
    setTimeout(() => document.getElementById('colecao')?.scrollIntoView({ behavior: 'smooth' }), 60);
  };
  const catsOf = (pub) => CAT_KEYS.filter((c) => isAllowed(c, pub));
  const hasItems = (pub, c) => allProducts.some((p) => (p.publico || 'feminino') === pub && p.category === c);
  const q = norm(query.trim());
  const results = q
    ? allProducts.filter((p) => isAllowed(p.category, p.publico || 'feminino') && norm([p.name, p.description, (CATEGORY_META[p.category] || {}).label, (PUBLICO_META[p.publico || 'feminino'] || {}).label].join(' ')).includes(q)).slice(0, 30)
    : [];
  const waPersonalizado = config.whatsappNumber
    ? `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent('Olá! Gostaria de uma peça personalizada da Charme de Mulher.')}`
    : 'https://www.instagram.com/charmedemulher.semijoias/';
  useEffect(() => { setShown(12); }, [category, publico]);

  return (
    <div className="shop">
      {storageError && <div className="banner-warn">Não foi possível conectar ao banco de dados agora — suas alterações podem não salvar.</div>}

      {config.promoBarText && <div className="promo-bar">{config.promoBarText}</div>}

      <div className="top-sticky">
        <header className="header">
          <div className="header-left">
            <button className="search-btn" onClick={() => { setSearchOpen(true); setOpenMenu(null); }} aria-label="Buscar">
              <span>Busca</span>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 L21 21" /></svg>
            </button>
          </div>
          <div className="brand brand-center">
            <div className="logo-ring"><span>CM</span></div>
            <div className="brand-text">
              <div className="brand-name">Charme de Mulher</div>
              <div className="brand-tag">semijoias</div>
            </div>
          </div>
          <div className="header-right">
            <button className="text-link orders-desktop" onClick={() => setMyOrdersOpen(true)}>Meus pedidos</button>
            <button className="orders-icon" onClick={() => setMyOrdersOpen(true)} aria-label="Meus pedidos">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></svg>
            </button>
            <button className="cart-btn" onClick={() => setCartOpen(true)} aria-label="Abrir carrinho">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 4h2l2.4 12.4a2 2 0 0 0 2 1.6h7.2a2 2 0 0 0 2-1.6L20.4 8H6" /><circle cx="9" cy="20" r="1.3" fill="currentColor" /><circle cx="17" cy="20" r="1.3" fill="currentColor" /></svg>
              {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </button>
          </div>
        </header>

        <nav className="main-nav" ref={navRef}>
          {PUBLICO_KEYS.map((k) => {
            const cats = catsOf(k);
            return (
              <div
                key={k} className="nav-item"
                onMouseEnter={() => canHover() && setOpenMenu(k)}
                onMouseLeave={() => canHover() && setOpenMenu(null)}
              >
                <button
                  className={"nav-link" + (publico === k ? ' active' : '')}
                  aria-expanded={openMenu === k}
                  onClick={() => setOpenMenu(canHover() ? k : (openMenu === k ? null : k))}
                >
                  {PUBLICO_META[k].label}<span className="chev">▾</span>
                </button>
                {openMenu === k && (
                  <div className="nav-dropdown">
                    <button className="nav-dd-item strong" onClick={() => goTo(k, 'todas')}>Ver tudo</button>
                    {cats.map((c) => (
                      <button key={c} className={"nav-dd-item" + (hasItems(k, c) ? '' : ' soon')} onClick={() => goTo(k, c)}>
                        {CATEGORY_META[c].label}{!hasItems(k, c) && <em>em breve</em>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <a className="nav-link" href={waPersonalizado} target="_blank" rel="noopener noreferrer">Personalizado</a>
        </nav>
      </div>

      {searchOpen && (
        <div className="search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="search-panel" onClick={(e) => e.stopPropagation()}>
            <div className="search-input-row">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 L21 21" /></svg>
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome, categoria…" />
              <button className="modal-close search-close" onClick={() => setSearchOpen(false)} aria-label="Fechar busca">×</button>
            </div>
            <div className="search-results">
              {!q && <p className="search-hint">Digite o nome da peça ou a categoria (ex.: colar, anel, infantil).</p>}
              {q && results.length === 0 && <p className="search-hint">Nenhuma peça encontrada para “{query}”.</p>}
              {results.map((p) => {
                const meta = CATEGORY_META[p.category] || CATEGORY_META.pulseiras;
                return (
                  <button key={p.id} className="search-row" onClick={() => { setSearchOpen(false); setDetailProduct(p); }}>
                    <span className="search-thumb">{p.image ? <img src={p.image} alt="" /> : meta.icon({ className: 'card-icon' })}</span>
                    <span className="search-info">
                      <span className="search-name">{p.name}</span>
                      <span className="search-sub">{meta.label} · {(PUBLICO_META[p.publico || 'feminino'] || PUBLICO_META.feminino).label}</span>
                    </span>
                    <span className="search-price">{fmt(p.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {config.heroImage ? (
        <section className="hero-photo" ref={heroRef}>
          <div className="hero-photo-frame">
            <img className="hero-photo-img" src={config.heroImage} alt="Charme de Mulher — semijoias" />
            <a href="#colecao" className="hero-cta hero-photo-cta">Ver coleção</a>
          </div>
          <div className="hero-photo-text">
            <p className="hero-eyebrow">Coleção atual</p>
            <h1 className="hero-title">Semijoias que transformam qualquer look</h1>
            <p className="hero-sub">Peças folheadas a ouro, pensadas para durar e brilhar no seu dia a dia.</p>
          </div>
        </section>
      ) : (
        <section className="hero" ref={heroRef}>
          <div className="hero-ring" />
          <div className="hero-ring hero-ring-2" />
          <p className="hero-eyebrow">Coleção atual</p>
          <h1 className="hero-title">Semijoias que<br />transformam<br />qualquer look</h1>
          <p className="hero-sub">Peças folheadas a ouro, pensadas para durar e brilhar no seu dia a dia.</p>
          <a href="#colecao" className="hero-cta">Ver coleção</a>
        </section>
      )}

      <div className="trust-strip">
        <span>Pix ou cartão</span>
        <span>Entrega ou retirada</span>
        <span>Atendimento pelo WhatsApp</span>
      </div>

      {CAT_KEYS.map((k) => (
        <CategoryCarousel
          key={k} catKey={k} products={carouselProducts} onOpen={setDetailProduct} onAdd={addToCart}
          onVerMais={(catKey) => { setCategory(catKey); document.getElementById('colecao')?.scrollIntoView({ behavior: 'smooth' }); }}
        />
      ))}

      <div className="section-title" id="colecao">
        <span>Toda a coleção</span>
        <h2>Encontre a sua próxima joia</h2>
      </div>

      <nav className="filters">
        {[{ key: 'todas', label: 'Todas' }, ...CAT_KEYS.filter((k) => k === category || carouselProducts.some((p) => p.category === k)).map((k) => ({ key: k, label: CATEGORY_META[k].label }))].map((c) => (
          <button key={c.key} className={"filter-chip" + (category === c.key ? ' active' : '')} onClick={() => setCategory(c.key)}>{c.label}</button>
        ))}
      </nav>

      <section className="grid">
        {products.slice(0, shown).map((p) => (
          <ProductCard key={p.id} p={p} onOpen={setDetailProduct} onAdd={addToCart} />
        ))}
        {products.length === 0 && <p className="empty">Nenhuma peça nesta categoria no momento.</p>}
      </section>
      {products.length > shown && (
        <button className="grid-more" onClick={() => setShown((n) => n + 12)}>Ver mais peças</button>
      )}

      <ReviewsSection reviews={reviews} onSubmit={submitReview} />

      <a className="wa-float" href={config.whatsappNumber ? `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent('Olá! Vim pelo site da Charme de Mulher.')}` : 'https://www.instagram.com/charmedemulher.semijoias/'} target="_blank" rel="noopener noreferrer" aria-label="Falar no WhatsApp">
        <svg viewBox="0 0 32 32" width="30" height="30" fill="#fff" aria-hidden="true"><path d="M16.04 3C9.4 3 4 8.38 4 15.01c0 2.12.55 4.19 1.6 6.01L4 28l7.17-1.88a12.02 12.02 0 0 0 4.87 1.02h.01C22.68 27.14 28 21.76 28 15.13 28 8.5 22.68 3 16.04 3zm0 22.1h-.01a10 10 0 0 1-5.1-1.4l-.37-.22-3.78.99 1.01-3.69-.24-.38a9.95 9.95 0 0 1-1.52-5.3c0-5.5 4.5-9.97 10.03-9.97 5.52 0 10.02 4.47 10.02 9.97 0 5.5-4.5 10-10.04 10zm5.5-7.47c-.3-.15-1.78-.88-2.06-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.96 1.18-.18.2-.35.23-.65.08-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.68-2.08-.18-.3-.02-.46.13-.61.14-.13.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.08-.15-.68-1.64-.93-2.25-.24-.58-.49-.5-.68-.51h-.58c-.2 0-.53.08-.8.38-.28.3-1.05 1.03-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.12 3.23 5.14 4.53.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.08-.13-.28-.2-.58-.35z"/></svg>
      </a>
      <footer className="footer">
        <div className="logo-ring small"><span>CM</span></div>
        <p>Charme de Mulher — semijoias que transformam qualquer look.</p>
        <p className="footer-ig">@charmedemulher.semijoias</p>
      </footer>

      {detailProduct && (
        <div className="overlay" onClick={() => setDetailProduct(null)}>
          <div className="modal detail-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setDetailProduct(null)}>×</button>
            <div className="detail-visual">
              {detailProduct.image ? <img src={detailProduct.image} alt={detailProduct.name} /> : (CATEGORY_META[detailProduct.category] || CATEGORY_META.pulseiras).icon({ className: 'card-icon' })}
            </div>
            <span className="card-cat">{(CATEGORY_META[detailProduct.category] || CATEGORY_META.pulseiras).label}</span>
            <h2 className="detail-name">{detailProduct.name}</h2>
            <p className="detail-desc">{detailProduct.description}</p>
            <div className="detail-row">
              <div className="card-price-wrap">
                {detailProduct.originalPrice && detailProduct.originalPrice > detailProduct.price && (
                  <span className="card-price-old big">{fmt(detailProduct.originalPrice)}</span>
                )}
                <span className="card-price big">{fmt(detailProduct.price)}</span>
              </div>
              <span className="detail-stock">{detailProduct.stock > 0 ? `${detailProduct.stock} em estoque` : 'Esgotado'}</span>
            </div>
            <button className="hero-cta full" disabled={detailProduct.stock === 0} onClick={() => { addToCart(detailProduct, 1); setDetailProduct(null); }}>Adicionar ao carrinho</button>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="overlay" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header"><h2>Seu carrinho</h2><button className="modal-close" onClick={() => setCartOpen(false)}>×</button></div>
            {cart.length === 0 ? <p className="empty">Seu carrinho está vazio.</p> : (
              <>
                <div className="cart-items">
                  {cart.map((i) => (
                    <div key={i.id} className="cart-item">
                      <div className="cart-item-info"><span className="cart-item-name">{i.name}</span><span className="cart-item-price">{fmt(i.price)}</span></div>
                      <div className="cart-item-qty">
                        <button onClick={() => updateQty(i.id, i.qty - 1)}>−</button>
                        <span>{i.qty}</span>
                        <button onClick={() => updateQty(i.id, i.qty + 1)}>+</button>
                      </div>
                      <button className="cart-item-remove" onClick={() => removeFromCart(i.id)}>Remover</button>
                    </div>
                  ))}
                </div>
                <div className="cart-total"><span>Total</span><span>{fmt(cartTotal)}</span></div>
                <button className="hero-cta full" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Finalizar pedido</button>
              </>
            )}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="overlay" onClick={() => setCheckoutOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setCheckoutOpen(false)}>×</button>
            <CheckoutForm cartTotal={cartTotal} onSubmit={finalizeOrder} />
          </div>
        </div>
      )}

      {confirmedOrder && (
        <div className="overlay" onClick={() => setConfirmedOrder(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-icon">✓</div>
            <h2>Pedido recebido!</h2>
            <p>Número do pedido: <strong>#{confirmedOrder.id}</strong></p>

            {confirmedOrder.customer.payment === 'Pix' && config.pixKey && (
              <div className="pix-box">
                <span className="pix-label">Chave Pix da loja</span>
                <div className="pix-row">
                  <code>{config.pixKey}</code>
                  <button onClick={() => navigator.clipboard && navigator.clipboard.writeText(config.pixKey)}>Copiar</button>
                </div>
              </div>
            )}

            {confirmedOrder.customer.payment === 'Cartão' && (confirmedOrder.customer.paymentLink || config.cardPaymentLink) && (
              <div className="pix-box">
                <span className="pix-label">Pagamento com cartão</span>
                <a
                  className="hero-cta full"
                  style={{ marginTop: 8 }}
                  target="_blank" rel="noopener noreferrer"
                  href={confirmedOrder.customer.paymentLink || config.cardPaymentLink}
                >
                  Pagar com cartão de crédito ou débito
                </a>
              </div>
            )}

            <p className="confirm-note">Envie o comprovante e confirme os detalhes pelo WhatsApp da loja.</p>

            {config.whatsappNumber ? (
              <a
                className="hero-cta full whatsapp-cta"
                target="_blank" rel="noopener noreferrer"
                href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage(confirmedOrder))}`}
              >
                Enviar pedido no WhatsApp
              </a>
            ) : (
              <p className="form-err">A loja ainda não configurou o número de WhatsApp no painel.</p>
            )}

            <button className="admin-back" onClick={() => setConfirmedOrder(null)}>Continuar comprando</button>
          </div>
        </div>
      )}

      {myOrdersOpen && <MyOrdersModal orders={orders} onClose={() => setMyOrdersOpen(false)} />}
    </div>
  );
}

/* ---------- avaliações dos clientes ---------- */
function ReviewsSection({ reviews, onSubmit }) {
  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [nota, setNota] = useState(5);
  const [texto, setTexto] = useState('');
  const [foto, setFoto] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const close = () => { setOpen(false); setDone(false); setErr(''); };
  const pickPhoto = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try { setFoto(await resizeImage(f, 700, 0.8)); } catch {}
  };
  const send = async () => {
    if (!nome.trim() || !texto.trim()) { setErr('Preencha seu nome e escreva sua avaliação.'); return; }
    setSending(true); setErr('');
    const ok = await onSubmit({ nome: nome.trim(), nota, texto: texto.trim(), foto });
    setSending(false);
    if (ok) { setDone(true); setNome(''); setTexto(''); setFoto(''); setNota(5); }
    else setErr('Não foi possível enviar agora. Tente novamente em instantes.');
  };
  return (
    <section className="reviews">
      <div className="reviews-rule" />
      <h2 className="reviews-title">Avaliação dos Clientes</h2>
      {reviews.length > 0 ? (
        <div className="reviews-grid">
          {reviews.map((r) => (
            <article key={r.id} className="review-card">
              {r.foto && <img src={r.foto} alt={`Foto enviada por ${r.nome}`} className="review-photo" loading="lazy" />}
              <div className="review-name">{r.nome}</div>
              <div className="review-stars" aria-label={`${r.nota} de 5 estrelas`}>{'★'.repeat(r.nota || 5)}{'☆'.repeat(5 - (r.nota || 5))}</div>
              <p className="review-text">{r.texto}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="reviews-empty">Seja a primeira a deixar sua avaliação.</p>
      )}
      <button className="hero-cta" onClick={() => setOpen(true)}>Deixe sua avaliação</button>

      {open && (
        <div className="overlay" onClick={close}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={close}>×</button>
            {done ? (
              <div className="checkout" style={{ textAlign: 'center' }}>
                <h2>Obrigada! 💛</h2>
                <p className="admin-hint">Sua avaliação foi enviada e aparecerá na loja assim que for aprovada.</p>
                <button className="hero-cta full" onClick={close}>Fechar</button>
              </div>
            ) : (
              <div className="checkout">
                <h2>Deixe sua avaliação</h2>
                <label>Seu nome<input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como quer aparecer" maxLength={60} /></label>
                <div className="star-pick" role="radiogroup" aria-label="Nota">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" className={n <= nota ? 'on' : ''} onClick={() => setNota(n)} aria-label={`${n} estrelas`}>★</button>
                  ))}
                </div>
                <label>Sua avaliação<textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} maxLength={400} placeholder="Conte como foi sua experiência" /></label>
                <label>Foto (opcional)<input type="file" accept="image/*" onChange={pickPhoto} /></label>
                {foto && <img src={foto} alt="Prévia" className="review-preview" />}
                {err && <p className="form-err">{err}</p>}
                <button className="hero-cta full" onClick={send} disabled={sending}>{sending ? 'Enviando…' : 'Enviar avaliação'}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function buildWhatsAppMessage(order) {
  const items = order.items.map((i) => `${i.qty}x ${i.name} (${fmt(i.price * i.qty)})`).join('\n');
  const entregaLinha = order.customer.deliveryMethod === 'retirada'
    ? 'Retirada no local'
    : `Entrega — Endereço: ${order.customer.address} (taxa de entrega: ${fmt(order.customer.deliveryFee || 0)})`;
  return `Olá! Fiz o pedido #${order.id} na Charme de Mulher:\n${items}\nTotal: ${fmt(order.total)}\nForma de pagamento: ${order.customer.payment}\nNome: ${order.customer.name}\n${entregaLinha}`;
}

function MyOrdersModal({ orders, onClose }) {
  const [phone, setPhone] = useState('');
  const [searched, setSearched] = useState(false);
  const matches = orders.filter((o) => searched && onlyDigits(o.customer.phone) === onlyDigits(phone) && onlyDigits(phone).length > 0);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <h2>Meus pedidos</h2>
        <p className="admin-login-sub">Digite o WhatsApp usado na compra para ver o andamento dos seus pedidos.</p>
        <label>WhatsApp<input value={phone} onChange={(e) => { setPhone(e.target.value); setSearched(false); }} placeholder="(99) 99999-9999" /></label>
        <button className="hero-cta full" onClick={() => setSearched(true)}>Buscar</button>
        {searched && matches.length === 0 && <p className="empty">Nenhum pedido encontrado para esse número.</p>}
        {matches.length > 0 && (
          <div className="my-orders-list">
            {matches.map((o) => (
              <div key={o.id} className="order-card">
                <div className="my-order-row"><span>#{o.id}</span><span>{fmt(o.total)}</span><span className="status-pill">{o.status}</span></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CheckoutForm({ cartTotal, onSubmit }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('entrega');
  const [payment, setPayment] = useState('Pix');
  const [err, setErr] = useState('');
  const deliveryFee = deliveryMethod === 'entrega' ? DELIVERY_FEE : 0;
  const finalTotal = cartTotal + deliveryFee;
  const submit = () => {
    if (!name.trim() || !phone.trim()) { setErr('Preencha nome e telefone para continuar.'); return; }
    if (deliveryMethod === 'entrega' && !address.trim()) { setErr('Preencha o endereço de entrega.'); return; }
    onSubmit({ name, phone, address: deliveryMethod === 'entrega' ? address : '', deliveryMethod, deliveryFee, payment });
  };
  return (
    <div className="checkout">
      <h2>Finalizar pedido</h2>
      <label>Nome completo<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" /></label>
      <label>WhatsApp<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(99) 99999-9999" /></label>
      <label>Como deseja receber?
        <select value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value)}>
          <option value="entrega">Entrega (+ {fmt(DELIVERY_FEE)})</option>
          <option value="retirada">Retirada no local</option>
        </select>
      </label>
      {deliveryMethod === 'entrega' && (
        <label>Endereço de entrega<input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número, bairro, cidade" /></label>
      )}
      <label>Forma de pagamento
        <select value={payment} onChange={(e) => setPayment(e.target.value)}>
          <option>Pix</option><option>Cartão</option>
        </select>
      </label>
      {err && <p className="form-err">{err}</p>}
      <div className="checkout-total"><span>Subtotal</span><span>{fmt(cartTotal)}</span></div>
      {deliveryMethod === 'entrega' && (
        <div className="checkout-total"><span>Taxa de entrega</span><span>{fmt(deliveryFee)}</span></div>
      )}
      <div className="checkout-total"><span>Total</span><span>{fmt(finalTotal)}</span></div>
      <button className="hero-cta full" onClick={submit}>Confirmar pedido</button>
    </div>
  );
}

function AdminLogin({ loginPass, setLoginPass, loginError, onBack, onSubmit }) {
  return (
    <div className="admin-login">
      <div className="logo-ring"><span>CM</span></div>
      <h1>Área do lojista</h1>
      <p className="admin-login-sub">Entre com a senha de administração para gerenciar produtos e pedidos.</p>
      <input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSubmit()} placeholder="Senha" className="admin-login-input" />
      {loginError && <p className="form-err">{loginError}</p>}
      <button className="hero-cta full" onClick={onSubmit}>Entrar</button>
      <button className="admin-back" onClick={onBack}>Voltar para a loja</button>
    </div>
  );
}

/* ==================================================================== ADMIN */
function Admin({ products, orders, config, adminTab, setAdminTab, saveProduct, deleteProduct, adjustStock, updateOrderStatus, saveConfig, editingProduct, setEditingProduct, onExit, reviews, approveReview, deleteReview }) {
  const blankProduct = { id: '', name: '', category: CAT_KEYS[0], publico: 'feminino', price: '', originalPrice: '', stock: '', image: '', description: '' };

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total), 0);
  const lowStock = products.filter((p) => p.stock <= 3);

  return (
    <div className="admin">
      <header className="admin-header">
        <div className="brand">
          <div className="logo-ring small"><span>CM</span></div>
          <div className="brand-text"><div className="brand-name">Painel do lojista</div><div className="brand-tag">Charme de Mulher</div></div>
        </div>
        <button className="admin-back" onClick={onExit}>Sair para a loja</button>
      </header>

      <div className="admin-stats">
        <div className="stat"><span className="stat-label">Pedidos</span><span className="stat-value">{orders.length}</span></div>
        <div className="stat"><span className="stat-label">Faturamento</span><span className="stat-value">{fmt(totalRevenue)}</span></div>
        <div className="stat"><span className="stat-label">Produtos</span><span className="stat-value">{products.length}</span></div>
        <div className="stat"><span className="stat-label">Estoque baixo</span><span className="stat-value">{lowStock.length}</span></div>
      </div>

      <nav className="admin-tabs">
        <button className={adminTab === 'pedidos' ? 'active' : ''} onClick={() => setAdminTab('pedidos')}>Pedidos</button>
        <button className={adminTab === 'produtos' ? 'active' : ''} onClick={() => setAdminTab('produtos')}>Produtos e estoque</button>
        <button className={adminTab === 'avaliacoes' ? 'active' : ''} onClick={() => setAdminTab('avaliacoes')}>Avaliações{reviews.filter((r) => !r.aprovado).length > 0 ? ` (${reviews.filter((r) => !r.aprovado).length})` : ''}</button>
        <button className={adminTab === 'config' ? 'active' : ''} onClick={() => setAdminTab('config')}>Configurações</button>
      </nav>

      {adminTab === 'pedidos' && (
        <section className="admin-orders">
          {orders.length === 0 && <p className="empty">Nenhum pedido ainda.</p>}
          {orders.map((o) => (
            <details key={o.id} className="order-card">
              <summary>
                <span>#{o.id} — {o.customer.name}</span>
                <span>{fmt(o.total)}</span>
                <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)} onClick={(e) => e.stopPropagation()}>
                  <option>Novo</option><option>Em preparo</option><option>Enviado</option><option>Entregue</option><option>Cancelado</option>
                </select>
              </summary>
              <div className="order-detail">
                <p><strong>WhatsApp:</strong> {o.customer.phone}</p>
                {o.customer.deliveryMethod === 'retirada' ? (
                  <p><strong>Recebimento:</strong> Retirada no local</p>
                ) : (
                  <>
                    <p><strong>Recebimento:</strong> Entrega (taxa: {fmt(o.customer.deliveryFee || 0)})</p>
                    <p><strong>Endereço:</strong> {o.customer.address}</p>
                  </>
                )}
                <p><strong>Pagamento:</strong> {o.customer.payment}</p>
                {o.customer.payment === 'Cartão' && (o.customer.paymentLink || config.cardPaymentLink) && (
                  <p><strong>Link de pagamento:</strong> <a href={o.customer.paymentLink || config.cardPaymentLink} target="_blank" rel="noopener noreferrer">{o.customer.paymentLink || config.cardPaymentLink}</a></p>
                )}
                <ul>{o.items.map((i) => <li key={i.id}>{i.qty}x {i.name} — {fmt(i.price * i.qty)}</li>)}</ul>
              </div>
            </details>
          ))}
        </section>
      )}

      {adminTab === 'produtos' && (
        <section className="admin-products">
          <button className="hero-cta" onClick={() => setEditingProduct(blankProduct)}>+ Novo produto</button>
          <p className="admin-hint">Use os botões − / + para ajustar o estoque rapidamente quando vender pelo Instagram ou outro canal.</p>
          <div className="admin-product-list">
            {products.map((p) => {
              const meta = CATEGORY_META[p.category] || CATEGORY_META.pulseiras;
              return (
                <div key={p.id} className="admin-product-row">
                  <div className="admin-product-visual">{p.image ? <img src={p.image} alt={p.name} /> : meta.icon({ className: 'card-icon' })}</div>
                  <div className="admin-product-info"><span className="card-name">{p.name}</span><span className="card-cat">{meta.label} · {(PUBLICO_META[p.publico] || PUBLICO_META.feminino).label}</span></div>
                  <span>{fmt(p.price)}</span>
                  <div className="stock-adjust">
                    <button onClick={() => adjustStock(p.id, -1)} title="Registrar venda fora do site">−</button>
                    <span className={p.stock <= 3 ? 'stock-low' : ''}>{p.stock} un.</span>
                    <button onClick={() => adjustStock(p.id, 1)} title="Repor estoque">+</button>
                  </div>
                  <div className="admin-product-actions">
                    <button onClick={() => setEditingProduct(p)}>Editar</button>
                    <button onClick={() => deleteProduct(p.id)}>Excluir</button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {adminTab === 'avaliacoes' && (
        <section className="admin-products">
          <p className="admin-hint">As avaliações enviadas pelos clientes ficam aqui aguardando. Só aparecem na loja depois que você aprovar.</p>
          {reviews.length === 0 && <p className="admin-hint">Nenhuma avaliação ainda.</p>}
          <div className="admin-product-list">
            {reviews.map((r) => (
              <div key={r.id} className="review-admin-row">
                {r.foto ? <img src={r.foto} alt="" className="review-admin-img" /> : <div className="review-admin-img empty">★</div>}
                <div className="review-admin-body">
                  <strong>{r.nome}</strong> <span className="review-stars">{'★'.repeat(r.nota || 5)}</span>
                  <p>{r.texto}</p>
                  <span className={r.aprovado ? 'rv-tag ok' : 'rv-tag wait'}>{r.aprovado ? 'Publicada' : 'Aguardando aprovação'}</span>
                </div>
                <div className="review-admin-actions">
                  <button className="hero-cta" onClick={() => approveReview(r.id, !r.aprovado)}>{r.aprovado ? 'Ocultar' : 'Aprovar'}</button>
                  <button className="admin-back" onClick={() => { if (window.confirm('Excluir esta avaliação?')) deleteReview(r.id); }}>Excluir</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {adminTab === 'config' && <SettingsForm config={config} onSave={saveConfig} />}

      {editingProduct && (
        <div className="overlay" onClick={() => setEditingProduct(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setEditingProduct(null)}>×</button>
            <ProductForm product={editingProduct} onSave={saveProduct} />
          </div>
        </div>
      )}
    </div>
  );
}

function ProductForm({ product, onSave }) {
  const [form, setForm] = useState(product);
  const [uploading, setUploading] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploading(true);
    try { set('image', await resizeImage(file)); } catch {} finally { setUploading(false); }
  };

  return (
    <div className="checkout">
      <h2>{product.id ? 'Editar produto' : 'Novo produto'}</h2>
      <label>Nome<input value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label>Público
        <select value={form.publico || 'feminino'} onChange={(e) => {
          const pub = e.target.value;
          setForm((f) => ({ ...f, publico: pub, category: isAllowed(f.category, pub) ? f.category : CAT_KEYS.find((c) => isAllowed(c, pub)) }));
        }}>
          {PUBLICO_KEYS.map((k) => <option key={k} value={k}>{PUBLICO_META[k].label}</option>)}
        </select>
      </label>
      <label>Categoria
        <select value={form.category} onChange={(e) => set('category', e.target.value)}>
          {CAT_KEYS.filter((k) => isAllowed(k, form.publico || 'feminino')).map((k) => <option key={k} value={k}>{CATEGORY_META[k].label}</option>)}
        </select>
      </label>
      <label>Preço (R$)<input type="number" step="0.01" value={form.price} onChange={(e) => set('price', e.target.value)} /></label>
      <label>Preço original (opcional — preencha para mostrar desconto)<input type="number" step="0.01" value={form.originalPrice || ''} onChange={(e) => set('originalPrice', e.target.value)} placeholder="Deixe em branco se não houver desconto" /></label>
      <label>Estoque<input type="number" value={form.stock} onChange={(e) => set('stock', e.target.value)} /></label>
      <label>Foto do produto
        <input type="file" accept="image/*" onChange={handleFile} />
      </label>
      {uploading && <p className="admin-hint">Enviando foto…</p>}
      {form.image && (
        <div className="upload-preview-wrap">
          <img src={form.image} alt="preview" className="upload-preview" />
          <button type="button" className="text-link" onClick={() => set('image', '')}>Remover foto</button>
        </div>
      )}
      <label>Ou cole o link de uma imagem<input value={form.image && form.image.startsWith('data:') ? '' : form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://..." /></label>
      <label>Descrição<textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} /></label>
      <button className="hero-cta full" onClick={() => onSave(form)}>Salvar produto</button>
    </div>
  );
}

function SettingsForm({ config, onSave }) {
  const [whatsapp, setWhatsapp] = useState(config.whatsappNumber);
  const [pix, setPix] = useState(config.pixKey);
  const [cardLink, setCardLink] = useState(config.cardPaymentLink);
  const [about, setAbout] = useState(config.sobreTexto);
  const [promoBarText, setPromoBarText] = useState(config.promoBarText || '');
  const [heroImage, setHeroImage] = useState(config.heroImage || '');
  const [uploadingHero, setUploadingHero] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passErr, setPassErr] = useState('');
  const [passMsg, setPassMsg] = useState('');

  const handleHeroFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploadingHero(true);
    try { setHeroImage(await resizeImage(file, 1200, 0.85)); } catch {} finally { setUploadingHero(false); }
  };

  const saveGeneral = async () => {
    const ok = await onSave({ ...config, whatsappNumber: onlyDigits(whatsapp), pixKey: pix, cardPaymentLink: cardLink, sobreTexto: about, promoBarText, heroImage });
    if (ok) {
      setSavedMsg('Configurações salvas.');
    } else {
      setSavedMsg('Erro ao salvar — verifique a conexão com o banco de dados.');
    }
    setTimeout(() => setSavedMsg(''), 3500);
  };

  const changePassword = async () => {
    setPassMsg('');
    if (curPass !== config.adminPassword) { setPassErr('Senha atual incorreta.'); return; }
    if (newPass.length < 4) { setPassErr('A nova senha precisa ter ao menos 4 caracteres.'); return; }
    if (newPass !== confirmPass) { setPassErr('As senhas não coincidem.'); return; }
    await onSave({ ...config, adminPassword: newPass });
    setPassErr(''); setPassMsg('Senha alterada com sucesso.');
    setCurPass(''); setNewPass(''); setConfirmPass('');
  };

  return (
    <section className="admin-settings">
      <div className="settings-block">
        <h3>Loja</h3>
        <label>Número de WhatsApp da loja (só números, com DDI+DDD)<input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="5571999999999" /></label>
        <label>Chave Pix<input value={pix} onChange={(e) => setPix(e.target.value)} placeholder="CPF, e-mail, telefone ou chave aleatória" /></label>
        <label>Link de pagamento (cartão de crédito/débito)<input value={cardLink} onChange={(e) => setCardLink(e.target.value)} placeholder="https://... (Mercado Pago, InfinitePay, PagSeguro, etc.)" /></label>
        <label>Texto da seção "Sobre"<textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={4} /></label>
        <label>Texto da barra promocional (topo do site)<input value={promoBarText} onChange={(e) => setPromoBarText(e.target.value)} placeholder="Ex: Frete grátis acima de R$ 150 — deixe em branco para ocultar" /></label>
        <label>Imagem do banner principal
          <input type="file" accept="image/*" onChange={handleHeroFile} />
        </label>
        {uploadingHero && <p className="admin-hint">Enviando imagem…</p>}
        {heroImage && (
          <div className="upload-preview-wrap">
            <img src={heroImage} alt="preview do banner" className="upload-preview" />
            <button type="button" className="text-link" onClick={() => setHeroImage('')}>Remover imagem (volta ao fundo decorativo)</button>
          </div>
        )}
        {savedMsg && <p className="save-msg">{savedMsg}</p>}
        <button className="hero-cta" onClick={saveGeneral}>Salvar configurações</button>
      </div>

      <div className="settings-block">
        <h3>Alterar senha do painel</h3>
        <label>Senha atual<input type="password" value={curPass} onChange={(e) => setCurPass(e.target.value)} /></label>
        <label>Nova senha<input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} /></label>
        <label>Confirmar nova senha<input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} /></label>
        {passErr && <p className="form-err">{passErr}</p>}
        {passMsg && <p className="save-msg">{passMsg}</p>}
        <button className="hero-cta" onClick={changePassword}>Alterar senha</button>
      </div>
    </section>
  );
}

/* ==================================================================== ESTILO */
function Style() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500;600&display=swap');

      .cdm-root { --bg:#FBF7F2; --bg-soft:#FFFFFF; --blush:#F5E6E0; --line:#EBDFD2; --line-strong:#DCCBB8; --field:#FBF7F2; --gold:#9A7432; --gold-soft:#C4A265; --cream:#3A2E29; --muted:#85766D; --rose:#C4837C; --danger:#B4533F;
        font-family:'Jost',sans-serif; background:var(--bg); color:var(--cream); min-height:100vh; -webkit-font-smoothing:antialiased; }
      .cdm-root * { box-sizing:border-box; }
      .cdm-root h1,.cdm-root h2,.cdm-root h3 { font-family:'Cormorant Garamond',serif; font-weight:500; margin:0; }
      .cdm-root button { font-family:'Jost',sans-serif; cursor:pointer; }
      .cdm-root input,.cdm-root select,.cdm-root textarea { font-family:'Jost',sans-serif; }

      .banner-warn { background:#F3DDD3; color:#7A3E2E; text-align:center; padding:8px; font-size:13px; }

      .promo-bar { background:var(--cream); color:#F7EBD6; text-align:center; padding:9px 16px; font-size:12px; letter-spacing:1.2px; text-transform:uppercase; font-weight:400; }

      .top-sticky { position:sticky; top:0; z-index:30; background:rgba(251,247,242,0.96); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); border-bottom:1px solid var(--line); }
      .header { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; padding:14px 28px 10px; }
      .header-left { justify-self:start; }
      .header-right { justify-self:end; display:flex; align-items:center; gap:16px; }
      .brand-center { justify-self:center; }
      .search-btn { display:flex; align-items:center; gap:8px; background:none; border:none; color:var(--cream); font-size:14px; padding:6px 0; }
      .search-btn:hover { color:var(--gold); }
      .orders-icon { display:none; background:none; border:none; color:var(--cream); padding:6px; }
      .main-nav { display:flex; justify-content:center; gap:clamp(22px,6vw,64px); padding:0 20px; border-top:1px solid var(--line); }
      .nav-item { position:relative; }
      .nav-link { background:none; border:none; border-bottom:2px solid transparent; color:var(--cream); font-size:14px; letter-spacing:0.4px; padding:13px 2px 11px; text-decoration:none; display:inline-flex; align-items:center; gap:6px; transition:color .2s, border-color .2s; }
      .nav-link:hover, .nav-link.active { color:var(--gold); border-bottom-color:var(--gold-soft); }
      .chev { font-size:9px; opacity:0.7; }
      .nav-dropdown { position:absolute; top:100%; left:50%; transform:translateX(-50%); min-width:210px; background:#fff; border:1px solid var(--line); border-radius:14px; box-shadow:0 18px 40px -18px rgba(58,46,41,0.35); padding:8px; z-index:40; display:flex; flex-direction:column; }
      .nav-dd-item { background:none; border:none; text-align:left; padding:10px 14px; border-radius:8px; font-size:14px; color:var(--cream); }
      .nav-dd-item:hover { background:var(--blush); }
      .nav-dd-item.strong { color:var(--gold); font-weight:500; border-bottom:1px solid var(--line); border-radius:8px 8px 0 0; margin-bottom:4px; }
      .nav-dd-item.soon { color:var(--muted); }
      .nav-dd-item em { font-style:normal; font-size:10px; letter-spacing:1px; text-transform:uppercase; color:var(--gold-soft); margin-left:8px; }
      .nav-dd-empty { padding:12px 14px; font-size:13px; color:var(--muted); }

      .search-overlay { position:fixed; inset:0; background:rgba(58,46,41,0.45); z-index:60; display:flex; justify-content:center; align-items:flex-start; padding:70px 16px 16px; }
      .search-panel { background:#fff; border-radius:18px; max-width:560px; width:100%; max-height:calc(100vh - 100px); display:flex; flex-direction:column; overflow:hidden; box-shadow:0 30px 60px -20px rgba(58,46,41,0.4); }
      .search-input-row { display:flex; align-items:center; gap:10px; padding:14px 18px; border-bottom:1px solid var(--line); color:var(--muted); }
      .search-input-row input { flex:1; border:none; outline:none; font-size:16px; background:transparent; color:var(--cream); min-width:0; }
      .search-input-row .search-close { position:static; font-size:26px; padding:0 4px; }
      .search-results { overflow-y:auto; padding:8px; }
      .search-hint { padding:18px; color:var(--muted); font-size:14px; margin:0; }
      .search-row { display:flex; align-items:center; gap:12px; width:100%; background:none; border:none; text-align:left; padding:8px; border-radius:10px; color:var(--cream); }
      .search-row:hover { background:var(--blush); }
      .search-thumb { width:54px; height:54px; border-radius:8px; overflow:hidden; flex-shrink:0; display:flex; align-items:center; justify-content:center; background:linear-gradient(145deg,#F7ECE6,#EFE1D4); }
      .search-thumb img { width:100%; height:100%; object-fit:cover; }
      .search-thumb .card-icon { width:26px; height:26px; }
      .search-info { flex:1; display:flex; flex-direction:column; min-width:0; }
      .search-name { font-family:'Cormorant Garamond',serif; font-size:18px; line-height:1.15; }
      .search-sub { font-size:11px; letter-spacing:1px; text-transform:uppercase; color:var(--gold); margin-top:2px; }
      .search-price { font-size:14px; font-weight:500; }
      .brand { display:flex; align-items:center; gap:12px; }
      .header-actions { display:flex; align-items:center; gap:18px; }
      .text-link { background:none; border:none; color:var(--muted); font-size:13px; text-decoration:underline; text-underline-offset:3px; white-space:nowrap; }
      .logo-ring { width:50px; height:50px; border-radius:50%; border:1.5px solid #C9A567; display:flex; align-items:center; justify-content:center; color:#D8B572; font-family:'Cormorant Garamond',serif; font-size:20px; font-weight:600; letter-spacing:1px; flex-shrink:0; background:#14110E; box-shadow:0 0 0 3px #fff, 0 0 0 4px rgba(201,165,103,0.45); }
      .logo-ring.small { width:38px; height:38px; font-size:15px; }
      .brand-name { font-family:'Cormorant Garamond',serif; font-size:23px; letter-spacing:0.4px; line-height:1.1; }
      .brand-tag { font-size:10.5px; letter-spacing:4px; text-transform:uppercase; color:var(--gold); margin-top:2px; }
      .cart-btn { position:relative; background:var(--gold); border:1px solid var(--gold); color:#fff; width:42px; height:42px; border-radius:50%; display:flex; align-items:center; justify-content:center; transition:border-color .2s; }
      .cart-btn:hover { background:#84622A; border-color:#84622A; }
      .cart-count { position:absolute; top:-5px; right:-5px; background:#14110E; color:#D8B572; border:1px solid #C9A567; font-size:11px; width:19px; height:19px; border-radius:50%; display:flex; align-items:center; justify-content:center; }

      .hero { position:relative; text-align:center; padding:90px 24px 70px; overflow:hidden; background:linear-gradient(180deg,#F5E6E0 0%, #FBF7F2 100%); }
      .hero-ring { position:absolute; border:1px solid rgba(196,162,101,0.35); border-radius:50%; width:460px; height:460px; top:-150px; left:50%; transform:translateX(-50%); animation:spin 60s linear infinite; }
      .hero-ring-2 { width:330px; height:330px; top:-85px; animation-duration:80s; animation-direction:reverse; border-color:rgba(196,162,101,0.22); }
      @keyframes spin { from{transform:translateX(-50%) rotate(0deg);} to{transform:translateX(-50%) rotate(360deg);} }
      @media (prefers-reduced-motion: reduce) { .hero-ring { animation:none; } }
      .hero-eyebrow { position:relative; letter-spacing:5px; text-transform:uppercase; font-size:11px; color:var(--gold); margin-bottom:18px; }
      .cdm-root .hero-title { position:relative; font-size:clamp(36px,5.4vw,64px); line-height:1.08; margin-bottom:20px; font-weight:500; }
      .hero-sub { position:relative; color:var(--muted); max-width:440px; margin:0 auto 30px; font-size:16px; line-height:1.6; font-weight:300; }
      .hero-cta { position:relative; display:inline-block; background:var(--gold); color:#fff; border:none; padding:14px 36px; border-radius:999px; font-size:12.5px; letter-spacing:2px; text-transform:uppercase; text-decoration:none; font-weight:500; transition:background .2s, transform .2s; }
      .hero-cta:hover { background:#84622A; transform:translateY(-1px); }
      .hero-cta.full { display:block; width:100%; text-align:center; margin-top:14px; }
      .hero-cta:disabled { opacity:0.4; cursor:not-allowed; }
      .whatsapp-cta { background:#3EA25E; color:#fff; }

      .hero-image-mode { padding:0; min-height:clamp(460px,70vh,660px); display:flex; align-items:center; justify-content:center; background:#3A2E29; }
      .hero-bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 30%; z-index:0; }
      .hero-scrim { position:absolute; inset:0; background:linear-gradient(180deg, rgba(58,46,41,0.30) 0%, rgba(58,46,41,0.45) 55%, rgba(58,46,41,0.72) 100%); z-index:1; }
      .hero-image-content { position:relative; z-index:2; width:100%; padding:60px 24px; }
      .hero-image-mode .hero-eyebrow { color:#F0DDB8; }
      .hero-image-mode .hero-title { color:#fff; text-shadow:0 2px 24px rgba(0,0,0,0.25); }
      .hero-image-mode .hero-sub { color:rgba(255,255,255,0.9); }
      
      .trust-strip { display:flex; justify-content:center; gap:10px 34px; flex-wrap:wrap; padding:16px 20px; background:#fff; border-bottom:1px solid var(--line); font-size:11.5px; letter-spacing:1.6px; text-transform:uppercase; color:var(--muted); }
      .trust-strip span::before { content:'✦'; color:var(--gold-soft); margin-right:9px; font-size:9px; }

      .publico-tabs { display:flex; gap:clamp(22px,6vw,56px); justify-content:center; padding:44px 20px 6px; }
      .publico-tab { background:none; border:none; border-bottom:2px solid transparent; color:var(--muted); padding:4px 2px 8px; font-family:'Cormorant Garamond',serif !important; font-size:clamp(21px,3.4vw,28px); letter-spacing:0.5px; transition:color .2s, border-color .2s; }
      .publico-tab:hover { color:var(--cream); }
      .publico-tab.active { color:var(--cream); border-bottom-color:var(--gold-soft); }

      .about { max-width:620px; margin:0 auto; text-align:center; padding:26px 24px 34px; }
      .about::before { content:''; display:block; width:44px; height:1px; background:var(--gold-soft); margin:0 auto 22px; }
      .about p { font-family:'Cormorant Garamond',serif; font-size:21px; line-height:1.65; color:var(--muted); font-style:italic; margin:0; }

      .carousel-section { padding:30px 0 26px; max-width:1240px; margin:0 auto; }
      .carousel-head { display:flex; justify-content:space-between; align-items:flex-end; gap:16px; padding:0 28px; margin-bottom:20px; }
      .carousel-eyebrow { display:block; font-size:10.5px; letter-spacing:4px; text-transform:uppercase; color:var(--gold); margin-bottom:6px; }
      .carousel-head h2 { font-size:clamp(28px,4vw,38px); letter-spacing:0.3px; }
      .ver-mais-btn { background:var(--gold); border:1px solid var(--gold); color:#fff; padding:9px 20px; border-radius:999px; font-size:11.5px; letter-spacing:1.6px; text-transform:uppercase; white-space:nowrap; transition:background .2s; }
      .ver-mais-btn:hover { background:#84622A; border-color:#84622A; }
      .carousel-track { display:flex; gap:20px; overflow-x:auto; padding:6px 28px 18px; scroll-snap-type:x proximity; scroll-padding-left:28px; -webkit-overflow-scrolling:touch; scrollbar-width:thin; scrollbar-color:var(--line-strong) transparent; }
      .carousel-track::-webkit-scrollbar { height:5px; }
      .carousel-track::-webkit-scrollbar-thumb { background:var(--line-strong); border-radius:4px; }
      .carousel-item { flex:0 0 clamp(180px,22vw,248px); scroll-snap-align:start; }
      .carousel-item .card { height:100%; }

      .section-title { text-align:center; padding:56px 20px 22px; }
      .section-title span { display:block; font-size:10.5px; letter-spacing:4px; text-transform:uppercase; color:var(--gold); margin-bottom:8px; }
      .section-title h2 { font-size:clamp(28px,4vw,40px); }

      .filters { display:flex; gap:10px; justify-content:center; flex-wrap:wrap; padding:0 20px 30px; }
      .filter-chip { background:#fff; border:1px solid var(--gold-soft); color:var(--gold); padding:9px 20px; border-radius:999px; font-size:12.5px; letter-spacing:0.8px; transition:all .2s; }
      .filter-chip:hover { border-color:var(--gold); background:#FBF1DF; }
      .filter-chip.active { border-color:var(--gold); background:var(--gold); color:#fff; }

      .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(clamp(160px,42vw,250px),1fr)); gap:clamp(14px,2.4vw,26px); padding:0 28px 30px; max-width:1240px; margin:0 auto; }
      .grid-more { display:block; margin:6px auto 70px; background:var(--gold); border:1px solid var(--gold); color:#fff; padding:13px 34px; border-radius:999px; font-size:12px; letter-spacing:2px; text-transform:uppercase; transition:all .2s; }
      .grid-more:hover { background:#84622A; border-color:#84622A; }

      .card { background:var(--bg-soft); border:1px solid var(--line); border-radius:16px; overflow:hidden; cursor:pointer; transition:transform .25s, box-shadow .25s, border-color .25s; }
      .card:hover { transform:translateY(-4px); box-shadow:0 14px 30px -14px rgba(58,46,41,0.28); border-color:var(--gold-soft); }
      .card-visual { position:relative; aspect-ratio:4/5; display:flex; align-items:center; justify-content:center; background:linear-gradient(145deg,#F7ECE6,#EFE1D4); overflow:hidden; }
      .card-visual img { width:100%; height:100%; object-fit:cover; transition:transform .5s; }
      .card:hover .card-visual img { transform:scale(1.05); }
      .card-icon { width:56px; height:56px; color:var(--gold-soft); }
      .badge-out { position:absolute; top:12px; right:12px; background:#fff; color:var(--danger); font-size:10px; padding:4px 10px; border-radius:999px; letter-spacing:0.6px; text-transform:uppercase; }
      .badge-discount { position:absolute; top:12px; left:12px; background:var(--rose); color:#fff; font-size:11px; font-weight:500; padding:4px 10px; border-radius:999px; letter-spacing:0.4px; }
      .card-body { padding:14px 16px 16px; }
      .card-cat { font-size:10px; letter-spacing:2.4px; text-transform:uppercase; color:var(--gold); }
      .card-name { font-size:19px; margin:5px 0 12px; line-height:1.2; }
      .card-row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .card-price-wrap { display:flex; flex-direction:column; }
      .card-price-old { font-size:12px; color:var(--muted); text-decoration:line-through; }
      .card-price-old.big { font-size:16px; }
      .card-price { font-size:16px; color:var(--cream); font-weight:500; }
      .card-price.big { font-size:28px; font-family:'Cormorant Garamond',serif; color:var(--gold); }
      .card-add { background:var(--gold); border:1px solid var(--gold); color:#fff; padding:7px 14px; font-size:11px; letter-spacing:0.6px; border-radius:999px; transition:all .2s; }
      .card-add:hover:not(:disabled) { background:#84622A; border-color:#84622A; }
      .card-add:disabled { background:#E8DED2; border-color:#E8DED2; color:#A39589; }
      .empty { text-align:center; color:var(--muted); padding:40px 0; grid-column:1/-1; }

      .footer { text-align:center; padding:48px 20px 56px; border-top:1px solid var(--line); background:var(--blush); color:var(--muted); font-size:13px; }
      .footer .logo-ring { margin:0 auto 14px; }
      .footer-ig { color:var(--gold); margin-top:4px; letter-spacing:0.5px; }
      .admin-link { background:none; border:none; color:var(--muted); text-decoration:underline; margin-top:18px; font-size:12px; }

      .overlay { position:fixed; inset:0; background:rgba(58,46,41,0.45); display:flex; align-items:center; justify-content:center; z-index:50; padding:16px; }
      .modal { background:var(--bg-soft); border:1px solid var(--line); border-radius:18px; box-shadow:0 30px 60px -20px rgba(58,46,41,0.35); padding:32px; max-width:420px; width:100%; max-height:85vh; overflow-y:auto; position:relative; }
      .modal-close { position:absolute; top:14px; right:16px; background:none; border:none; color:var(--muted); font-size:22px; line-height:1; }
      .detail-modal { text-align:left; }
      .detail-visual { aspect-ratio:1.4; display:flex; align-items:center; justify-content:center; background:linear-gradient(145deg,#F7ECE6,#EFE1D4); border-radius:4px; margin-bottom:16px; overflow:hidden; }
      .detail-visual img { width:100%; height:100%; object-fit:cover; }
      .detail-name { font-size:26px; margin:8px 0 10px; }
      .detail-desc { color:var(--muted); font-size:14px; line-height:1.6; margin-bottom:16px; }
      .detail-row { display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; }
      .detail-stock { font-size:12px; color:var(--muted); }

      .cart-drawer { box-shadow:-20px 0 50px -24px rgba(58,46,41,0.3); position:fixed; top:0; right:0; bottom:0; width:380px; max-width:92vw; background:var(--bg-soft); padding:26px; overflow-y:auto; border-left:1px solid var(--line); }
      .cart-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; }
      .cart-items { display:flex; flex-direction:column; gap:16px; margin-bottom:20px; }
      .cart-item { border-bottom:1px solid var(--line); padding-bottom:14px; }
      .cart-item-info { display:flex; justify-content:space-between; margin-bottom:8px; font-size:14px; }
      .cart-item-qty { display:flex; align-items:center; gap:12px; margin-bottom:8px; }
      .cart-item-qty button { background:none; border:1px solid var(--line-strong); color:var(--cream); width:26px; height:26px; border-radius:50%; }
      .cart-item-remove { background:none; border:none; color:var(--danger); font-size:11px; text-decoration:underline; padding:0; }
      .cart-total { display:flex; justify-content:space-between; font-size:16px; padding-top:10px; border-top:1px solid var(--line-strong); margin-bottom:6px; }

      .checkout label,.admin-login label,.admin-settings label { display:block; font-size:12px; color:var(--muted); margin-bottom:14px; }
      .checkout input,.checkout select,.checkout textarea,.admin-login-input,.admin-settings input,.admin-settings textarea { width:100%; background:var(--field); border:1px solid var(--line-strong); color:var(--cream); padding:10px 12px; border-radius:3px; margin-top:6px; font-size:14px; }
      .checkout-total { display:flex; justify-content:space-between; font-size:16px; margin:16px 0; padding-top:10px; border-top:1px solid var(--line-strong); }
      .form-err { color:var(--danger); font-size:12px; margin:-6px 0 12px; }
      .save-msg { color:#3D8A57; font-size:12px; margin:-6px 0 12px; }

      .confirm-modal { text-align:center; }
      .confirm-icon { width:48px; height:48px; border-radius:50%; border:1px solid var(--gold); color:var(--gold); display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:20px; }
      .confirm-note { color:var(--muted); font-size:13px; margin:10px 0 16px; }
      .pix-box { background:var(--field); border:1px solid var(--line-strong); border-radius:4px; padding:14px; margin-bottom:16px; text-align:left; }
      .pix-label { font-size:11px; color:var(--gold); text-transform:uppercase; letter-spacing:1px; }
      .pix-row { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:8px; }
      .pix-row code { font-size:13px; word-break:break-all; color:var(--cream); }
      .pix-row button { background:var(--gold); border:1px solid var(--gold); color:#fff; padding:5px 12px; border-radius:3px; font-size:12px; flex-shrink:0; }

      .admin-login { max-width:340px; margin:80px auto; text-align:center; padding:20px; }
      .admin-login .logo-ring { margin:0 auto 20px; }
      .admin-login h1 { font-size:26px; margin-bottom:8px; }
      .admin-login-sub { color:var(--muted); font-size:13px; margin-bottom:20px; }
      .admin-back { background:none; border:none; color:var(--muted); text-decoration:underline; margin-top:14px; font-size:12px; }

      .admin { padding:24px 28px 60px; max-width:1100px; margin:0 auto; }
      .admin-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:26px; }
      .admin-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:14px; margin-bottom:30px; }
      .stat { background:var(--bg-soft); border:1px solid var(--line); border-radius:4px; padding:16px; }
      .stat-label { display:block; font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:1px; margin-bottom:6px; }
      .stat-value { font-family:'Cormorant Garamond',serif; font-size:26px; color:var(--gold); }
      .admin-tabs { display:flex; gap:10px; margin-bottom:20px; border-bottom:1px solid var(--line); overflow-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; }
      .admin-tabs::-webkit-scrollbar { display:none; }
      .admin-tabs button { white-space:nowrap; flex-shrink:0; }
      .admin-tabs button { background:none; border:none; color:var(--muted); padding:10px 4px; margin-right:20px; border-bottom:2px solid transparent; font-size:14px; }
      .admin-tabs button.active { color:var(--gold); border-color:var(--gold); }
      .admin-hint { color:var(--muted); font-size:12px; margin:8px 0 16px; }
      .order-card { background:var(--bg-soft); border:1px solid var(--line); border-radius:4px; margin-bottom:10px; padding:14px 16px; }
      .order-card summary { display:flex; justify-content:space-between; align-items:center; gap:12px; cursor:pointer; list-style:none; font-size:14px; flex-wrap:wrap; }
      .order-card summary::-webkit-details-marker { display:none; }
      .order-card select { background:var(--field); color:var(--cream); border:1px solid var(--line-strong); padding:5px 8px; border-radius:3px; font-size:12px; }
      .order-detail { margin-top:12px; padding-top:12px; border-top:1px solid var(--line); font-size:13px; color:var(--muted); }
      .order-detail ul { margin:8px 0 0; padding-left:18px; }
      .my-order-row { display:flex; justify-content:space-between; align-items:center; font-size:13px; }
      .status-pill { background:var(--field); border:1px solid var(--gold-soft); color:var(--gold); padding:3px 10px; border-radius:12px; font-size:11px; }
      .admin-products .hero-cta { margin-bottom:10px; }
      .admin-product-list { display:flex; flex-direction:column; gap:10px; }
      .admin-product-row { display:grid; grid-template-columns:56px 1fr auto auto auto; align-items:center; gap:14px; background:var(--bg-soft); border:1px solid var(--line); border-radius:4px; padding:10px 14px; font-size:13px; }
      .admin-product-visual { width:56px; height:56px; border-radius:4px; overflow:hidden; display:flex; align-items:center; justify-content:center; background:linear-gradient(145deg,#F7ECE6,#EFE1D4); }
      .admin-product-visual img { width:100%; height:100%; object-fit:cover; }
      .admin-product-visual .card-icon { width:28px; height:28px; }
      .admin-product-info { display:flex; flex-direction:column; }
      .admin-product-actions { display:flex; gap:8px; }
      .admin-product-actions button { background:none; border:1px solid var(--line-strong); color:var(--muted); padding:5px 10px; border-radius:3px; font-size:12px; }
      .stock-adjust { display:flex; align-items:center; gap:8px; }
      .stock-adjust button { background:none; border:1px solid var(--line-strong); color:var(--cream); width:24px; height:24px; border-radius:50%; font-size:14px; line-height:1; }
      .stock-low { color:var(--danger); }
      .upload-preview-wrap { display:flex; align-items:center; gap:12px; margin:-8px 0 14px; }
      .upload-preview { width:56px; height:56px; object-fit:cover; border-radius:4px; border:1px solid var(--line-strong); }
      .admin-settings { display:flex; flex-direction:column; gap:26px; max-width:480px; }
      .settings-block { background:var(--bg-soft); border:1px solid var(--line); border-radius:4px; padding:20px; }
      .settings-block h3 { font-size:19px; margin-bottom:14px; }

      @media (max-width:640px) {
        .hero { padding:64px 20px 50px; } .header { padding:10px 14px 8px; } .search-btn span { display:none; } .orders-desktop { display:none; } .orders-icon { display:flex; } .header-right { gap:8px; } .main-nav { gap:18px; padding:0 8px; } .nav-link { font-size:13px; } .nav-dropdown { min-width:190px; } .brand-name { font-size:18px; } .brand-tag { letter-spacing:3px; } .header-actions { gap:12px; } .carousel-head { padding:0 16px; } .carousel-track { padding-left:16px; padding-right:16px; gap:14px; scroll-padding-left:16px; } .grid { padding-left:16px; padding-right:16px; } .logo-ring { width:42px; height:42px; }
        .admin-product-row { grid-template-columns:44px 1fr; }
        .admin-product-actions,.stock-adjust { grid-column:1/-1; }
      }
      @media (max-width:380px) {
        .main-nav { gap:10px; padding:0 4px; } .nav-link { font-size:12px; letter-spacing:0; gap:3px; } .carousel-head { flex-wrap:wrap; } .ver-mais-btn { padding:8px 14px; font-size:10.5px; letter-spacing:1px; } .brand-name { font-size:16px; }
      }
      @media (max-width:640px) {
        .main-nav { position:relative; } .nav-item { position:static; } .nav-dropdown { left:10px; right:10px; transform:none; min-width:0; max-height:70vh; overflow-y:auto; }
      }
      .wa-float { position:fixed; right:16px; bottom:20px; width:56px; height:56px; border-radius:50%; background:#25D366; display:flex; align-items:center; justify-content:center; box-shadow:0 6px 18px -4px rgba(0,0,0,0.35); z-index:60; transition:transform .2s; }
      .wa-float:hover { transform:scale(1.07); }
      @media (max-width:640px) { .wa-float { right:12px; bottom:16px; width:52px; height:52px; } }
      .reviews { text-align:center; padding:56px 20px 64px; max-width:1180px; margin:0 auto; }
      .reviews-rule { width:70px; height:2px; background:linear-gradient(90deg,transparent,var(--gold-soft),transparent); margin:0 auto 22px; }
      .cdm-root .reviews-title { font-size:clamp(28px,4vw,38px); margin:0 0 34px; font-weight:500; }
      .reviews-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:20px; margin-bottom:34px; text-align:left; }
      .review-card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:22px 24px; }
      .review-photo { width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:10px; margin-bottom:14px; }
      .review-name { font-weight:600; color:var(--cream); }
      .review-stars { color:var(--gold-soft); letter-spacing:2px; font-size:15px; margin:2px 0 8px; }
      .review-text { color:var(--muted); font-size:14px; line-height:1.55; margin:0; overflow-wrap:anywhere; }
      .reviews-empty { color:var(--muted); margin-bottom:26px; }
      .checkout h2 { margin-bottom:16px; }
      .reviews .checkout label { text-align:left; }
      .star-pick { display:flex; gap:6px; margin:4px 0 12px; }
      .star-pick button { background:none; border:none; font-size:30px; color:var(--line-strong); padding:0; line-height:1; }
      .star-pick button.on { color:var(--gold-soft); }
      .review-preview { width:100%; max-height:180px; object-fit:cover; border-radius:10px; margin-bottom:10px; }
      .review-admin-row { display:grid; grid-template-columns:72px 1fr auto; gap:14px; align-items:start; background:#fff; border:1px solid var(--line); border-radius:14px; padding:14px; }
      .review-admin-img { width:72px; height:72px; border-radius:10px; object-fit:cover; background:var(--blush); display:flex; align-items:center; justify-content:center; color:var(--gold-soft); font-size:26px; }
      .review-admin-body p { margin:4px 0 8px; color:var(--muted); font-size:14px; overflow-wrap:anywhere; }
      .review-admin-actions { display:flex; flex-direction:column; gap:8px; }
      .rv-tag { font-size:11px; letter-spacing:1px; text-transform:uppercase; padding:3px 10px; border-radius:999px; }
      .rv-tag.ok { background:#E6F0E2; color:#4B6B42; } .rv-tag.wait { background:#F8EBD3; color:#8A6420; }
      @media (max-width:640px) { .review-admin-row { grid-template-columns:56px 1fr; } .review-admin-img { width:56px; height:56px; } .review-admin-actions { grid-column:1/-1; flex-direction:row; } }
      .hero-photo-frame { position:relative; height:clamp(300px,44vw,560px); background:#3A2E29; overflow:hidden; }
      .hero-photo-img { width:100%; height:100%; object-fit:cover; object-position:center 25%; display:block; }
      .hero-photo-cta { position:absolute; right:clamp(16px,4vw,48px); bottom:clamp(16px,3vw,36px); box-shadow:0 8px 22px -8px rgba(0,0,0,0.5); }
      .hero-photo-text { text-align:center; padding:42px 24px 46px; background:linear-gradient(180deg,#F5E6E0 0%, #FBF7F2 100%); }
      .hero-photo-text .hero-eyebrow { margin-bottom:12px; }
      .cdm-root .hero-photo-text .hero-title { font-size:clamp(28px,4.2vw,48px); max-width:760px; margin:0 auto 14px; }
      .hero-photo-text .hero-sub { margin:0 auto; }
      @media (max-width:640px) { .hero-photo-cta { right:50%; transform:translateX(50%); padding:12px 28px; } .hero-photo-cta:hover { transform:translateX(50%); } .hero-photo-text { padding:30px 20px 34px; } }
    `}</style>
  );
}
