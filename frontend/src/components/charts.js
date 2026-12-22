import { esc } from '../utils/dom.js';

/** Pure CSS bar chart — widths animate via the .bar-fill transition. */
export function barChart(items) {
  const max = Math.max(...items.map((i) => i.count), 1);
  return items.map((item) => `
    <div class="bar-row">
      <span>${esc(item.name)}</span>
      <div class="bar-track"><div class="bar-fill" data-width="${Math.round((item.count / max) * 100)}" style="width:0%"></div></div>
      <span class="bar-count">${item.count}</span>
    </div>`).join('');
}

/** Call after inserting chart HTML so the bars animate in. */
export function animateBars(root = document) {
  requestAnimationFrame(() => {
    root.querySelectorAll('.bar-fill').forEach((bar) => {
      bar.style.width = `${bar.dataset.width}%`;
    });
  });
}
