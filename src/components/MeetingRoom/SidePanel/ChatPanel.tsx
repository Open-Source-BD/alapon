import { useEffect, useRef, useState } from 'react'
import { SendHorizontal, X, Smile, CornerUpLeft, Copy, Trash2, SmilePlus, Check, CheckCheck, Paperclip, FileText, Download, MoreHorizontal } from 'lucide-react'
import { useMeetingStore, type ChatMessage, type ReplyRef } from '@/store/meetingStore'
import { EmojiPicker } from '../EmojiPicker'
import { REACTION_EMOJIS } from '@/lib/emoji'
import { cn } from '@/lib/utils'
import { IconButton } from '@/components/expressive/icon-button'

// Small round text-colored icon button used for message actions and the composer.
const plainIcon = (size: 'sm' | 'md') =>
  cn(
    'state-layer focus-ring relative inline-flex shrink-0 items-center justify-center rounded-pill text-on-surface-variant',
    size === 'sm' ? 'size-8' : 'size-10',
  )

interface ChatPanelProps {
  // Provided by MeetingRoom's single useWebRTC instance so chat uses the same
  // peer connections as the media (no second WebRTC stack).
  sendChatMessage: (text: string, replyTo?: ReplyRef) => void
  sendTyping: (typing: boolean) => void
  sendMessageReaction: (msgId: string, emoji: string) => void
  sendMessageDelete: (msgId: string) => void
  sendReceipt: (msgId: string, state: 'delivered' | 'seen') => void
  sendFile: (file: File) => void
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

// ✓ sent, ✓✓ delivered to everyone, ✓✓ (cobalt) seen by everyone.
function ReceiptTicks({ msg, peerCount }: { msg: ChatMessage; peerCount: number }) {
  if (peerCount === 0) return <Check className="h-3.5 w-3.5 text-on-surface-variant" aria-label="Sent" />
  const seen = (msg.seenBy?.length ?? 0) >= peerCount
  const delivered = (msg.deliveredTo?.length ?? 0) >= peerCount
  if (seen) return <CheckCheck className="h-3.5 w-3.5 text-primary" aria-label="Seen by everyone" />
  if (delivered) return <CheckCheck className="h-3.5 w-3.5 text-on-surface-variant" aria-label="Delivered" />
  return <Check className="h-3.5 w-3.5 text-on-surface-variant" aria-label="Sent" />
}

const URL_RE = /(https?:\/\/[^\s]+)/g

// Render message text with clickable links. split() keeps captured URLs as
// separate segments; test each with a non-global regex (a /g regex's lastIndex
// makes .test() stateful/unreliable).
function linkify(text: string, onPrimary = false) {
  return text.split(URL_RE).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className={cn('break-all underline underline-offset-2', onPrimary ? 'text-on-primary-container' : 'text-primary')}
      >
        {part}
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

interface BubbleProps {
  msg: ChatMessage
  isOwn: boolean
  localUid: string
  peerCount: number
  onReply: (m: ChatMessage) => void
  onReact: (msgId: string, emoji: string) => void
  onDelete: (msgId: string) => void
  onCopy: (text: string) => void
  /** True for messages that arrive while the panel is open — they ease in. */
  animateIn?: boolean
}

function MessageBubble({ msg, isOwn, localUid, peerCount, onReply, onReact, onDelete, onCopy, animateIn }: BubbleProps) {
  const [reactOpen, setReactOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenus = () => {
    setMenuOpen(false)
    setReactOpen(false)
  }

  const time = new Date(msg.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  const actionBtn = cn(plainIcon('sm'))

  return (
    <div className={cn('group relative flex flex-col gap-1', isOwn ? 'items-end' : 'items-start', animateIn && 'enter-rise')}>
      <div className={cn('flex items-baseline gap-2 px-1', isOwn && 'flex-row-reverse')}>
        <span className="text-xs font-bold text-on-surface">{isOwn ? 'You' : msg.fromName}</span>
        <span className="text-xs text-on-surface-variant">{time}</span>
        {isOwn && !msg.deleted && <ReceiptTicks msg={msg} peerCount={peerCount} />}
      </div>

      <div className={cn('relative max-w-[85%]', isOwn ? 'pl-8' : 'pr-8')}>
        <div
          className={cn(
            'overflow-hidden rounded-2xl',
            msg.file && !msg.deleted && msg.file.type.startsWith('image/')
              ? ''
              : isOwn
                ? 'rounded-br-md bg-primary-container px-3.5 py-2 text-on-primary-container'
                : 'rounded-bl-md bg-surface-container-highest px-3.5 py-2 text-on-surface',
            msg.deleted && 'bg-surface-container-high text-on-surface-variant'
          )}
        >
          {/* Quoted reply */}
          {msg.replyTo && !msg.deleted && (
            <div
              className={cn(
                'mb-1.5 rounded-lg border-l-[3px] px-2 py-1 text-xs',
                isOwn ? 'border-on-primary-container/60 bg-on-primary-container/10 text-on-primary-container' : 'border-primary bg-surface text-on-surface-variant'
              )}
            >
              <span className="font-bold">{msg.replyTo.fromName}</span>
              <span className="ml-1 line-clamp-2">{msg.replyTo.text || 'Deleted message'}</span>
            </div>
          )}

          {msg.deleted ? (
            <p className="text-sm italic text-on-surface-variant">This message was deleted</p>
          ) : msg.file ? (
            msg.file.type.startsWith('image/') ? (
              <a href={msg.file.url} target="_blank" rel="noopener noreferrer" aria-label={`Open image ${msg.file.name}`}>
                <img
                  src={msg.file.url}
                  alt={msg.file.name}
                  className="max-h-56 max-w-full rounded-2xl border border-outline-variant object-cover"
                />
              </a>
            ) : (
              <a
                href={msg.file.url}
                download={msg.file.name}
                className="-mx-1 flex items-center gap-2.5 rounded-xl px-1 py-0.5 text-sm"
                aria-label={`Download ${msg.file.name}`}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    isOwn ? 'bg-on-primary-container/15' : 'bg-surface'
                  )}
                >
                  <FileText className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{msg.file.name}</span>
                  <span className={cn('text-xs', 'opacity-80')}>
                    {formatBytes(msg.file.size)}
                  </span>
                </span>
                <Download className="h-4 w-4 shrink-0" aria-hidden />
              </a>
            )
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm leading-[1.43]">{linkify(msg.text, isOwn)}</p>
          )}
        </div>

        {/* Message actions. A ⋯ trigger (always visible on touch, hover on desktop)
            opens the toolbar DOWNWARD so it's never clipped by the scroll list. */}
        {!msg.deleted && (
          <>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Message actions"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className={cn(
                actionBtn,
                'absolute top-0.5 z-10 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100',
                isOwn ? 'left-0' : 'right-0'
              )}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={closeMenus} aria-hidden />
                <div
                  role="menu"
                  className={cn(
                    'absolute top-9 z-30 flex items-center gap-0.5 rounded-pill bg-surface-container-high p-1 shadow-elevation-2',
                    isOwn ? 'left-0' : 'right-0'
                  )}
                >
                  <div className="relative">
                    <button
                      role="menuitem"
                      onClick={() => setReactOpen((o) => !o)}
                      aria-label="React to message"
                      aria-expanded={reactOpen}
                      className={actionBtn}
                    >
                      <SmilePlus className="h-4 w-4" />
                    </button>
                    {reactOpen && (
                      <div
                        className={cn(
                          'absolute top-full z-40 mt-2 flex gap-0.5 rounded-pill bg-surface-container-high p-1 shadow-elevation-2',
                          isOwn ? 'left-0' : 'right-0'
                        )}
                      >
                        {REACTION_EMOJIS.map((e) => (
                          <button
                            key={e}
                            onClick={() => {
                              onReact(msg.id, e)
                              closeMenus()
                            }}
                            aria-label={`React with ${e}`}
                            className="flex h-8 w-8 items-center justify-center rounded-pill text-lg transition-colors hover:bg-surface-container-highest focus-ring"
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    role="menuitem"
                    onClick={() => {
                      onReply(msg)
                      closeMenus()
                    }}
                    aria-label="Reply to message"
                    className={actionBtn}
                  >
                    <CornerUpLeft className="h-4 w-4" />
                  </button>
                  {!msg.file && (
                    <button
                      role="menuitem"
                      onClick={() => {
                        onCopy(msg.text)
                        closeMenus()
                      }}
                      aria-label="Copy message"
                      className={actionBtn}
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  )}
                  {isOwn && (
                    <button
                      role="menuitem"
                      onClick={() => {
                        onDelete(msg.id)
                        closeMenus()
                      }}
                      aria-label="Delete message for everyone"
                      className={cn(actionBtn, 'hover:bg-error-container hover:text-on-error-container')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Reaction chips */}
      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
        <div className="flex flex-wrap gap-1 px-1">
          {Object.entries(msg.reactions).map(([emoji, uids]) => {
            const mine = uids.includes(localUid)
            return (
              <button
                key={emoji}
                onClick={() => onReact(msg.id, emoji)}
                aria-pressed={mine}
                aria-label={`${emoji} ${uids.length}${mine ? ', you reacted' : ''}`}
                className={cn(
                  'flex h-7 items-center gap-1 rounded-pill border px-2 text-xs font-bold transition-colors focus-ring',
                  mine
                    ? 'border-primary bg-primary-container text-on-primary-container'
                    : 'border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-container-high'
                )}
              >
                <span>{emoji}</span>
                <span className="tabular-nums">{uids.length}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ChatPanel({
  sendChatMessage,
  sendTyping,
  sendMessageReaction,
  sendMessageDelete,
  sendReceipt,
  sendFile,
}: ChatPanelProps) {
  const [messageText, setMessageText] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [replyingTo, setReplyingTo] = useState<ReplyRef | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Grow the textarea with its content, up to a cap, then scroll.
  const autoGrow = () => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const isTypingRef = useRef(false)
  const seenSentRef = useRef<Set<string>>(new Set())

  const chatMessages = useMeetingStore((s) => s.chatMessages)
  // Messages already there when the panel opens appear at once; new ones ease in.
  const [initialIds] = useState(() => new Set(chatMessages.map((m) => m.id)))
  const localUid = useMeetingStore((s) => s.localUid)
  const peers = useMeetingStore((s) => s.peers)
  const peersTyping = useMeetingStore((s) => s.peersTyping)
  const addToast = useMeetingStore((s) => s.addToast)

  const peerCount = Object.keys(peers).length

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // The panel only mounts while open, so any others' message visible here counts
  // as seen — send a 'seen' receipt once per message.
  useEffect(() => {
    for (const m of chatMessages) {
      if (m.fromUid !== localUid && !m.deleted && !seenSentRef.current.has(m.id)) {
        seenSentRef.current.add(m.id)
        sendReceipt(m.id, 'seen')
      }
    }
  }, [chatMessages, localUid, sendReceipt])

  useEffect(() => {
    return () => {
      if (isTypingRef.current) sendTyping(false)
      clearTimeout(typingTimeoutRef.current)
    }
  }, [sendTyping])

  const setTyping = (typing: boolean) => {
    if (typing === isTypingRef.current) return
    isTypingRef.current = typing
    sendTyping(typing)
  }

  const handleChange = (value: string) => {
    setMessageText(value)
    if (value.trim()) {
      setTyping(true)
      clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = setTimeout(() => setTyping(false), 2000)
    } else {
      setTyping(false)
    }
  }

  const handleSendMessage = () => {
    if (!messageText.trim()) return
    sendChatMessage(messageText, replyingTo ?? undefined)
    setMessageText('')
    setReplyingTo(null)
    setTyping(false)
    clearTimeout(typingTimeoutRef.current)
    if (inputRef.current) inputRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const insertEmoji = (emoji: string) => {
    setMessageText((t) => t + emoji)
    setEmojiOpen(false)
    inputRef.current?.focus()
  }

  const handleReply = (m: ChatMessage) => {
    setReplyingTo({ id: m.id, fromName: m.fromUid === localUid ? 'You' : m.fromName, text: m.text })
    inputRef.current?.focus()
  }

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      addToast('Message copied', 'success')
    } catch {
      addToast('Could not copy the message', 'error')
    }
  }

  const typingNames = Object.keys(peersTyping)
    .filter((uid) => peersTyping[uid] && uid !== localUid)
    .map((uid) => peers[uid]?.name || 'Someone')
  const typingLabel =
    typingNames.length === 0
      ? ''
      : typingNames.length === 1
        ? `${typingNames[0]} is typing…`
        : typingNames.length === 2
          ? `${typingNames[0]} and ${typingNames[1]} are typing…`
          : 'Several people are typing…'

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-label="Chat messages">
        {chatMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-bold text-on-surface">No messages yet</p>
            <p className="mt-1 text-sm text-on-surface-variant">
              Messages and files go straight to people in the call and disappear when it ends.
            </p>
          </div>
        ) : (
          <>
            {chatMessages.map((msg) => (
              <MessageBubble
                key={msg.id}
                animateIn={!initialIds.has(msg.id)}
                msg={msg}
                isOwn={msg.fromUid === localUid}
                localUid={localUid}
                peerCount={peerCount}
                onReply={handleReply}
                onReact={sendMessageReaction}
                onDelete={sendMessageDelete}
                onCopy={handleCopy}
              />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Typing indicator */}
      <div className="h-5 px-5 text-xs text-on-surface-variant" aria-live="polite">
        {typingLabel}
      </div>

      {/* Reply bar */}
      {replyingTo && (
        <div className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-xl border-l-[3px] border-primary bg-surface-container-high py-1.5 pl-3 pr-1 text-xs">
          <div className="min-w-0">
            <span className="font-bold text-on-surface">Replying to {replyingTo.fromName}</span>
            <p className="truncate text-on-surface-variant">{replyingTo.text}</p>
          </div>
          <button
            onClick={() => setReplyingTo(null)}
            aria-label="Cancel reply"
            className={plainIcon('sm')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-1 rounded-3xl border border-outline bg-surface p-1 transition-colors focus-within:border-primary focus-within:shadow-[inset_0_0_0_1px_var(--ex-color-primary)]">
          <div className="relative">
            <button
              onClick={() => setEmojiOpen((o) => !o)}
              aria-label="Insert emoji"
              aria-expanded={emojiOpen}
              className={plainIcon('md')}
            >
              <Smile className="h-5 w-5" />
            </button>
            {emojiOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setEmojiOpen(false)} aria-hidden />
                <div className="absolute bottom-full left-0 z-30 mb-3">
                  <EmojiPicker onSelect={insertEmoji} />
                </div>
              </>
            )}
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach a file (up to 25 MB)"
            className={plainIcon('md')}
          >
            <Paperclip className="h-5 w-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) sendFile(file)
              e.target.value = ''
            }}
          />
          <label htmlFor="chat-input" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={messageText}
            onChange={(e) => {
              handleChange(e.target.value)
              autoGrow()
            }}
            onKeyDown={handleKeyDown}
            placeholder="Message everyone"
            aria-describedby="chat-hint"
            className="min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <IconButton
            onClick={handleSendMessage}
            disabled={!messageText.trim()}
            aria-label="Send message"
            variant="filled"
            size="sm"
          >
            <SendHorizontal aria-hidden />
          </IconButton>
        </div>
        <p id="chat-hint" className="mt-2 px-2 text-xs text-on-surface-variant">
          Enter to send, Shift+Enter for a new line
        </p>
      </div>
    </div>
  )
}
