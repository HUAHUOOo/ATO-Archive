window.symbol = (() => {
  const paths = {
    refresh:'M20 10a8 8 0 0 0-13.7-3.7L4 9m0-5v5h5M4 14a8 8 0 0 0 13.7 3.7L20 15m0 5v-5h-5',
    home:'M3 10 12 3l9 7v10H3zM9 20v-7h6v7',
    book:'M12 6C10 4 5 4 2 5v14q5-2 10 1 5-3 10-1V5c-3-1-8-1-10 1v14',
    person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 1 1 16 0Z',
    lore:'M9 3h6l-1 4c0 3 5 4 4 8-.5 3-4 4-3 6H9c1-2-2-3-3-6-1-4 4-5 4-8L9 3ZM8 3h8M9 9C4 5 1 10 6 14m9-5c5-4 8 1 3 5M7 12h10M7 16h10',
    cards:'M9 3h11v16H9zM6 6l-4 1 3 14 10-1M14.5 7l2.5 4-2.5 4-2.5-4Z',
    quote:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',
    art:'M2 5h20v14H2zM3 17l6-6 5 5 3-3 5 5M17 9a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0Z',
    appendix:'M4 3h16v18H4zM4 9h16m-16 6h16M10 3v18',
    save:'M6 3h12v18l-6-4-6 4V3Z', clock:'M4 5v5h5M4 10a8.5 8.5 0 1 1 .7 6M12 7v5l3 2',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    moon:'M21 14A9 9 0 1 1 10 3 9 9 0 0 0 21 14Z',
    find:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8 12l3 3 5-6',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
    down:'m6 9 6 6 6-6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7', arrow:'M4 12h16m-6-6 6 6-6 6',
    menu:'M3 5h18M3 12h18M3 19h18',close:'M5 5l14 14M5 19 19 5',
    check:'M4 13l5 5L20 6',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
    link:'M9 15l6-6M8 10l-3 3a4.3 4.3 0 0 0 6 6l3-3M16 14l3-3a4.3 4.3 0 1 0-6-6l-3 3',
    expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',adjust:'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM16 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'
  };
  return (name,size=18) => `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
})();
