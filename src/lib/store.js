const LOCAL_KEY = 'icant_products_v1';

export const categories = [
  'Camisas',
  'Calças',
  'Calçados',
  'Tênis',
  'Chinelos',
  'Crocs',
  'Acessórios'
];

export const seedProducts = [
  {
    id: 'seed-tee',
    name: 'ICANT Floral Tee',
    price: 159.9,
    category: 'Camisas',
    color: 'Preto',
    sizes: ['P', 'M', 'G', 'GG'],
    stock: 18,
    drop: 'Midnight Bloom',
    description: 'Camiseta preta premium com print floral ICANT e acabamento streetwear.',
    image: '/assets/floral-tee.svg',
    outfitImage: '/assets/floral-tee.svg',
    featured: true,
    active: true,
    createdAt: Date.now()
  },
  {
    id: 'seed-pants',
    name: 'Noir Cargo Pants',
    price: 249.9,
    category: 'Calças',
    color: 'Preto',
    sizes: ['38', '40', '42', '44'],
    stock: 10,
    drop: 'Midnight Bloom',
    description: 'Cargo escura com bolsos laterais e caimento pesado.',
    image: '/assets/cargo-pants.svg',
    outfitImage: '/assets/cargo-pants.svg',
    featured: true,
    active: true,
    createdAt: Date.now() + 1
  },
  {
    id: 'seed-sneaker',
    name: 'IC Runner Black',
    price: 319.9,
    category: 'Tênis',
    color: 'Preto/Branco',
    sizes: ['38', '39', '40', '41', '42'],
    stock: 7,
    drop: 'Archive 01',
    description: 'Tênis preto com sola branca e visual clean para compor outfit.',
    image: '/assets/black-sneaker.svg',
    outfitImage: '/assets/black-sneaker.svg',
    featured: true,
    active: true,
    createdAt: Date.now() + 2
  },
  {
    id: 'seed-cap',
    name: 'IC Logo Cap',
    price: 89.9,
    category: 'Acessórios',
    color: 'Preto',
    sizes: ['Único'],
    stock: 21,
    drop: 'Essentials',
    description: 'Boné IC minimalista para fechar o visual.',
    image: '/assets/cap.svg',
    outfitImage: '/assets/cap.svg',
    featured: false,
    active: true,
    createdAt: Date.now() + 3
  },
  {
    id: 'seed-slides',
    name: 'ICANT Slides',
    price: 119.9,
    category: 'Chinelos',
    color: 'Preto',
    sizes: ['37/38', '39/40', '41/42'],
    stock: 12,
    drop: 'Essentials',
    description: 'Slide preto com assinatura ICANT.',
    image: '/assets/slides.svg',
    outfitImage: '/assets/slides.svg',
    featured: false,
    active: true,
    createdAt: Date.now() + 4
  }
];

export function normalizeProduct(product = {}) {
  const price = typeof product.price === 'number' ? product.price : Number(String(product.price || '0').replace(',', '.'));
  const sizes = Array.isArray(product.sizes)
    ? product.sizes
    : String(product.sizes || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

  return {
    id: product.id,
    name: product.name?.trim() || 'Produto sem nome',
    price: Number.isFinite(price) ? price : 0,
    category: product.category || 'Camisas',
    color: product.color || 'Preto',
    sizes,
    stock: Number(product.stock || 0),
    drop: product.drop || 'Sem drop',
    description: product.description || '',
    image: product.image || '/assets/floral-tee.svg',
    outfitImage: product.outfitImage || product.image || '/assets/floral-tee.svg',
    featured: Boolean(product.featured),
    active: product.active !== false,
    createdAt: product.createdAt || Date.now()
  };
}

function readLocalProducts() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return seedProducts;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seedProducts;
    return parsed.map(normalizeProduct);
  } catch {
    return seedProducts;
  }
}

function writeLocalProducts(products) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(products.map(normalizeProduct)));
  window.dispatchEvent(new Event('icant-products-updated'));
}

export function subscribeProducts(callback) {
  const send = () => callback(readLocalProducts());
  send();
  window.addEventListener('icant-products-updated', send);
  window.addEventListener('storage', send);
  return () => {
    window.removeEventListener('icant-products-updated', send);
    window.removeEventListener('storage', send);
  };
}

async function fileToDataUrl(file) {
  if (!file) return '';
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function uploadImage(file) {
  if (!file) return '';
  return fileToDataUrl(file);
}

export async function saveProduct(product, imageFile, outfitFile) {
  const image = imageFile ? await uploadImage(imageFile) : product.image;
  const outfitImage = outfitFile ? await uploadImage(outfitFile) : (product.outfitImage || image);
  const payload = normalizeProduct({ ...product, image, outfitImage });
  const products = readLocalProducts();

  if (payload.id) {
    const next = products.map((item) => item.id === payload.id ? payload : item);
    writeLocalProducts(next);
    return payload.id;
  }

  const newProduct = { ...payload, id: `local-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}` };
  writeLocalProducts([newProduct, ...products]);
  return newProduct.id;
}

export async function deleteProduct(productId) {
  writeLocalProducts(readLocalProducts().filter((item) => item.id !== productId));
}

export async function resetLocalProducts() {
  writeLocalProducts(seedProducts);
}

export function importProductsFromJson(raw) {
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('O JSON precisa ser uma lista de produtos.');
  const next = parsed.map((product) => normalizeProduct({ ...product, id: product.id || `import-${Date.now()}-${Math.random()}` }));
  writeLocalProducts(next);
  return next;
}

export function exportProductsJson(products) {
  return JSON.stringify(products.map(normalizeProduct), null, 2);
}
