// Small helpers for building the page. Text always goes in as text, never as HTML,
// so nothing in our data files can ever run as code.

// Our text sizes are in rem, so they follow the browser's text size. An iPhone keeps its own "Larger text" setting
// and only tells a page about it through this one system font: 17px is the usual size. We only ever go up.
if (globalThis.CSS?.supports?.('font', '-apple-system-body') && globalThis.document?.body) {
  const probe = document.createElement('span');
  probe.style.font = '-apple-system-body';
  document.body.append(probe);
  const larger = parseFloat(getComputedStyle(probe).fontSize) / 17;
  probe.remove();
  if (larger > 1) document.documentElement.style.fontSize = `${Math.min(larger, 1.5) * 100}%`;
}

import './next-page.js';
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return node;
}

export function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children.flat());
  return node;
}

// Icons are drawn once in index.html as <symbol id="i-...">.
export const icon = name =>
  svgEl('svg', { class: name === 'go' ? 'icon flip' : 'icon', 'aria-hidden': 'true', focusable: 'false' }, svgEl('use', { href: `#i-${name}` }));
