export interface Span { id: string; start: number; end: number }

/** Places overlapping spans side by side. Each overlapping group shares one column count. */
export function packColumns<T extends Span>(spans: T[]): (T & { col: number; cols: number })[] {
  const out: (T & { col: number; cols: number })[] = []
  let group: (T & { col: number; cols: number })[] = []
  let columnEnds: number[] = []
  const close = () => {
    for (const g of group) g.cols = columnEnds.length
    out.push(...group)
    group = []
    columnEnds = []
  }
  for (const s of [...spans].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (group.length && s.start >= Math.max(...columnEnds)) close()
    let col = columnEnds.findIndex((end) => end <= s.start)
    if (col < 0) col = columnEnds.length
    columnEnds[col] = s.end
    group.push({ ...s, col, cols: 1 })
  }
  close()
  return out
}
