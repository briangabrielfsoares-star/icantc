import { useEffect, useMemo, useRef, useState } from 'react';
import {
  categories,
  deleteProduct,
  exportProductsJson,
  importProductsFromJson,
  resetLocalProducts,
  saveProduct,
  subscribeProducts
} from './lib/store';
import { isFirebaseConfigured } from './lib/firebase';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || 'icant031';

function useHashPage() {
  const getPage = () => window.location.hash.replace('#/', '') || window.location.pathname.replace('/', '') || 'home';
  const [page, setPageState] = useState(getPage);

  useEffect(() => {
    const handle = () => setPageState(getPage());
    window.addEventListener('hashchange', handle);
    return () => window.removeEventListener('hashchange', handle);
  }, []);

  const setPage = (nextPage) => {
    window.location.hash = `/${nextPage}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return [page, setPage];
}

function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeProducts((items) => {
      setProducts(items);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return { products, loading };
}

function useSound() {
  const [enabled, setEnabled] = useState(false);
  const audioContext = useRef(null);

  const ensure = () => {
    if (!audioContext.current) {
      audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.current.state === 'suspended') audioContext.current.resume();
    return audioContext.current;
  };

  const play = (type = 'tap') => {
    if (!enabled) return;
    const ctx = ensure();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    const settings = {
      tap: [220, 420, 0.045, 'triangle'],
      hover: [480, 640, 0.028, 'sine'],
      cart: [180, 760, 0.09, 'sawtooth'],
      whoosh: [90, 250, 0.15, 'triangle']
    }[type] || [220, 420, 0.04, 'triangle'];

    oscillator.type = settings[3];
    oscillator.frequency.setValueAtTime(settings[0], now);
    oscillator.frequency.exponentialRampToValueAtTime(settings[1], now + settings[2]);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + settings[2]);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + settings[2] + 0.02);
  };

  const toggle = () => {
    setEnabled((current) => !current);
    setTimeout(() => {
      if (!enabled) {
        const ctx = ensure();
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(240, now);
        oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.12);
      }
    }, 0);
  };

  return { enabled, toggle, play };
}

function Petals() {
  return (
    <div className="petal-field" aria-hidden="true">
      {Array.from({ length: 42 }).map((_, index) => (
        <span
          className="petal"
          key={index}
          style={{
            '--x': `${Math.random() * 100}vw`,
            '--delay': `${Math.random() * -18}s`,
            '--duration': `${11 + Math.random() * 16}s`,
            '--size': `${9 + Math.random() * 19}px`,
            '--drift': `${-60 - Math.random() * 230}px`,
            '--blur': `${Math.random() * 1.5}px`,
            '--opacity': `${0.18 + Math.random() * 0.62}`
          }}
        />
      ))}
    </div>
  );
}

function Header({ page, setPage, cartCount, sound }) {
  const links = [
    ['home', 'Home'],
    ['shop', 'Shop'],
    ['drops', 'Drops'],
    ['archive', 'Archive'],
    ['outfit', 'Monte seu outfit'],
    ['admin', 'Admin']
  ];

  return (
    <header className="site-header">
      <button className="brand" onClick={() => setPage('home')} onMouseEnter={() => sound.play('hover')}>
        <span className="brand-mark">IC</span>
        <span>
          <strong>ICANT</strong>
          <small>Can&apos;t? Make it happen.</small>
        </span>
      </button>

      <nav className="nav-links">
        {links.map(([key, label]) => (
          <button
            className={page === key ? 'active' : ''}
            key={key}
            onClick={() => {
              sound.play('tap');
              setPage(key);
            }}
            onMouseEnter={() => sound.play('hover')}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="header-actions">
        <button className="sound-toggle" onClick={sound.toggle}>
          {sound.enabled ? 'Som ON' : 'Som OFF'}
        </button>
        <button className="cart-button" onClick={() => window.dispatchEvent(new Event('icant-open-cart'))}>
          Cart <b>{cartCount}</b>
        </button>
      </div>
    </header>
  );
}

function Hero({ setPage, featured, addToCart, sound }) {
  const heroProduct = featured[0];

  return (
    <section className="hero section-shell">
      <svg width="0" height="0" className="wind-svg" aria-hidden="true">
        <filter id="wind-filter">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.055" numOctaves="2" seed="6">
            <animate attributeName="baseFrequency" values="0.012 0.055;0.022 0.09;0.012 0.055" dur="4.5s" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="8" />
        </filter>
      </svg>

      <div className="hero-copy">
        <p className="eyebrow">DROP 01 / BLACK BLOOM SYSTEM</p>
        <h1>
          ICANT
          <span>Make it happen.</span>
        </h1>
        <p className="hero-text">
          Uma loja streetwear escura, premium e viva: pétalas, vento, som, carrinho lateral e outfit builder para montar o visual completo.
        </p>
        <div className="hero-actions">
          <button className="primary-btn" onClick={() => { sound.play('whoosh'); setPage('shop'); }}>Comprar agora</button>
          <button className="ghost-btn" onClick={() => { sound.play('tap'); setPage('outfit'); }}>Montar outfit</button>
        </div>
        <div className="hero-meta">
          <span>Dark premium CSS</span>
          <span>Admin editável</span>
          <span>Firebase ready</span>
        </div>
      </div>

      <div className="hero-visual">
        <div className="wind-lines"><i /><i /><i /><i /><i /></div>
        <img className="hero-shirt" src="/assets/hero-shirt.svg" alt="Camisa ICANT animada" />
        <div className="orbit-card card-left">
          <small>Peça em destaque</small>
          <strong>{heroProduct?.name || 'ICANT Floral Tee'}</strong>
          <span>{heroProduct ? money.format(heroProduct.price) : 'R$ 159,90'}</span>
          {heroProduct && <button onClick={() => { sound.play('cart'); addToCart(heroProduct); }}>Adicionar</button>}
        </div>
        <div className="orbit-card card-right">
          <small>Atmosfera</small>
          <strong>Wind + Petals</strong>
          <span>efeitos ativos</span>
        </div>
      </div>
    </section>
  );
}

function Home({ products, setPage, addToCart, sound }) {
  const featured = products.filter((item) => item.featured && item.active).slice(0, 4);
  const activeProducts = products.filter((item) => item.active);
  const drops = [...new Set(activeProducts.map((item) => item.drop).filter(Boolean))];

  return (
    <main>
      <Hero setPage={setPage} featured={featured.length ? featured : activeProducts.slice(0, 4)} addToCart={addToCart} sound={sound} />

      <section className="section-shell feature-strip">
        <div>
          <span>01</span>
          <strong>Shop editável</strong>
          <p>Você cadastra os produtos direto pelo painel admin.</p>
        </div>
        <div>
          <span>02</span>
          <strong>Monte seu outfit</strong>
          <p>Combina camisa, calça, acessório e calçado em flat-lay.</p>
        </div>
        <div>
          <span>03</span>
          <strong>Experiência premium</strong>
          <p>Pétalas, som, vento, microinterações e visual escuro.</p>
        </div>
      </section>

      <section className="section-shell section-title-row">
        <div>
          <p className="eyebrow">Selected pieces</p>
          <h2>Produtos em destaque</h2>
        </div>
        <button className="ghost-btn" onClick={() => setPage('shop')}>Ver shop</button>
      </section>

      <section className="product-grid section-shell compact-grid">
        {(featured.length ? featured : activeProducts.slice(0, 4)).map((product) => (
          <ProductCard key={product.id} product={product} addToCart={addToCart} sound={sound} />
        ))}
      </section>

      <section className="section-shell drop-marquee">
        <p>{drops.length ? drops.join('  •  ') : 'Midnight Bloom • Essentials • Archive 01'}  •  Can&apos;t? Make it happen.</p>
      </section>
    </main>
  );
}

function ProductCard({ product, addToCart, sound }) {
  return (
    <article className="product-card" onMouseEnter={() => sound.play('hover')}>
      <div className="product-image-wrap">
        <img src={product.image} alt={product.name} loading="lazy" />
        {product.stock <= 0 && <span className="stock-badge sold">sold out</span>}
        {product.stock > 0 && product.stock <= 3 && <span className="stock-badge low">últimas</span>}
      </div>
      <div className="product-info">
        <small>{product.category} / {product.drop}</small>
        <h3>{product.name}</h3>
        <p>{product.color} · {product.sizes?.join(', ') || 'Único'}</p>
        <div className="product-bottom">
          <strong>{money.format(product.price)}</strong>
          <button disabled={product.stock <= 0} onClick={() => { sound.play('cart'); addToCart(product); }}>
            {product.stock > 0 ? 'Add' : 'Indisp.'}
          </button>
        </div>
      </div>
    </article>
  );
}

function Shop({ products, addToCart, sound }) {
  const [category, setCategory] = useState('Todos');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');

  const visible = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return products
      .filter((item) => item.active)
      .filter((item) => category === 'Todos' || item.category === category)
      .filter((item) => !normalized || `${item.name} ${item.category} ${item.drop} ${item.color}`.toLowerCase().includes(normalized))
      .sort((a, b) => {
        if (sort === 'price-low') return a.price - b.price;
        if (sort === 'price-high') return b.price - a.price;
        return Number(b.createdAt || 0) - Number(a.createdAt || 0);
      });
  }, [products, category, search, sort]);

  return (
    <main className="section-shell page-shell">
      <div className="page-heading">
        <p className="eyebrow">Shop</p>
        <h1>Todos os produtos</h1>
        <p>Cadastre quantos produtos quiser no admin. A vitrine atualiza automaticamente.</p>
      </div>

      <div className="shop-controls">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar produto, drop, cor..." />
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option>Todos</option>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="recent">Mais recentes</option>
          <option value="price-low">Menor preço</option>
          <option value="price-high">Maior preço</option>
        </select>
      </div>

      <section className="product-grid">
        {visible.map((product) => <ProductCard key={product.id} product={product} addToCart={addToCart} sound={sound} />)}
      </section>

      {!visible.length && <div className="empty-state">Nenhum produto encontrado.</div>}
    </main>
  );
}

function Drops({ products, addToCart, sound }) {
  const groups = useMemo(() => {
    const map = new Map();
    products.filter((item) => item.active).forEach((product) => {
      const key = product.drop || 'Sem drop';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(product);
    });
    return [...map.entries()];
  }, [products]);

  return (
    <main className="section-shell page-shell">
      <div className="page-heading">
        <p className="eyebrow">Drops</p>
        <h1>Capsules e lançamentos</h1>
        <p>Separe seus produtos por drop dentro do painel admin.</p>
      </div>

      <div className="drop-stack">
        {groups.map(([drop, items], index) => (
          <section className="drop-panel" key={drop}>
            <div className="drop-cover">
              <span>0{index + 1}</span>
              <h2>{drop}</h2>
              <p>{items.length} peça{items.length > 1 ? 's' : ''} disponível{items.length > 1 ? 's' : ''}</p>
            </div>
            <div className="drop-products">
              {items.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} addToCart={addToCart} sound={sound} />)}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

function Archive({ products }) {
  const drops = [...new Set(products.map((item) => item.drop).filter(Boolean))];

  return (
    <main className="section-shell page-shell archive-page">
      <div className="page-heading">
        <p className="eyebrow">Archive / Lookbook</p>
        <h1>Histórico visual ICANT</h1>
        <p>Uma área para transformar drops antigos em acervo de marca.</p>
      </div>
      <div className="archive-grid">
        {drops.map((drop, index) => {
          const item = products.find((product) => product.drop === drop);
          return (
            <article className="archive-card" key={drop}>
              <img src={item?.image || '/assets/floral-tee.svg'} alt={drop} />
              <div>
                <small>Archive 0{index + 1}</small>
                <h2>{drop}</h2>
                <p>Campanha escura, peças selecionadas e estética de flor no caos.</p>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function OutfitBuilder({ products, addToCart, sound }) {
  const active = products.filter((item) => item.active && item.stock > 0);
  const [selected, setSelected] = useState({});

  const slotMap = [
    ['Acessórios', 'Topo'],
    ['Camisas', 'Camisa'],
    ['Calças', 'Parte de baixo'],
    ['Tênis', 'Tênis'],
    ['Calçados', 'Calçados'],
    ['Chinelos', 'Chinelos'],
    ['Crocs', 'Crocs']
  ];

  const selectedItems = Object.values(selected).filter(Boolean);
  const total = selectedItems.reduce((sum, item) => sum + Number(item.price || 0), 0);

  const selectProduct = (product) => {
    sound.play('tap');
    setSelected((current) => ({ ...current, [product.category]: product }));
  };

  return (
    <main className="section-shell page-shell outfit-page">
      <div className="page-heading">
        <p className="eyebrow">Monte seu outfit</p>
        <h1>Crie um flat-lay ICANT</h1>
        <p>Selecione as peças e veja a montagem limpa do outfit. No admin, você pode colocar imagem própria para cada peça na montagem.</p>
      </div>

      <div className="outfit-layout">
        <div className="outfit-stage">
          <div className="flatlay-board">
            {slotMap.map(([category, label]) => (
              <div className={`flat-item ${category.toLowerCase().replaceAll('ç', 'c').replaceAll('ê', 'e')}`} key={category}>
                {selected[category] ? (
                  <>
                    <img src={selected[category].outfitImage || selected[category].image} alt={selected[category].name} />
                    <span>{selected[category].name}</span>
                  </>
                ) : (
                  <em>{label}</em>
                )}
              </div>
            ))}
          </div>
          <div className="outfit-summary">
            <span>{selectedItems.length} peças</span>
            <strong>{money.format(total)}</strong>
            <button className="primary-btn" disabled={!selectedItems.length} onClick={() => { selectedItems.forEach(addToCart); sound.play('cart'); }}>
              Adicionar outfit
            </button>
          </div>
        </div>

        <div className="outfit-picker">
          {categories.map((category) => {
            const categoryItems = active.filter((item) => item.category === category);
            if (!categoryItems.length) return null;
            return (
              <section key={category}>
                <h3>{category}</h3>
                <div className="picker-row">
                  {categoryItems.map((product) => (
                    <button className={selected[category]?.id === product.id ? 'selected' : ''} key={product.id} onClick={() => selectProduct(product)}>
                      <img src={product.image} alt={product.name} />
                      <span>{product.name}</span>
                      <small>{money.format(product.price)}</small>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}

function CartDrawer({ cart, setCart, sound }) {
  const [open, setOpen] = useState(false);
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener('icant-open-cart', handleOpen);
    return () => window.removeEventListener('icant-open-cart', handleOpen);
  }, []);

  const remove = (cartId) => setCart((current) => current.filter((item) => item.cartId !== cartId));
  const updateQty = (cartId, direction) => {
    setCart((current) => current.map((item) => item.cartId === cartId ? { ...item, qty: Math.max(1, item.qty + direction) } : item));
  };

  return (
    <>
      <div className={`cart-overlay ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`cart-drawer ${open ? 'open' : ''}`}>
        <div className="cart-head">
          <div>
            <small>ICANT</small>
            <h2>Carrinho</h2>
          </div>
          <button onClick={() => setOpen(false)}>×</button>
        </div>

        <div className="cart-items">
          {cart.map((item) => (
            <article className="cart-item" key={item.cartId}>
              <img src={item.image} alt={item.name} />
              <div>
                <strong>{item.name}</strong>
                <small>{money.format(item.price)}</small>
                <div className="qty-row">
                  <button onClick={() => updateQty(item.cartId, -1)}>-</button>
                  <span>{item.qty}</span>
                  <button onClick={() => updateQty(item.cartId, 1)}>+</button>
                  <button className="remove" onClick={() => remove(item.cartId)}>remover</button>
                </div>
              </div>
            </article>
          ))}
          {!cart.length && <div className="empty-state">Seu carrinho está vazio.</div>}
        </div>

        <div className="cart-foot">
          <div><span>Total</span><strong>{money.format(total)}</strong></div>
          <button className="primary-btn" onClick={() => sound.play('whoosh')}>Finalizar pedido</button>
          <small>Checkout real fica pronto para plugar Mercado Pago/Stripe depois.</small>
        </div>
      </aside>
    </>
  );
}

