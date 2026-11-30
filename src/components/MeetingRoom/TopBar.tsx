import { Check, Copy, MonitorUp, ShieldCheck, Users } from 'lucide-react'
import { Wordmark } from '@/components/Wordmark'
import { MAX_PARTICIPANTS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { WithTooltip } from './CallButton'

const chip =
  'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill bg-stage-tile px-3 text-label-large text-on-stage'

/**
 * Meeting top bar. Phone: just the room chip (copy on tap) + status.
 * Tablet/desktop: wordmark, people count, status chips, room chip.
 * The chip says "Peer-to-peer" — never "end-to-end encrypted" (frame-level
 * E2E is disabled; media is DTLS-SRTP protected only).
 */
export function TopBar({
  roomId,
  participantCount,
  presentingLabel,
  isRecording,
  linkCopied,
  onCopyInvite,
}: {
  roomId: string | null
  participantCount: number
  presentingLabel: string | null
  isRecording: boolean
  linkCopied: boolean
  onCopyInvite: () => void
}) {
  return (
    <header className="stage-scope flex shrink-0 items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-4">
      <Wordmark tone="stage" className="hidden sm:inline-flex" />

      <div className="flex min-w-0 flex-1 items-center gap-2 sm:justify-center">
        <span
          className={cn(chip, 'hidden sm:inline-flex')}
          aria-label={`${participantCount} of ${MAX_PARTICIPANTS} people in this meeting`}
        >
          <Users className="size-4" aria-hidden />
          <span className="tabular-nums">
            {participantCount}/{MAX_PARTICIPANTS}
          </span>
        </span>
        {presentingLabel && (
          <span className={cn(chip, 'min-w-0 bg-primary-container text-on-primary-container')}>
            <MonitorUp className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{presentingLabel}</span>
          </span>
        )}
        {isRecording && (
          <span role="status" className={cn(chip, 'bg-error-container text-on-error-container')}>
            <span className="size-2 rounded-pill bg-error motion-safe:animate-pulse" aria-hidden />
            Recording
          </span>
        )}
      </div>

      {roomId && (
        <WithTooltip label="Copy invite link">
          <button
            type="button"
            onClick={onCopyInvite}
            aria-label={`Meeting ${roomId}. Copy invite link`}
            className={cn(chip, 'state-layer focus-ring relative min-w-0 cursor-pointer pr-2')}
          >
            <ShieldCheck className="size-4 shrink-0 text-stage-ring" aria-hidden />
            <span className="hidden text-on-stage-muted lg:inline">Peer-to-peer ·</span>
            <span className="truncate tabular-nums">{roomId}</span>
            <span className="flex size-7 items-center justify-center rounded-pill bg-surface-container-highest">
              {linkCopied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </span>
          </button>
        </WithTooltip>
      )}
    </header>
  )
}
