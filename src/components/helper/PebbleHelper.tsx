import { useChat } from '@ai-sdk/react'
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIDataTypes,
  type UIMessage,
} from 'ai'
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { PebbleBuddy } from './PebbleBuddy'
import { cn } from '@/lib/utils'

/* The helper's one tool, run here in the browser. Ids match api/chat.ts and the section ids on the pages. */
const SECTIONS = {
  'how-it-works': 'How it works',
  'for-patients': 'For patients',
  'for-clinics': 'For clinics',
  technology: 'Technology',
  about: 'About',
} as const
type Section = keyof typeof SECTIONS

type HelperTools = { goToSection: { input: { section: Section }; output: string } }
type HelperMessage = UIMessage<unknown, UIDataTypes, HelperTools>

const STORE_KEY = 'pebble-helper:v1'
const TEASED_KEY = 'pebble-helper:teased'
const MAX_TEXT = 1000

const SUGGESTIONS = [
  'How does Pebble work?',
  'What does a patient need at home?',
  'What do physios see?',
  'How does the form analysis work?',
]

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function writeStore(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage can be unavailable (private mode, blocked); the helper still works without it */
  }
}

const hrefFor = (s: Section) => (s === 'about' ? '/about/' : `/#${s}`)
const onThisPage = (s: Section) => s !== 'about' && !!document.getElementById(s)
/** The panel covers the page on narrow screens, so scrolling behind it would go unseen. */
const panelCoversPage = () => !matchMedia('(min-width: 640px)').matches

function scrollToSection(s: Section) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(s)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

