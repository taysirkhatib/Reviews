// computers see the site at 90% (styles/base.css), so what the pointer measures and what styles count differ
export const zoomOf = (el) => el.getBoundingClientRect().width / el.offsetWidth || 1;
