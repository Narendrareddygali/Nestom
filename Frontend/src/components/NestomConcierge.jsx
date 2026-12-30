import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

const queryTrainer = {
  why: 'At **Nestom**, we believe living spaces should not merely be decorated, but masterfully harmonized. Through our bespoke material selections, customizable canvas modules, and multi-modal **AI Spatial Harmonizer**, we curate pure environmental tranquility tailored exclusively to your sensory profile.',
  what: 'Nestom represents the absolute frontier of quiet architectural luxury—customizable canvas wall art, solid teak mirrors, hand-knotted macramé, and artisan ceramic lighting.',
  spatial: 'Nestom’s **Bespoke Spatial Harmonizer** analyzes your room vision and optional wall photo to curate a tailored color palette, tactile materials, and a matching studio piece.',
  order: 'Browse **Products**, click **Customize** on any piece to open the Nestom Design Studio, personalize colors/frames/AI art, and add directly to your cart.',
  payment: 'We support Credit/Debit Cards, UPI, Google Pay, and Paytm via Razorpay checkout with 18% GST transparency.',
  cart: 'Click the shopping bag icon in the top navbar to review your curated pieces and proceed to checkout.'
}

/**
 * Safely renders lightweight inline formatting (**bold**, <b>, <i>, <br>)
 * without using dangerouslySetInnerHTML.
 */
function renderSafeMessage(rawText) {
  const normalized = String(rawText || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?b>/gi, '**')
    .replace(/<\/?strong>/gi, '**')
    .replace(/<\/?i>/gi, '*')
    .replace(/<\/?em>/gi, '*')

  return normalized.split('\n').map((line, lineIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
    return (
      <span key={lineIdx}>
        {lineIdx > 0 && <br />}
        {tokens.map((tok, idx) => {
          if (tok.startsWith('**') && tok.endsWith('**')) {
            return <strong key={idx}>{tok.slice(2, -2)}</strong>
          }
          if (tok.startsWith('*') && tok.endsWith('*')) {
            return <em key={idx}>{tok.slice(1, -1)}</em>
          }
          return <span key={idx}>{tok}</span>
        })}
      </span>
    )
  })
}

