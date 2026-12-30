const paths = {
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
  compass: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm4-14-2.5 5.5L8 16l2.5-5.5L16 8Z",
  calendar: "M8 3v4m8-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3 10h3",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  journal: "M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 0v18m3-13h5m-5 4h5",
  pin: "M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  search: "M15.5 15.5 21 21m-3.5-10A6.5 6.5 0 1 1 4.5 11a6.5 6.5 0 0 1 13 0Z",
  filter: "M4 7h5m4 0h7M4 17h9m4 0h3M13 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  arrow: "M6 18 18 6M8 6h10v10",
  close: "m6 6 12 12M18 6 6 18",
  heart: "M12 21 4.6 13.9C-2 7.6 6.7.4 12 7c5.3-6.6 14 0.6 7.4 6.9Z",
  profile: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
  bookmark: "M6 4h12v17l-6-4-6 4Z",
  sidebarClose: "M4 5h16v14H4Zm6 0v14m6-10-3 3 3 3",
  sidebarOpen: "M4 5h16v14H4Zm6 0v14m4-10 3 3-3 3",
  back: "m14 6-6 6 6 6",
  next: "m10 6 6 6-6 6",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9.1 9a3 3 0 0 1 5.8 1c0 1.7-2.9 2.3-2.9 4m0 3h.01",
  restaurant: "M4 3v5a3 3 0 0 0 6 0V3M7 3v18m13-18v18m0-18c-3 1-5 4-5 8v2h5",
  cafe: "M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm13 1h2a2.5 2.5 0 0 1 0 5h-2M3 21h17M8 3v2m4-2v2",
  park: "M12 21v-5m-7 0 3-5H6l6-8 6 8h-2l3 5H5Z",
  art_gallery: "M3 5h18v14H3Zm0 10 5-4 5 4 3-2 5 4M16 8h.01",
  event_venue: "M4 5h16v14H4v-4a3 3 0 0 0 0-6V5Zm12 3v1m0 3v1m0 3v1",
  hotel: "M3 20V5m0 11h18v4M3 9h6v7m0-5h9a3 3 0 0 1 3 3v2",
  wifiOff: "M2 2l20 20M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M16.9 11.3a10 10 0 0 1 2.1 1.6M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5c4-.4 8.1.9 11.3 3.8",
  refresh: "M3 12a9 9 0 0 1 15.3-6.4L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.3 6.4L3 16M3 21v-5h5",
  check: "m5 12.5 4.2 4.2L19 7",
  locate: "M12 2v3m0 14v3M2 12h3m14 0h3m-10 5a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
  chevronDown: "m6 9 6 6 6-6",
} as const;

export type AppIconName = keyof typeof paths;

export default function AppIcon({ name }: { name: AppIconName }) {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" viewBox="0 0 24 24" width="24">
      <path d={paths[name]} />
    </svg>
  );
}
