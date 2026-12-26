export type Tab = Window

/**
 * A new tab, or null when the browser blocks it. Call it inside the click or
 * submit itself: browsers block a tab opened after an await. `noopener` would
 * return no handle to navigate, so the opener is cleared by hand.
 */
export function openTab(): Tab | null {
  const tab = window.open('', '_blank')
  if (tab) tab.opener = null
  return tab
}

/** Sends a tab from `openTab` to one of our own paths. */
export function showInTab(tab: Tab, path: string): void {
  tab.location.href = new URL(path, window.location.origin).href
}