export default function NestomConcierge() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Welcome to **Nestom**. I am your personal space harmonizer.\n\nAsk me about our decor pieces (e.g. *\"lighting under 3000\"* or *\"Japandi wall art\"*), how the Spatial Harmonizer works, or checkout options.'
    }
  ])
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen, typing])

  const fallbackReply = (query) => {
    const lower = query.toLowerCase()
    if (lower.includes('why') || lower.includes('purpose')) return queryTrainer.why
    if (lower.includes('what is') && (lower.includes('nestom') || lower.includes('this site'))) return queryTrainer.what
    if (lower.includes('harmonizer') || lower.includes('spatial') || lower.includes('room')) return queryTrainer.spatial
    if (lower.includes('how to') || lower.includes('order') || lower.includes('customize')) return queryTrainer.order
    if (lower.includes('pay') || lower.includes('razorpay')) return queryTrainer.payment
    if (lower.includes('cart') || lower.includes('checkout')) return queryTrainer.cart
    return 'Pairings of warm alabaster tones, organic oak foundations, and custom canvas pieces from Nestom will serve your estate beautifully. Try asking for *\"rugs\"* or *\"lamps under 3000\"*!'
  }

  const processBotResponse = async (query) => {
    setTyping(true)
    try {
      const res = await api.post('/ai/chat', { message: query })
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: res.data?.reply || fallbackReply(query),
          products: res.data?.products || [],
        }
      ])
    } catch {
      setMessages((prev) => [...prev, { sender: 'bot', text: fallbackReply(query) }])
    } finally {
      setTyping(false)
    }
  }

  const handleSend = (textToSend) => {
    const text = (typeof textToSend === 'string' ? textToSend : input).trim()
    if (!text || typing) return
    setMessages((prev) => [...prev, { sender: 'user', text }])
    if (typeof textToSend !== 'string') setInput('')
    processBotResponse(text)
  }

  return (
    <div className="fixed bottom-6 right-6 z-[999] flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div
          id="nestom-chat-window"
          className="w-[350px] h-[480px] bg-white/95 dark:bg-stone-950/95 border border-stone-200 dark:border-stone-800 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden mb-4 transition-all duration-300 origin-bottom-right"
        >
          {/* Header */}
          <div className="p-5 bg-gradient-to-r from-stone-900 to-stone-950 text-white flex items-center justify-between border-b border-stone-800">
            <div className="flex items-center gap-3">
              <div className="relative w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                <span className="material-symbols-outlined text-amber-500 text-[18px]">temp_preferences_custom</span>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-white border border-stone-900"></span>
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] font-extrabold text-stone-100">Nestom Concierge</h3>
                <p className="text-[9px] text-stone-400 font-medium">Catalog &amp; Spatial Assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Nestom Concierge"
              className="text-stone-400 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Messages */}
          <div id="nestom-chat-messages" className="flex-1 p-5 overflow-y-auto space-y-4 text-xs scrollbar-thin">
            {messages.map((msg, idx) => (
              <div key={idx} className="space-y-2">
                <div className={`flex gap-2.5 items-start ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                  {msg.sender === 'bot' && (
                    <div className="w-6 h-6 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-amber-500 text-[14px]">temp_preferences_custom</span>
                    </div>
                  )}
                  <div
                    className={
                      msg.sender === 'user'
                        ? 'bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl rounded-tr-none text-stone-800 dark:text-stone-200 max-w-[85%] leading-relaxed font-semibold'
                        : 'bg-stone-50 dark:bg-stone-900 border border-stone-100 dark:border-stone-900 p-4 rounded-2xl rounded-tl-none text-stone-700 dark:text-stone-300 leading-relaxed max-w-[85%]'
                    }
                  >
                    {renderSafeMessage(msg.text)}
                  </div>
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className="pl-8 space-y-2">
                    {msg.products.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800"
                      >
                        <img
                          src={p.image_path}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-stone-900 dark:text-white truncate">{p.name}</p>
                          <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                            ₹{Number(p.base_price).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <Link
                          to={`/products/${p.id}/customize`}
                          onClick={() => setIsOpen(false)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-950 dark:bg-white text-white dark:text-stone-950 text-[10px] font-bold shrink-0 hover:opacity-90"
                        >
                          Studio
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {typing && (
              <div className="flex gap-2.5 items-center text-stone-400 text-[11px] pl-1">
                <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                Curating reply...
              </div>
            )}

            {/* Pre-programmed FAQ chips */}
            <div className="flex flex-wrap gap-2 pt-2" id="chat-faq-chips">
              {[
                'Lighting under 3000',
                'Wall art & mirrors',
                'What is the Spatial Harmonizer?',
                'Secure payment options?'
              ].map((faq) => (
                <button
                  key={faq}
                  type="button"
                  onClick={() => handleSend(faq)}
                  className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 dark:bg-stone-900 dark:hover:bg-stone-800 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 rounded-xl transition-all font-semibold hover:border-amber-500/40 text-[9px]"
                >
                  {faq}
                </button>
              ))}
            </div>
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-4 bg-stone-50 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              aria-label="Ask Nestom Concierge"
              className="flex-1 bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 px-4 py-2.5 rounded-xl text-xs text-primary focus:outline-none focus:border-amber-500/60"
              placeholder="Ask about decor, lighting, budget..."
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={typing}
              aria-label="Send message"
              className="bg-stone-900 text-white p-2.5 rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Chat Circle Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-stone-900 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-105 transition-transform duration-300 relative group border border-amber-500/20"
        aria-label="Open Nestom Concierge"
      >
        <span className="material-symbols-outlined text-[24px]">forum</span>
        <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-amber-500 border border-stone-900 animate-pulse"></span>
        <span className="absolute right-16 bg-stone-900 text-white font-label-sm uppercase tracking-widest text-[9px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-lg">
          Nestom Concierge
        </span>
      </button>
    </div>
  )
}
