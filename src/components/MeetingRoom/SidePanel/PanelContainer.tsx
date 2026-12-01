import type { CSSProperties, ReactNode } from 'react'
import { X } from 'lucide-react'
import { useMeetingStore } from '@/store/meetingStore'
import { useBreakpoint, useCompactLandscape } from '@/hooks/useBreakpoint'
import { BottomSheet, BottomSheetContent, BottomSheetTitle } from '@/components/expressive/bottom-sheet'
import { SideSheet, SideSheetContent, SideSheetTitle } from '@/components/expressive/side-sheet'
import { Tab, Tabs, TabsList } from '@/components/expressive/tabs'
import { Badge } from '@/components/expressive/badge'
import { IconButton } from '@/components/expressive/icon-button'
import { cn } from '@/lib/utils'
import { panelTransitionKey } from '@/lib/stageMotion'
import { useTransitionedValue } from '@/hooks/useTransitionedValue'

type PanelTab = 'chat' | 'people'

/**
 * Chat / People container, one per breakpoint:
 *   phone   → bottom sheet (drag handle, swipe down or tap outside to close)
 *   tablet  → side sheet over the stage
 *   desktop → docked 340px panel beside the stage
 * The store's isChatOpen / isParticipantsOpen stay the source of truth.
 */
export function PanelContainer({ chat, people }: { chat: ReactNode; people: ReactNode }) {
  const breakpoint = useBreakpoint()
  // A sideways phone is too short for a bottom sheet; use the side sheet.
  const sideways = useCompactLandscape()
  const isChatOpen = useMeetingStore((s) => s.isChatOpen)
  const isParticipantsOpen = useMeetingStore((s) => s.isParticipantsOpen)
  const toggleChat = useMeetingStore((s) => s.toggleChat)
  const toggleParticipants = useMeetingStore((s) => s.toggleParticipants)
  const unread = useMeetingStore((s) => s.unreadChatCount)
  const peopleCount = useMeetingStore((s) => 1 + Object.keys(s.peers).length)

  const open = isChatOpen || isParticipantsOpen
  const tab: PanelTab = isParticipantsOpen ? 'people' : 'chat'
  const title = tab === 'chat' ? 'Messages' : 'People'

  // Desktop only: the docked panel slides in and the video tiles glide to make
  // room (one View Transition). Sheets on smaller screens animate themselves.
  const animated = panelTransitionKey(breakpoint, sideways, open, tab) !== null
  const docked = useTransitionedValue(
    { open, tab },
    (v) => `${v.open}:${v.tab}`,
    'panel',
    animated,
  )
  const dockedTitle = docked.tab === 'chat' ? 'Messages' : 'People'

  const close = () => {
    if (isChatOpen) toggleChat()
    if (isParticipantsOpen) toggleParticipants()
  }
  const select = (next: PanelTab) => {
    if (next === 'chat' && !isChatOpen) toggleChat()
    if (next === 'people' && !isParticipantsOpen) toggleParticipants()
  }

  // Built for a given tab: sheets use the live tab; the docked desktop panel
  // uses the displayed (transitioned) one, so nothing it renders runs ahead of
  // the animation — e.g. Chat must not mount while People closes, or it would
  // send "seen" receipts.
  const closeButton = (forTab: PanelTab) => (
    <IconButton aria-label={`Close ${(forTab === 'chat' ? 'Messages' : 'People').toLowerCase()}`} onClick={close}>
      <X aria-hidden />
    </IconButton>
  )

  const tabs = (forTab: PanelTab) => (
    <Tabs value={forTab} onValueChange={(v) => select(v as PanelTab)}>
      <TabsList variant="secondary" aria-label="Panel">
        <Tab value="chat" badge={unread > 0 && forTab !== 'chat' ? <Badge count={unread} /> : undefined}>
          Chat
        </Tab>
        <Tab value="people">People · {peopleCount}</Tab>
      </TabsList>
    </Tabs>
  )

  const body = (forTab: PanelTab) => (
    <div className="flex min-h-0 flex-1 flex-col">{forTab === 'chat' ? chat : people}</div>
  )

  if (breakpoint === 'phone' && !sideways) {
    return (
      <BottomSheet open={open} onOpenChange={(next) => !next && close()}>
        <BottomSheetContent className="h-[78dvh] [&>div:last-child]:gap-2 [&>div:last-child]:px-0">
          <div className="-mt-2 flex items-center justify-between gap-2 px-2">
            <BottomSheetTitle className="px-2">{title}</BottomSheetTitle>
            {closeButton(tab)}
          </div>
          {tabs(tab)}
          {body(tab)}
        </BottomSheetContent>
      </BottomSheet>
    )
  }

  if (breakpoint === 'tablet' || sideways) {
    return (
      <SideSheet open={open} onOpenChange={(next) => !next && close()}>
        <SideSheetContent>
          <div className="flex min-h-16 shrink-0 items-center gap-2 pe-3 ps-6 pt-3">
            <SideSheetTitle className="flex-1 text-on-surface">{title}</SideSheetTitle>
            {closeButton(tab)}
          </div>
          {tabs(tab)}
          {body(tab)}
        </SideSheetContent>
      </SideSheet>
    )
  }

  if (!docked.open) return null
  return (
    <aside
      aria-label={dockedTitle}
      style={{ viewTransitionName: 'side-panel' } as CSSProperties}
      className={cn('flex w-[340px] shrink-0 flex-col overflow-hidden rounded-tile bg-surface-container-low text-on-surface')}
    >
      <div className="flex min-h-14 shrink-0 items-center gap-2 pe-2 ps-5 pt-2">
        <h2 className="flex-1 text-title-large">{dockedTitle}</h2>
        {closeButton(docked.tab)}
      </div>
      {tabs(docked.tab)}
      {body(docked.tab)}
    </aside>
  )
}