export function PebbleHelper() {
  const [open, setOpen] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const [input, setInput] = useState('')
  const launcher = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const titleId = useId()

  const { messages, sendMessage, status, error, stop, regenerate, clearError, setMessages, addToolOutput } =
    useChat<HelperMessage>({
      id: 'pebble-helper',
      messages: readStore<HelperMessage[]>(STORE_KEY, []),
      transport: new DefaultChatTransport({ api: '/api/chat' }),
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
      onToolCall({ toolCall }) {
        if (toolCall.dynamic || toolCall.toolName !== 'goToSection') return
        const section = (toolCall.input as { section?: Section })?.section
        if (!section || !(section in SECTIONS)) {
          addToolOutput({ tool: 'goToSection', toolCallId: toolCall.toolCallId, output: 'Unknown section.' })
          return
        }
        const canScroll = onThisPage(section) && !panelCoversPage()
        if (canScroll) scrollToSection(section)
        addToolOutput({
          tool: 'goToSection',
          toolCallId: toolCall.toolCallId,
          output: canScroll
            ? `Scrolled the page to ${SECTIONS[section]}.`
            : `Showed the visitor a button that opens ${SECTIONS[section]}.`,
        })
      },
    })

  const busy = status === 'submitted' || status === 'streaming'

  // Keep the conversation across pages for this visit.
  useEffect(() => {
    if (status === 'ready' || status === 'error') writeStore(STORE_KEY, messages)
  }, [messages, status])

  // A little hello after a few seconds, once per visit.
  useEffect(() => {
    if (readStore(TEASED_KEY, false)) return
    const t = setTimeout(() => setTeaser(true), 4500)
    return () => clearTimeout(t)
  }, [])
  const dismissTeaser = useCallback(() => {
    setTeaser(false)
    writeStore(TEASED_KEY, true)
  }, [])

  // It leaves by itself if nobody answers.
  useEffect(() => {
    if (!teaser) return
    const t = setTimeout(dismissTeaser, 9000)
    return () => clearTimeout(t)
  }, [teaser, dismissTeaser])

  const openPanel = () => {
    dismissTeaser()
    setOpen(true)
  }
  const closePanel = useCallback(() => {
    setOpen(false)
    launcher.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    field.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') closePanel()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, closePanel])

  // Follow the newest message.
  useEffect(() => {
    const el = log.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, status, open])

  const send = (text: string) => {
    const t = text.trim().slice(0, MAX_TEXT)
    if (!t || busy) return
    if (error) clearError()
    sendMessage({ text: t })
    setInput('')
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send(input)
    }
  }

  const last = messages[messages.length - 1]
  const waiting =
    status === 'submitted' ||
    (status === 'streaming' && !(last?.role === 'assistant' && last.parts.some((p) => p.type === 'text' && p.text)))

  return (
    <div className="pebble-helper print:hidden">
      {/* The panel */}
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          className="pebble-panel fixed inset-x-3 bottom-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] flex flex-col overflow-hidden rounded-[1.75rem] border border-sparrow-line bg-sparrow-paper shadow-[0_30px_80px_-30px_rgba(14,42,36,0.55)] sm:inset-x-auto sm:right-5 sm:bottom-24 sm:top-auto sm:h-[min(620px,calc(100svh-8rem))] sm:w-[390px]"
        >
          <header className="sparrow-mint-bg flex items-center gap-3 border-b border-sparrow-line px-4 py-3">
            <PebbleBuddy mood={busy ? 'thinking' : 'idle'} className="h-10 w-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-base font-bold text-sparrow-ink">
                Pebble
              </h2>
              <p className="truncate text-xs font-medium text-sparrow-slate">{busy ? 'Thinking...' : 'Ask me about Pebble'}</p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stop()
                  setMessages([])
                  clearError()
                  writeStore(STORE_KEY, [])
                }}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-sparrow-pine transition-colors hover:bg-white/60"
              >
                Start over
              </button>
            )}
            <button
              type="button"
              onClick={closePanel}
              aria-label="Close chat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-sparrow-ink transition-colors hover:bg-white/60"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <div ref={log} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-5">
            <Bubble from="assistant">
              Hi, I'm Pebble! I can tell you how Pebble helps patients at home and the physios treating them. What would
              you like to know?
            </Bubble>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-sparrow-line bg-white px-3.5 py-2 text-left text-sm font-medium text-sparrow-ink transition-colors hover:border-sparrow-seafoam hover:bg-sparrow-mist"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) =>
              m.parts.map((part, i) => {
                const key = `${m.id}-${i}`
                if (part.type === 'text') {
                  if (!part.text) return null
                  return (
                    <Bubble key={key} from={m.role === 'user' ? 'user' : 'assistant'}>
                      {part.text}
                    </Bubble>
                  )
                }
                if (part.type === 'tool-goToSection' && part.state === 'output-available') {
                  const s = part.input.section
                  if (!(s in SECTIONS) || part.output.startsWith('Scrolled')) return null
                  return (
                    <div key={key} className="flex">
                      <a
                        href={hrefFor(s)}
                        onClick={(e) => {
                          if (onThisPage(s)) {
                            e.preventDefault()
                            setOpen(false)
                            scrollToSection(s)
                          }
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-sparrow-mint px-4 py-2 text-sm font-semibold text-sparrow-ink transition-colors hover:bg-sparrow-seafoam"
                      >
                        Show me {SECTIONS[s]}
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </a>
                    </div>
                  )
                }
                return null
              }),
            )}

            {waiting && (
              <div className="flex" aria-label="Pebble is typing">
                <span className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 ring-1 ring-sparrow-line">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="pebble-dot h-2 w-2 rounded-full bg-sparrow-seafoam"
                      style={{ animationDelay: `${d * 0.15}s` }}
                    />
                  ))}
                </span>
              </div>
            )}

            {error && !busy && (
              <div className="rounded-2xl bg-sparrow-sky px-4 py-3 text-sm text-sparrow-ink">
                Oops, I lost my train of thought.{' '}
                <button
                  type="button"
                  onClick={() => {
                    clearError()
                    regenerate()
                  }}
                  className="font-semibold text-sparrow-pine underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-sparrow-line bg-white px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-end gap-2 rounded-3xl bg-sparrow-paper p-1.5 ring-1 ring-sparrow-line focus-within:ring-2 focus-within:ring-sparrow-pine">
              <label htmlFor={`${panelId}-input`} className="sr-only">
                Ask Pebble a question
              </label>
              <textarea
                id={`${panelId}-input`}
                ref={field}
                rows={1}
                value={input}
                maxLength={MAX_TEXT}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ask me anything about Pebble"
                className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[15px] leading-6 text-sparrow-ink placeholder:text-sparrow-slate/70 focus:outline-none [field-sizing:content]"
              />
              {busy ? (
                <button
                  type="button"
                  onClick={() => stop()}
                  aria-label="Stop answering"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sparrow-ink text-white transition-colors hover:bg-sparrow-pine-deep"
                >
                  <span className="h-3 w-3 rounded-[3px] bg-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={!input.trim()}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sparrow-pine text-sparrow-on-pine transition-colors hover:bg-sparrow-pine-deep disabled:bg-sparrow-line disabled:text-sparrow-slate"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                </button>
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-sparrow-slate">
              Pebble is an AI and can get things wrong. Not medical advice.
            </p>
          </form>
        </div>
      )}

      {/* The hello bubble */}
      {teaser && !open && (
        <div className="pebble-teaser max-sm:hidden fixed right-5 bottom-[6.25rem] z-[60] flex max-w-[15rem] items-start gap-2 rounded-2xl rounded-br-md bg-white py-3 pr-2 pl-4 text-sm font-medium text-sparrow-ink shadow-[0_18px_40px_-18px_rgba(14,42,36,0.5)] ring-1 ring-sparrow-line">
          <button type="button" onClick={openPanel} className="text-left">
            Hi! I'm Pebble. Got a question? Ask me.
          </button>
          <button
            type="button"
            onClick={dismissTeaser}
            aria-label="Dismiss"
            className="-mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sparrow-slate hover:bg-sparrow-paper"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}

      {/* The launcher: Pebble itself */}
      <button
        ref={launcher}
        type="button"
        onClick={() => (open ? closePanel() : openPanel())}
        aria-label={open ? 'Close chat with Pebble' : 'Chat with Pebble'}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className={cn(
          'pebble-launcher group fixed right-3 bottom-3 sm:right-5 sm:bottom-5 z-[60] h-13 w-13 sm:h-[4.5rem] sm:w-[4.5rem] rounded-full focus-visible:outline-offset-4',
          open && 'max-sm:hidden',
        )}
      >
        <span className="absolute bottom-0.5 left-1/2 h-2.5 w-12 -translate-x-1/2 rounded-full bg-sparrow-ink/20 blur-[3px] transition-transform group-hover:scale-90" />
        <span className="pebble-hop absolute inset-0 block">
          <PebbleBuddy track={!open} mood={busy ? 'thinking' : 'idle'} className="h-full w-full drop-shadow-[0_6px_10px_rgba(14,42,36,0.25)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 group-active:scale-95" />
        </span>
      </button>

      <style>{`
        .pebble-hop { animation: pebble-hop 3.6s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        .pebble-panel { animation: pebble-panel-in 0.42s cubic-bezier(0.34, 1.3, 0.64, 1) both; transform-origin: bottom right; }
        .pebble-teaser { animation: pebble-panel-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; transform-origin: bottom right; }
        .pebble-dot { animation: pebble-dot 1s ease-in-out infinite; }
        @keyframes pebble-hop { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes pebble-panel-in { from { opacity: 0; transform: translateY(12px) scale(0.94); } }
        @keyframes pebble-dot { 0%, 100% { transform: translateY(0); opacity: 0.5; } 50% { transform: translateY(-4px); opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          .pebble-hop, .pebble-panel, .pebble-teaser, .pebble-dot { animation: none !important; }
        }
      `}</style>
    </div>
  )
}

function Bubble({ from, children }: { from: 'user' | 'assistant'; children: ReactNode }) {
  const mine = from === 'user'
  return (
    <div className={cn('flex', mine && 'justify-end')}>
      <p
        className={cn(
          'max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-6',
          mine
            ? 'rounded-br-md bg-sparrow-pine text-sparrow-on-pine'
            : 'rounded-bl-md bg-white text-sparrow-ink ring-1 ring-sparrow-line',
        )}
      >
        {children}
      </p>
    </div>
  )
}

export default PebbleHelper
