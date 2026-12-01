// Two small chart functions, made by hand with SVG and HTML
// so the site does not need a chart library.

const BAR_COLOR = '#2f6f9a';
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

// The top of the axis: 4 steps of a round size (1, 2, 5, 10, 20, 50 ...)
// so the numbers next to the grid lines are whole numbers.
function niceMax(value) {
  let step = 1;
  while (step * 4 < value) {
    const first = String(step)[0];
    step = first === '1' ? step * 2 : first === '2' ? step * 2.5 : step * 2;
  }
  return step * 4;
}

// Vertical bars. data = [{ label, value, tip }]
function barChart(container, data) {
  container.innerHTML = '';
  const width = 900, height = 260;
  const left = 36, bottom = 28, top = 10;
  const plotH = height - bottom - top;
  const max = niceMax(Math.max(...data.map(d => d.value)));
  const slot = (width - left) / data.length;
  const barW = Math.max(slot - 4, 2);          // 4px gap between bars

  const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });

  // light grid lines with numbers
  for (let i = 0; i <= 4; i++) {
    const value = (max / 4) * i;
    const y = top + plotH - (value / max) * plotH;
    svg.append(svgEl('line', { x1: left, x2: width, y1: y, y2: y, stroke: '#e3e7e4', 'stroke-width': 1 }));
    const label = svgEl('text', { x: left - 8, y: y + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#4b5763' });
    label.textContent = value;
    svg.append(label);
  }

  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.hidden = true;

  data.forEach((d, i) => {
    const x = left + i * slot + 2;
    const h = (d.value / max) * plotH;
    const y = top + plotH - h;

    if (h > 0) {
      // rounded top: a rounded rect, plus a square one over the bottom half
      svg.append(svgEl('rect', { x, y, width: barW, height: h, rx: 3, fill: BAR_COLOR }));
      if (h > 4) svg.append(svgEl('rect', { x, y: y + h / 2, width: barW, height: h / 2, fill: BAR_COLOR }));
    }

    // label under every 5th bar
    if (i % 5 === 0 || i === data.length - 1) {
      const text = svgEl('text', { x: x + barW / 2, y: height - 8, 'text-anchor': 'middle', 'font-size': 12, fill: '#4b5763' });
      text.textContent = d.label;
      svg.append(text);
    }

    // a big invisible area over the whole column, so hovering is easy
    const hit = svgEl('rect', { x: left + i * slot, y: top, width: slot, height: plotH, fill: 'transparent' });
    hit.addEventListener('mouseenter', () => {
      tip.textContent = d.tip;
      tip.hidden = false;
      const box = svg.getBoundingClientRect();
      tip.style.left = ((x + barW / 2) / width) * box.width + 'px';
      tip.style.top = (y / height) * box.height - 6 + 'px';
    });
    hit.addEventListener('mouseleave', () => { tip.hidden = true; });
    svg.append(hit);
  });

  // the baseline
  svg.append(svgEl('line', { x1: left, x2: width, y1: top + plotH, y2: top + plotH, stroke: '#9aa5a0', 'stroke-width': 1 }));

  container.append(svg, tip);
}

// Horizontal bars as an HTML list. rows = [{ label, value, text }]
function hbarChart(container, rows) {
  container.innerHTML = '';
  if (!rows.length) {
    container.innerHTML = '<p class="muted">No data yet.</p>';
    return;
  }
  const max = Math.max(...rows.map(r => r.value));
  const list = document.createElement('ul');
  list.className = 'hbars';

  for (const row of rows) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.className = 'hbar-label';
    label.textContent = row.label;
    label.title = row.label;

    const track = document.createElement('span');
    track.className = 'hbar-track';
    const fill = document.createElement('span');
    fill.className = 'hbar-fill';
    fill.style.display = 'block';
    fill.style.width = (row.value / max) * 100 + '%';
    track.append(fill);

    const value = document.createElement('span');
    value.className = 'hbar-value';
    value.textContent = row.text ?? row.value;

    li.append(label, track, value);
    list.append(li);
  }
  container.append(list);
}
