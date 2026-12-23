// Zoek de verschillen, the one piece that needs a page: how big a thing is drawn. A hidden SVG of the page's size,
// the thing drawn alone in it with Verhalen's own drawing (sceneDataSvg), and its box read with getBBox. Used by the
// lab page (verschillen.js) and the design mockups (docs/design/mockups-2026-12b/src/data.js).
export function measurer(sceneDataSvg, doc = document) {
  const host = doc.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'absolute';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = '400px';
  host.style.height = '300px';
  doc.body.appendChild(host);
  const memo = new Map();
  return (item) => {
    const key = JSON.stringify(item);
    if (memo.has(key)) return memo.get(key);
    host.innerHTML = sceneDataSvg({ bg: 'sky', items: [item] });
    const g = host.querySelector('[data-i="0"]');
    const b = g ? g.getBBox() : { x: item[1], y: item[2], width: 0, height: 0 };
    const box = { x: b.x, y: b.y, w: b.width, h: b.height };
    memo.set(key, box);
    return box;
  };
}
