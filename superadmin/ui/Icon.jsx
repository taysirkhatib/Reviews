// THE SUPER ADMIN'S LINE ICONS: thin lines on a 24 x 24 grid, in the colour of the text around them. The question icons
// are the rating page's own (src/ui/Icon.jsx), so the preview shows what guests see.
const PATHS = {
  grid: <path d="M4 4h6.5v7.5H4zM13.5 4H20v4.5h-6.5zM13.5 11.5H20V20h-6.5zM4 14.5h6.5V20H4z" />,
  food: <path d="M6 3v8M4 3v5a2 2 0 0 0 4 0V3M6 11v10M17 3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4M17 3v18" />,
  cake: <path d="M4 12h16v8H4zM4 15.5c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0 2.7-1 4 0M8 12V9M12 12V9M16 12V9M8 6v.5M12 6v.5M16 6v.5" />,
  eye: (
    <>
      <path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z" />
      <circle cx="12" cy="12" r="2.7" />
    </>
  ),
  spark: <path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9zM19 3v3.5M17.25 4.75h3.5" />,
  bell: <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10M10 20a2.2 2.2 0 0 0 4 0" />,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" />
    </>
  ),
  shield: <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6zM9 12l2.2 2.2L15.2 10" />,
  trend: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
  open: <path d="M14 4h6v6M20 4l-8.5 8.5M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />,
  fold: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M9 4.5v15M15.5 9.5L13 12l2.5 2.5" />
    </>
  ),
  next: <path d="M5 12h14M13 6l6 6-6 6" />,
  report: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 13h7M9 17h5" />
    </>
  ),
  snow: <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" />,
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-7 8 7v9H4z" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  sandwich: (
    <path d="M4 11.5C4 7.4 7.6 5 12 5s8 2.4 8 6.5zM3.5 14.5q2.1 1.7 4.2 0t4.3 0 4.3 0 4.2 0M4.5 17.5h15c0 1.7-1.3 2.5-3 2.5h-9c-1.7 0-3-.8-3-2.5z" />
  ),
  sub: (
    <path d="M3 10.5C3 7.5 5.5 6 8.5 6h7c3 0 5.5 1.5 5.5 4.5zM3 13q1.5-1.2 3 0t3 0 3 0 3 0 3 0 3 0M3 15.5h18c0 2-1.8 3-4 3H7c-2.2 0-4-1-4-3z" />
  ),
  chicken: (
    <>
      <path d="M15 3.5A5.5 5.5 0 0 1 20.5 9c0 4.2-3.8 6.5-7.5 6.5H8.5V11c0-3.7 2.3-7.5 6.5-7.5z" />
      <path d="M8.5 15.5l-2.6 2.6M5.9 18.1a1.7 1.7 0 1 0-2.7 1.2 1.7 1.7 0 1 0 1.5 1.5 1.7 1.7 0 1 0 1.2-2.7z" />
    </>
  ),
  scent: (
    <path d="M7.5 21c-2-2.4 2-4.6 0-7s2-4.6 0-7M12 18c-2-2.4 2-4.6 0-7s2-4.6 0-7M16.5 21c-2-2.4 2-4.6 0-7s2-4.6 0-7" />
  ),
  hourglass: (
    <path d="M6 3h12M6 21h12M7.5 3c0 4.5 4.5 5.5 4.5 9s-4.5 4.5-4.5 9M16.5 3c0 4.5-4.5 5.5-4.5 9s4.5 4.5 4.5 9" />
  ),
  gift: (
    <path d="M4.5 8.5h15V12h-15zM5.5 12v8h13v-8M12 8.5V20M12 8.5c-1-2.7-2.5-4-4-4a1.9 1.9 0 0 0 0 3.8c1.4.2 2.8.2 4 .2zM12 8.5c1-2.7 2.5-4 4-4a1.9 1.9 0 0 1 0 3.8c-1.4.2-2.8.2-4 .2z" />
  ),
  pizza: (
    <>
      <path d="M3.5 7.5C9 4 15 4 20.5 7.5L12 21zM4.7 9.5c4.8-2.7 9.8-2.7 14.6 0" />
      <circle cx="9.8" cy="12" r="1.3" />
      <circle cx="13.9" cy="12.3" r="1.3" />
      <circle cx="12" cy="16" r="1.1" />
    </>
  ),
  store: (
    <>
      <path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 2 3s2-1.3 2-3c0 1.7 1.3 3 3 3s3-1.3 3-3" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M3 10h18M15.5 15h2" />
      <path d="M6 6l9-3 1.5 3" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  sparkle: <path d="M12 3l1.8 5.4a2 2 0 0 0 1.3 1.3l5.4 1.8-5.4 1.8a2 2 0 0 0-1.3 1.3L12 20l-1.8-5.4a2 2 0 0 0-1.3-1.3l-5.4-1.8 5.4-1.8a2 2 0 0 0 1.3-1.3z" />,
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7" />
    </>
  ),
  send: <path d="M21 4L3 11l6 2.5L19 6l-7.5 9 .5 5 3-3.5 3.5 2.5z" />,
  database: (
    <>
      <ellipse cx="12" cy="6" rx="7.5" ry="3" />
      <path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.6.5-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z" />
      <path d="M7.5 12h.01M9.5 7.8h.01M14.5 7.8h.01" />
    </>
  ),
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  table: (
    <>
      <circle cx="12" cy="12" r="5" />
      <path d="M8.6 3.6a9.4 9.4 0 0 1 6.8 0M20.4 8.6a9.4 9.4 0 0 1 0 6.8M15.4 20.4a9.4 9.4 0 0 1-6.8 0M3.6 15.4a9.4 9.4 0 0 1 0-6.8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  down: <path d="M6 9l6 6 6-6" />,
  up: <path d="M6 15l6-6 6 6" />,
  alert: (
    <>
      <path d="M12 4L2.5 20h19z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14c1 1.5 2.4 2 4 2s3-.5 4-2M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  cup: (
    <>
      <path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2" />
    </>
  ),
  heart: <path d="M12 20s-7-4.2-7-9.5A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.5C19 15.8 12 20 12 20z" />,
  bag: (
    <>
      <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" />
      <path d="M9 11V7a3 3 0 0 1 6 0v4" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4h8l10 10-8 8z" />
      <circle cx="7.5" cy="8" r="1.2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </>
  ),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />,
  edit: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M10.8 12.2L20 3M16 7l3 3M14 9l2 2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  power: <path d="M12 3v8M7 6.2a8 8 0 1 0 10 0" />,
  undo: <path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  logout: <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M14 17l5-5-5-5M19 12H9" />,
  whatsapp: (
    <>
      <path d="M4 20l1.3-4.2A8.3 8.3 0 1 1 8.3 18.8z" />
      <path d="M9 8.7c-.4 2.7 3.2 6.4 6 6.2l.9-1.5-2-1.2-1 .8c-1-.4-1.7-1.1-2.1-2.1l.8-1-1.2-1.9z" />
    </>
  ),
  upload: <path d="M12 20V9M7 13l5-5 5 5M5 4h14" />,
  text: <path d="M5 6h14M12 6v13M9 19h6M5 6v2.5M19 6v2.5" />,
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  car: (
    <>
      <path d="M5 17H3.5v-4.2l2-4.6A2 2 0 0 1 7.3 7h9.4a2 2 0 0 1 1.8 1.2l2 4.6V17H19M9 17h6M3.5 12.5h17" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
  thumbUp: <path d="M7 11v9H4v-9zM7 11l3.6-7.2A1.9 1.9 0 0 1 14 5.2L13.3 9H19a2 2 0 0 1 2 2.4l-1.3 6.8A2.2 2.2 0 0 1 17.5 20H7" />,
};

export default function Icon({ name, size = 18, className = "" }) {
  return (
    <svg className={className ? `i ${className}` : "i"} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[name] || PATHS.star}
    </svg>
  );
}

// the R of the Rately logo, with its star
export const LogoR = ({ size }) => (
  <svg className="logo-r" viewBox="12 5 90 90" width={size} height={size} aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M26 10H56C75 10 88 23 88 40C88 57 75 70 56 70H46V82Q46 90 38 90H26Q18 90 18 82V18Q18 10 26 10ZM60 25Q63 37 75 40Q63 43 60 55Q57 43 45 40Q57 37 60 25Z"
    />
    <path d="M50 62H68C70 74 78 84 94 86Q96 90 92 90H72C64 90 56 80 50 62Z" />
  </svg>
);
