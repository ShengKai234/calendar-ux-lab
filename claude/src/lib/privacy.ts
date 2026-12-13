export interface LabelChoice { discreet: boolean; label: string }

/**
 * Name for surfaces other people may glimpse: calendar cells, agenda rows, tooltips,
 * browser tab titles, toasts. It never returns the explicit name, even with discreet mode off.
 */
export const previewLabel = (c: LabelChoice, neutral: string) => (c.discreet && c.label.trim()) || neutral

/** Name for the menu and the page itself, where the user decides. */
export const pageLabel = (c: LabelChoice, neutral: string, explicit: string) =>
  c.discreet ? c.label.trim() || neutral : explicit
