import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import ProductImageWithFallback from '../components/ProductImageWithFallback'

const MATERIAL_MAP = {
  'Wall Decor': '400gsm Archival Cotton Rag / Solid Teak Timber',
  'Lighting': 'Hand-Thrown Stoneware / Natural Rattan / 2700K Warm LED',
  'Soft Furnishings': '100% Organic Belgian Linen / Merino-Blend Knit',
  'Decorative Accents': 'Matte Stoneware / Hand-Poured Soy Wax / Seagrass',
  'Rugs & Mats': 'Hand-Braided Natural Jute / Flatweave Cotton'
}

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()

  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [addedToast, setAddedToast] = useState(false)
  const [saved, setSaved] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem('nestom_wishlist') || '[]')
      return list.includes(id)
    } catch {
      return false
    }
  })

  useEffect(() => {
    setLoading(true)
    setError('')
    api.get(`/products/${id}`)
      .then(async (res) => {
        const prod = res.data.data
        setProduct(prod)
        try {
          const allRes = await api.get(`/products?category=${encodeURIComponent(prod.category || '')}`)
          const others = (allRes.data.data || []).filter((p) => (p._id || p.id) !== (prod._id || prod.id)).slice(0, 3)
          setRelated(others)
        } catch {}
      })
      .catch(() => {
        setError('This piece could not be found in the Nestom catalog.')
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleToggleWishlist = () => {
    try {
      const list = JSON.parse(localStorage.getItem('nestom_wishlist') || '[]')
      const prodId = product?._id || product?.id || id
      const next = list.includes(prodId) ? list.filter((x) => x !== prodId) : [...list, prodId]
      localStorage.setItem('nestom_wishlist', JSON.stringify(next))
      setSaved(next.includes(prodId))
    } catch {}
  }

  const handleAddToCart = () => {
    if (!product || !product.in_stock) return
    try {
      const prodId = product._id || product.id
      const cart = JSON.parse(localStorage.getItem('nestom_cart') || '[]')
      const existing = cart.find((i) => i.id === prodId)
      if (existing) {
        existing.qty += qty
      } else {
        cart.push({
          id: prodId,
          name: product.name,
          price: Number(product.base_price),
          style: product.category || 'Signature Collective',
          qty,
          image: product.image_path || '/images/masterpiece/product_canvas.png'
        })
      }
      localStorage.setItem('nestom_cart', JSON.stringify(cart))
      window.dispatchEvent(new Event('nestom_cart_updated'))
      setAddedToast(true)
      setTimeout(() => setAddedToast(false), 2000)
    } catch {}
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <span className="material-symbols-outlined animate-spin text-4xl text-primary">progress_activity</span>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-5">
        <span className="material-symbols-outlined text-5xl text-stone-300">inventory_2</span>
        <h1 className="font-headline-lg text-2xl text-primary font-bold">{error || 'Product not found'}</h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="px-6 py-3 rounded-xl bg-emerald-950 dark:bg-white text-white dark:text-stone-950 text-xs font-bold"
        >
          Back to Collection
        </button>
      </div>
    )
  }

  const prodId = product._id || product.id
  const material = MATERIAL_MAP[product.category] || 'Artisan Curated Materials'

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-400 font-semibold mb-8" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-emerald-800 dark:hover:text-white transition-colors">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-emerald-800 dark:hover:text-white transition-colors">Products</Link>
        <span>/</span>
        <span className="text-stone-700 dark:text-stone-200 truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Product Visual */}
        <div className="lg:col-span-6 bg-stone-100 dark:bg-stone-900 rounded-[2.5rem] overflow-hidden border border-stone-200/60 dark:border-stone-800 whisper-shadow">
          <ProductImageWithFallback
            src={product.image_path}
            alt={product.name}
            name={product.name}
            description={product.description}
            category={product.category}
            aspectRatio="aspect-[4/3]"
          />
        </div>

        {/* Product Specifications & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-500/10 dark:bg-white/10 text-emerald-800 dark:text-white text-[11px] font-bold uppercase tracking-widest">
              {product.category || 'Signature Decor'}
            </span>
            <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
              product.in_stock
                ? 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}>
              {product.in_stock ? 'In Stock · Ready to Customize' : 'Out of Stock'}
            </span>
          </div>

          <h1 className="font-display-xl text-3xl md:text-4xl text-primary font-extrabold leading-tight">
            {product.name}
          </h1>

          <p className="text-3xl font-extrabold text-emerald-950 dark:text-white">
            ₹{Number(product.base_price).toLocaleString('en-IN')}
            <span className="text-xs font-medium text-stone-400 ml-2">+ 18% GST at checkout</span>
          </p>

          <p className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed">
            {product.description}
          </p>

          <div className="bg-stone-50 dark:bg-stone-900/60 rounded-2xl p-5 border border-stone-200/60 dark:border-stone-800 space-y-3 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-stone-400 font-semibold uppercase tracking-wider">Materials</span>
              <span className="font-semibold text-stone-800 dark:text-stone-200 text-right">{material}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-stone-400 font-semibold uppercase tracking-wider">Studio Customization</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Palette, Frame, Scale &amp; AI Art</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-stone-400 font-semibold uppercase tracking-wider">Shipping</span>
              <span className="font-semibold text-stone-800 dark:text-stone-200">Complimentary · 3–5 Business Days</span>
            </div>
          </div>

          {!isAdmin ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden bg-white dark:bg-stone-950">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-3 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 font-bold"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="px-4 text-sm font-bold text-stone-900 dark:text-white">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    className="px-3.5 py-3 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 font-bold"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!product.in_stock}
                  onClick={handleAddToCart}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-emerald-950 dark:bg-white text-white dark:text-stone-950 font-bold text-sm hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                >
                  <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
                  {addedToast ? 'Added to Cart!' : product.in_stock ? 'Add to Cart' : 'Out of Stock'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    saved
                      ? 'bg-rose-500 border-rose-500 text-white'
                      : 'bg-white dark:bg-stone-950 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:text-rose-500'
                  }`}
                  aria-label={saved ? 'Remove from saved' : 'Save piece'}
                  title={saved ? 'Saved in wishlist' : 'Save to wishlist'}
                >
                  <span className="material-symbols-outlined text-[20px]">{saved ? 'favorite' : 'favorite_border'}</span>
                </button>
              </div>

              {product.in_stock && (
                <Link
                  to={`/products/${prodId}/customize`}
                  className="w-full py-3.5 px-6 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-white font-bold text-sm hover:bg-stone-100 dark:hover:bg-stone-900 transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">brush</span>
                  Personalise in Nestom Studio
                </Link>
              )}
            </div>
          ) : (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold text-sm border border-amber-500/20"
            >
              <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
              Manage in Admin Dashboard
            </Link>
          )}
        </div>
      </div>

      {/* Related Pieces */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-stone-200/70 dark:border-stone-800">
          <h2 className="font-headline-md text-2xl text-primary font-bold mb-8">Complementary {product.category} Pieces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <Link
                key={item._id || item.id}
                to={`/products/${item._id || item.id}`}
                className="group bg-white dark:bg-stone-950 rounded-3xl overflow-hidden border border-stone-100 dark:border-stone-900 whisper-shadow hover:-translate-y-1 transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-stone-900">
                  <ProductImageWithFallback
                    src={item.image_path}
                    alt={item.name}
                    name={item.name}
                    category={item.category}
                    aspectRatio="aspect-[4/3]"
                    className="group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex justify-between items-center gap-3">
                  <h3 className="font-bold text-sm text-stone-900 dark:text-white truncate">{item.name}</h3>
                  <span className="text-xs font-extrabold text-emerald-800 dark:text-white shrink-0">
                    ₹{Number(item.base_price).toLocaleString('en-IN')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
