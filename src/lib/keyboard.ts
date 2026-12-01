// Esc used to leave the call unconditionally. With menus, sheets and dialogs
// in the UI, Esc must close the topmost overlay first and only leave when
// nothing is open.

const OVERLAY_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'

export function shouldLeaveOnEscape(
  e: Pick<KeyboardEvent, 'key' | 'defaultPrevented'>,
  overlayOpen: boolean,
): boolean {
  return e.key === 'Escape' && !e.defaultPrevented && !overlayOpen
}

/** True when a modal-ish popup (Base UI dialog/menu/select/sheet) is showing. */
export function isOverlayOpen(doc: Document = document): boolean {
  return Array.from(doc.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)).some((el) => !el.closest('[hidden]'))
}
