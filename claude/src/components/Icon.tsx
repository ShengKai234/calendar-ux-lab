const paths = {
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  receipt: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  desktop: 'M3 5h18v11H3zM9 20h6M12 16v4',
  phone: 'M7 3h10v18H7zM11 18h2',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  left: 'M14.5 5 8 12l6.5 7',
  right: 'M9.5 5 16 12l-6.5 7',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  key: 'M8 15a4 4 0 1 1 3.5-6H21v3h-2v3h-3v-3h-4.500A4 4 0 0 1 8 15zM8 11h.01',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z',
  eyeOff: 'M4 4l16 16M9.500 6A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 8a17 17 0 0 0-3.500 4S6 18.500 12 18.500a9 9 0 0 0 3.500-.7',
  sync: 'M19 8a8 8 0 0 0-14 1M5 4v5h5M5 16a8 8 0 0 0 14-1M19 20v-5h-5',
  check: 'M5 12.500 10 17.500 19.500 7',
  warn: 'M12 4 2.500 20h19zM12 10v5M12 17.500h.01',
  layers: 'M12 4 3 9l9 5 9-5zM3 14l9 5 9-5',
  edit: 'M4 20l1-4L16 5l3 3L8 19z',
  logout: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
  repeat: 'M5 11V8h13M15 5l3 3-3 3M19 13v3H6M9 19l-3-3 3-3',
  leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-13 13M5 20c2-6 5-9 9-11',
  star: 'M12 4l2.400 5.100 5.600.7-4.100 3.800 1.100 5.500L12 16.400 7 19.100l1.100-5.500L4 9.800l5.600-.7z',
  bookmark: 'M7 4h10v16l-5-4-5 4z',
  ring: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
}
export type IconName = keyof typeof paths

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={size < 15 ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

/** A tracker's emoji, drawn with the system emoji font. No external assets. */
export function Emoji({ value, size = 20 }: { value: string; size?: number }) {
  return <span className="emoji" aria-hidden="true" style={{ fontSize: size, width: size * 1.2, height: size * 1.2 }}>{value}</span>
}