const blankForm = {
  id: '',
  name: '',
  price: '',
  category: 'Camisas',
  color: 'Preto',
  sizes: 'P, M, G, GG',
  stock: 1,
  drop: 'Midnight Bloom',
  description: '',
  image: '',
  outfitImage: '',
  featured: false,
  active: true
};

function Admin({ products }) {
  const [logged, setLogged] = useState(sessionStorage.getItem('icant_admin') === 'true');
  const [pin, setPin] = useState('');
  const [form, setForm] = useState(blankForm);
  const [imageFile, setImageFile] = useState(null);
  const [outfitFile, setOutfitFile] = useState(null);
  const [message, setMessage] = useState('');
  const [bulkJson, setBulkJson] = useState('');
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => ({
    products: products.length,
    active: products.filter((item) => item.active).length,
    stock: products.reduce((sum, item) => sum + Number(item.stock || 0), 0),
    drops: new Set(products.map((item) => item.drop).filter(Boolean)).size
  }), [products]);

  const login = (event) => {
    event.preventDefault();
    if (pin === ADMIN_PIN) {
      sessionStorage.setItem('icant_admin', 'true');
      setLogged(true);
      setMessage('Acesso liberado.');
    } else {
      setMessage('PIN incorreto.');
    }
  };

  const edit = (product) => {
    setForm({
      ...product,
      price: String(product.price).replace('.', ','),
      sizes: product.sizes?.join(', ') || ''
    });
    setImageFile(null);
    setOutfitFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('Salvando produto...');
    try {
      await saveProduct(form, imageFile, outfitFile);
      setForm(blankForm);
      setImageFile(null);
      setOutfitFile(null);
      setMessage('Produto salvo com sucesso.');
    } catch (error) {
      setMessage(`Erro ao salvar: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (product) => {
    const sure = window.confirm(`Deletar ${product.name}?`);
    if (!sure) return;
    await deleteProduct(product.id);
    setMessage('Produto deletado.');
  };

  const importBulk = () => {
    try {
      const imported = importProductsFromJson(bulkJson);
      setMessage(`${imported.length} produtos importados no modo local.`);
      setBulkJson('');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const exportBulk = async () => {
    const data = exportProductsJson(products);
    await navigator.clipboard.writeText(data);
    setMessage('JSON copiado para a área de transferência.');
  };

  if (!logged) {
    return (
      <main className="section-shell admin-login page-shell">
        <form onSubmit={login} className="login-card">
          <p className="eyebrow">Admin</p>
          <h1>Painel ICANT</h1>
          <p>Entre para cadastrar produtos, estoque, imagens, drops e peças para o Monte seu outfit.</p>
          <input type="password" value={pin} onChange={(event) => setPin(event.target.value)} placeholder="PIN do admin" />
          <button className="primary-btn">Entrar</button>
          <small>PIN demo padrão: icant031. Troque em VITE_ADMIN_PIN.</small>
          {message && <div className="admin-message">{message}</div>}
        </form>
      </main>
    );
  }

  return (
    <main className="section-shell page-shell admin-page">
      <div className="page-heading admin-heading">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Painel de produtos</h1>
          <p>{isFirebaseConfigured ? 'Firebase conectado.' : 'Modo demo/localStorage. Conecte Firebase para ficar real no site publicado.'}</p>
        </div>
        <button className="ghost-btn" onClick={() => { sessionStorage.removeItem('icant_admin'); setLogged(false); }}>Sair</button>
      </div>

      <section className="admin-stats">
        <div><span>Produtos</span><strong>{stats.products}</strong></div>
        <div><span>Ativos</span><strong>{stats.active}</strong></div>
        <div><span>Estoque total</span><strong>{stats.stock}</strong></div>
        <div><span>Drops</span><strong>{stats.drops}</strong></div>
      </section>

      {message && <div className="admin-message wide">{message}</div>}

      <div className="admin-layout">
        <form className="product-form" onSubmit={submit}>
          <div className="form-title-row">
            <div>
              <small>{form.id ? 'Editar produto' : 'Novo produto'}</small>
              <h2>{form.id ? form.name : 'Cadastrar peça'}</h2>
            </div>
            {form.id && <button type="button" className="ghost-btn mini" onClick={() => setForm(blankForm)}>Novo</button>}
          </div>

          <label>Nome<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <div className="two-cols">
            <label>Preço<input value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="159,90" required /></label>
            <label>Estoque<input type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label>
          </div>
          <div className="two-cols">
            <label>Categoria<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Drop<input value={form.drop} onChange={(event) => setForm({ ...form, drop: event.target.value })} /></label>
          </div>
          <div className="two-cols">
            <label>Cor<input value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} /></label>
            <label>Tamanhos<input value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} placeholder="P, M, G" /></label>
          </div>
          <label>Descrição<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label>URL da imagem principal<input value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="https://... ou use upload abaixo" /></label>
          <label>Upload imagem principal<input type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} /></label>
          <label>URL imagem para outfit<input value={form.outfitImage} onChange={(event) => setForm({ ...form, outfitImage: event.target.value })} placeholder="Pode ser outra imagem recortada" /></label>
          <label>Upload imagem outfit<input type="file" accept="image/*" onChange={(event) => setOutfitFile(event.target.files?.[0] || null)} /></label>

          <div className="check-row">
            <label><input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} /> Destaque na home</label>
            <label><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Produto ativo</label>
          </div>

          <button className="primary-btn" disabled={saving}>{saving ? 'Salvando...' : 'Salvar produto'}</button>
        </form>

        <section className="admin-list">
          <div className="bulk-panel">
            <h3>Importar muitos produtos</h3>
            <p>Cole uma lista JSON para cadastrar em massa no modo local. Para Firebase, use a interface produto por produto ou adapte o importador.</p>
            <textarea value={bulkJson} onChange={(event) => setBulkJson(event.target.value)} placeholder='[{"name":"ICANT Tee","price":159.9,"category":"Camisas","stock":10}]' />
            <div className="bulk-actions">
              <button onClick={importBulk}>Importar JSON</button>
              <button onClick={exportBulk}>Copiar produtos</button>
              <button onClick={async () => { await resetLocalProducts(); setMessage('Produtos resetados.'); }}>Resetar demo</button>
            </div>
          </div>

          <div className="product-table">
            {products.map((product) => (
              <article className="admin-product" key={product.id}>
                <img src={product.image} alt={product.name} />
                <div>
                  <strong>{product.name}</strong>
                  <small>{product.category} · {product.drop} · estoque {product.stock}</small>
                  <span>{money.format(product.price)}</span>
                </div>
                <div className="admin-product-actions">
                  <button onClick={() => edit(product)}>Editar</button>
                  <button onClick={() => removeProduct(product)}>Deletar</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function App() {
  const [page, setPage] = useHashPage();
  const { products, loading } = useProducts();
  const [cart, setCart] = useState([]);
  const sound = useSound();

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [{ ...product, qty: 1, cartId: `${product.id}-${Date.now()}` }, ...current];
    });
    window.dispatchEvent(new Event('icant-open-cart'));
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const renderPage = () => {
    if (loading) return <main className="section-shell page-shell"><div className="loader">Carregando ICANT...</div></main>;
    if (page === 'shop') return <Shop products={products} addToCart={addToCart} sound={sound} />;
    if (page === 'drops') return <Drops products={products} addToCart={addToCart} sound={sound} />;
    if (page === 'archive') return <Archive products={products} />;
    if (page === 'outfit') return <OutfitBuilder products={products} addToCart={addToCart} sound={sound} />;
    if (page === 'admin') return <Admin products={products} />;
    return <Home products={products} setPage={setPage} addToCart={addToCart} sound={sound} />;
  };

  return (
    <div className="app-shell">
      <Petals />
      <div className="noise" aria-hidden="true" />
      <Header page={page} setPage={setPage} cartCount={cartCount} sound={sound} />
      {renderPage()}
      <CartDrawer cart={cart} setCart={setCart} sound={sound} />
      <footer className="site-footer section-shell">
        <strong>ICANT</strong>
        <span>Can&apos;t? Make it happen.</span>
        <small>Premium dark commerce template.</small>
      </footer>
    </div>
  );
}

export default App;
