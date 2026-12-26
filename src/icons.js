// Hand-drawn line icons for the buttons. They take the text colour.
const svg = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  map: svg('<path d="M7 21V3.5l10 4-10 4"/><path d="M3.5 21h13"/><circle cx="20" cy="20" r="1.3" fill="currentColor"/>'),
  hint: svg('<path d="M9 17.5c0-2.4-3-3.6-3-7.5a6 6 0 0 1 12 0c0 3.9-3 5.1-3 7.5z"/><path d="M10 21.3h4"/>'),
  emote: svg('<path d="M20.5 11.2c0 4.2-3.8 7.4-8.5 7.4-1 0-2-.1-2.900-.4L4.500 20.500l1-4C4.200 15.100 3.500 13.200 3.500 11.200 3.500 7 7.300 3.800 12 3.800s8.500 3.200 8.500 7.400z"/><path d="M9 10v.1M15 10v.1"/><path d="M9.200 13.300c1.600 1.500 4 1.500 5.600 0"/>'),
  menu: svg('<path d="M4.500 6.500h15M4.500 12h15M4.500 17.500h15"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  prev: svg('<path d="M14.500 5.500L8 12l6.500 6.500"/>'), next: svg('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'), dice: svg('<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M9 9v.1M15 15v.1M15 9v.1M9 15v.1"/>'),
  globe: svg('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 2.600 3.600 5.600 3.600 8.500s-.6 5.900-3.600 8.500c-3-2.600-3.600-5.600-3.600-8.500s.6-5.900 3.600-8.500z"/>'),
  share: svg('<path d="M12 15V4M8 7.500L12 3.700l4 3.800"/><path d="M6 11.500H5v9h14v-9h-1"/>'),
  group: svg('<circle cx="8.500" cy="9" r="3.600"/><path d="M2.500 20c.4-3.800 2.700-5.600 6-5.600s5.600 1.800 6 5.600"/><path d="M15.500 5.700a3.600 3.600 0 0 1 0 6.600M18 14.800c2 .8 3.200 2.500 3.500 5.200"/>'),
  cup: svg('<path d="M7 4h10v5.500a5 5 0 0 1-10 0z"/><path d="M7 6H3.800c0 3 1.200 4.600 3.500 5M17 6h3.200c0 3-1.200 4.600-3.500 5M12 14.500V18M8.500 20.500h7"/>'),
  gear: svg('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>'),
  help: svg('<path d="M8.300 8.600a3.800 3.800 0 1 1 5.700 3.300c-1.300.8-2 1.500-2 3"/><path d="M12 19.300v.1"/>'),
  aim: svg('<path d="M4 12h16M7.500 8L3.500 12l4 4M16.500 8l4 4-4 4"/>'), pull: svg('<circle cx="12" cy="7.500" r="4"/><path d="M12 14v6.500M8.700 17.500l3.300 3.300 3.300-3.300"/>'),
  star: svg('<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/>'), card: svg('<rect x="4.500" y="3.500" width="15" height="17" rx="3"/><path d="M8.500 8.500h7M8.500 12.500h7M8.500 16.500h3.500"/>')
};
