import { select } from 'd3-selection';
import { zoom, zoomIdentity } from 'd3-zoom';
import 'd3-transition';
import { byCode } from './countries.js';

const width = 1070;
const height = 535;
const svgNamespace = 'http://www.w3.org/2000/svg';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const landPalettes = {
  na: ['#f2d78e', '#f8e1a2', '#efd093', '#f6e6b1', '#ebc77b'],
  sa: ['#efaf91', '#f7c8a5', '#eba98f', '#f1bb93', '#f6cab2'],
  eu: ['#d1bdea', '#dfcef0', '#cab7dc', '#ddd5f0', '#c4b3e1'],
  af: ['#edbc7d', '#f6d6a1', '#f3ca89', '#e8b580', '#f7dfa9'],
  as: ['#efbdc0', '#f1a9b1', '#f6cbd0', '#e6a3ae', '#f3c2b1'],
  oc: ['#b9d9ba', '#cbe6c2', '#a7d0bc', '#d8e8be', '#add6ad'],
};

function countryColor(code) {
  const country = byCode.get(code);
  if (!country) return null;
  const palette = landPalettes[country.region];
  const index = (code.charCodeAt(0) * 17 + code.charCodeAt(1) * 13) % palette.length;
  return palette[index];
}
const make = (name, attributes = {}) => {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
};

export function createAtlas(svg, elements, data, { onSelect } = {}) {
  const scenery = make('g');
  const land = make('g');
  const tiny = make('g');
  const labels = make('g', { class: 'map-labels' });
  const marks = make('g', { class: 'map-marks' });
  const grid = make('path', { class: 'graticule', d: data.grid });
  const oceans = make('g', { class: 'ocean-labels' });
  const shapes = new Map();
  const additional = [];
  for (const [name, [x, y]] of data.oceans) {
    const text = make('text', { x, y });
    text.textContent = name;
    oceans.append(text);
  }
  scenery.append(grid, land, oceans, tiny);
  const patterns = make('defs');
  const missedPattern = make('pattern', { id: 'missed-hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse' });
  missedPattern.append(
    make('rect', { width: 6, height: 6, class: 'missed-hatch-base' }),
    make('path', { d: 'M-1,1 L1,-1 M0,6 L6,0 M5,7 L7,5', class: 'missed-hatch-line' }),
  );
  patterns.append(missedPattern);
  svg.append(scenery, marks, labels, patterns);

  const landFragment = document.createDocumentFragment();
  for (const shape of data.shapes) {
    const { code, d, point, area, antarctica, supplemental } = shape;
    const node = make('path', { d, class: 'land' + (code ? ' playable' : '') + (antarctica ? ' antarctica' : '') });
    const color = countryColor(code ?? supplemental);
    if (color) node.style.setProperty('--land-color', color);
    landFragment.append(node);
    if (supplemental) additional.push({ node, code: supplemental });
    if (!code) continue;
    const pins = area < 16 ? make('circle', { cx: point[0], cy: point[1], r: 1.5, class: 'tiny-country playable' }) : null;
    if (pins) {
      pins.style.setProperty('--land-color', color);
      tiny.append(pins);
    }
    shapes.set(code, { ...shape, node, pins });
  }
  land.append(landFragment);
  let transform = zoomIdentity;
  let found = new Set();
  let partial = new Set();
  let target = null;
  let quiz = 'countries';
  let review = false;
  let selected = null;
  let recent = null;
  let frame = 0;
  let region = 'world';
  let pulseTimeout = 0;

  const surface = select(svg);
  const behavior = zoom()
    .extent([[0, 0], [width, height]])
    .translateExtent([[-95, -80], [width + 95, height + 75]])
    .scaleExtent([1, 16])
    .duration(reducedMotion.matches ? 0 : 280)
    .on('start', event => {
      if (event.sourceEvent) {
        region = 'world';
        elements.region.value = region;
      }
      svg.classList.add('is-moving');
    })
    .on('zoom', event => {
      transform = event.transform;
      scenery.setAttribute('transform', transform);
      missedPattern.setAttribute('patternTransform', `scale(${1 / transform.k})`);
      svg.classList.toggle('zoomed', transform.k > 2.2);
      queueLabels();
    })
    .on('end', () => {
      svg.classList.remove('is-moving');
      elements.in.disabled = transform.k >= 15.999;
      elements.out.disabled = transform.k <= 1.001;
    });

  surface.call(behavior);
  behavior.filter(event => {
    if (event.type === 'wheel') return document.activeElement === svg || transform.k > 1.001 || event.ctrlKey;
    return !event.ctrlKey && !event.button;
  });
  svg.addEventListener('pointerdown', () => svg.focus({ preventScroll: true }));

  function move(target) {
    surface.interrupt();
    if (reducedMotion.matches) surface.call(behavior.transform, target);
    else surface.transition().duration(430).call(behavior.transform, target);
  }

  function step(multiplier) {
    surface.interrupt();
    const target = reducedMotion.matches ? surface : surface.transition().duration(260);
    target.call(behavior.scaleBy, multiplier);
  }

  function fit(bounds, maximum = 14) {
    const [[x1, y1], [x2, y2]] = bounds;
    const k = Math.max(1, Math.min(maximum, (width - 150) / Math.max(1, x2 - x1), (height - 128) / Math.max(1, y2 - y1)));
    move(zoomIdentity.translate(width / 2, height / 2).scale(k).translate(-(x1 + x2) / 2, -(y1 + y2) / 2));
  }

  function reset() {
    elements.region.value = region = 'world';
    selected = null;
    move(zoomIdentity);
    queueLabels();
  }

  function chooseRegion(id) {
    if (!data.extents[id]) return reset();
    selected = null;
    elements.region.value = region = id;
    fit(data.extents[id]);
  }

  function focusCountry(code) {
    const shape = shapes.get(code);
    if (!shape) return;
    selected = code;
    elements.region.value = region = 'world';
    const [x, y] = shape.point;
    const [[left, top], [right, bottom]] = shape.bounds;
    const pad = Math.max(right - left, bottom - top) * 0.12;
    fit([[Math.min(x - 6, left - pad), Math.min(y - 6, top - pad)], [Math.max(x + 6, right + pad), Math.max(y + 6, bottom + pad)]]);
    queueLabels();
  }

  elements.in.addEventListener('click', () => step(1.55));
  elements.out.addEventListener('click', () => step(1 / 1.55));
  elements.reset.addEventListener('click', reset);
  elements.region.addEventListener('change', event => chooseRegion(event.target.value));

  svg.addEventListener('keydown', event => {
    const directions = { ArrowUp: [0, 52], ArrowDown: [0, -52], ArrowLeft: [52, 0], ArrowRight: [-52, 0] };
    const shift = directions[event.key];
    if (shift) {
      event.preventDefault();
      surface.call(behavior.translateBy, shift[0] / transform.k, shift[1] / transform.k);
    } else if (['+', '=', '-', '0'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '0') reset();
      else step(event.key === '-' ? 1 / 1.55 : 1.55);
    }
  });

  for (const [code, shape] of shapes) {
    for (const node of [shape.node, shape.pins].filter(Boolean)) {
      node.addEventListener('click', () => {
        if (onSelect?.(code) === false) return;
        focusCountry(code);
      });
    }
  }

  function update(nextFound, isReview, last = null, options = {}) {
    found = nextFound;
    partial = options.partial ?? new Set();
    target = options.target ?? null;
    quiz = options.quiz ?? 'countries';
    review = isReview;
    recent = last;
    if (!last) window.clearTimeout(pulseTimeout);
    for (const [code, shape] of shapes) {
      const isFound = found.has(code);
      const isPartial = !isFound && partial.has(code);
      const isTarget = !review && code === target;
      const isMissed = review && !isFound && !isPartial;
      const isPartialMissed = review && isPartial;
      for (const node of [shape.node, shape.pins].filter(Boolean)) {
        node.classList.toggle('found', isFound);
        node.classList.toggle('partial', isPartial && !review);
        node.classList.toggle('target', isTarget);
        node.classList.toggle('missed', isMissed);
        node.classList.toggle('partial-missed', isPartialMissed);
        node.classList.remove('latest');
      }
    }
    for (const { node, code } of additional) {
      const isFound = found.has(code);
      const isPartial = !isFound && partial.has(code);
      const isTarget = !review && code === target;
      node.classList.toggle('found', isFound);
      node.classList.toggle('partial', isPartial && !review);
      node.classList.toggle('target', isTarget);
      node.classList.toggle('missed', review && !isFound && !isPartial);
      node.classList.toggle('partial-missed', review && isPartial);
    }
    if (last && shapes.has(last) && !reducedMotion.matches) {
      window.clearTimeout(pulseTimeout);
      const shape = shapes.get(last);
      shape.node.classList.add('latest');
      shape.pins?.classList.add('latest');
      pulseTimeout = window.setTimeout(() => {
        recent = null;
        shape.node.classList.remove('latest');
        shape.pins?.classList.remove('latest');
        queueLabels();
      }, 1450);
    }
    queueLabels();
  }

  function queueLabels() {
    if (!frame) frame = requestAnimationFrame(drawLabels);
  }

  function labelLines(code, priority) {
    const entry = byCode.get(code);
    if (!entry) return [];
    const showCapital = (quiz === 'capitals' || quiz === 'both') && (found.has(code) || review);
    if (showCapital && priority) {
      return quiz === 'capitals' ? [entry.capitalLabel, entry.label] : [entry.label, entry.capitalLabel];
    }
    if (quiz === 'capitals') {
      return entry.capital.length > 17 ? splitLabel(entry.capital) : [entry.capital];
    }
    return entry.label.length > 17 ? splitLabel(entry.label) : [entry.label];
  }

  function drawLabels() {
    frame = 0;
    const compact = svg.clientWidth < 570;
    const scale = Math.max(1, 900 / Math.max(1, svg.clientWidth));
    const fontSize = Math.min(23, 12 * scale);
    const labelHeight = fontSize + 6 * scale;
    const occupied = [];
    const content = document.createDocumentFragment();
    const markers = document.createDocumentFragment();
    const canLabelSelected = selected && (found.has(selected) || partial.has(selected) || review);
    const discovered = [...new Set([...found, ...partial])].sort((a, b) => shapes.get(b).area - shapes.get(a).area);
    const allowed = [...new Set([
      ...(!review && target ? [target] : []),
      ...(canLabelSelected ? [selected] : []),
      ...(recent ? [recent] : []),
      ...discovered,
    ])];

    for (const code of allowed) {
      if (occupied.length >= (compact ? 16 : 47)) break;
      const shape = shapes.get(code);
      if (!shape) continue;
      const [x, y] = transform.apply(shape.point);
      const isTarget = !review && code === target;
      const priority = isTarget || code === recent || code === selected;
      if (x < 10 || x > width - 10 || y < 26 || y > height - 27) continue;
      if (!priority && shape.area * transform.k ** 2 < (compact ? 120 : 50)) continue;

      const lines = labelLines(code, priority);
      if (!lines.length) continue;
      const labelWidth = Math.max(...lines.map(line => line.length)) * fontSize * 0.58 + 12 * scale;
      const boxHeight = labelHeight * lines.length;
      const positions = [[0, -13 * scale - boxHeight / 2], [0, 11 * scale + boxHeight / 2], [9 * scale + labelWidth / 2, 0], [-9 * scale - labelWidth / 2, 0]];
      const spot = positions.map(([dx, dy]) => ({
        x: x + dx - labelWidth / 2, y: y + dy - boxHeight / 2, w: labelWidth, h: boxHeight,
      })).find(box => box.x >= 5 && box.x + box.w <= width - 5 && box.y >= 23 &&
        box.y + box.h <= height - 20 && !occupied.some(other =>
          box.x < other.x + other.w && box.x + box.w > other.x && box.y < other.y + other.h && box.y + box.h > other.y));
      if (!spot) continue;
      occupied.push(spot);

      if (priority) {
        markers.append(make('circle', { cx: x, cy: y, r: 4.2 * scale, class: isTarget ? 'location-dot target-dot' : 'location-dot' }));
        if (code === recent || isTarget) markers.append(make('circle', { cx: x, cy: y, r: 9 * scale, class: isTarget ? 'location-ring target-ring' : 'location-ring' }));
      }
      const text = make('text', {
        x: spot.x + spot.w / 2,
        'font-size': fontSize,
        class: priority ? 'priority' : '',
      });
      if (priority) {
        content.append(make('rect', { x: spot.x, y: spot.y, width: spot.w, height: spot.h, rx: 4 * scale, class: isTarget ? 'label-plate target-plate' : 'label-plate' }));
      }
      lines.forEach((line, index) => {
        const part = make('tspan', { x: spot.x + spot.w / 2, y: spot.y + labelHeight * (index + 0.74), class: index === 1 ? 'label-sub' : '' });
        part.textContent = line;
        text.append(part);
      });
      content.append(text);
    }
    labels.replaceChildren(content);
    marks.replaceChildren(markers);
  }

  new ResizeObserver(queueLabels).observe(svg);
  return { update, focusCountry, chooseRegion, reset };
}

function splitLabel(name) {
  const words = name.split(' ');
  if (words.length < 2) return [name];
  const halfway = name.length / 2;
  let best = 1;
  for (let i = 2; i < words.length; i++) {
    if (Math.abs(words.slice(0, i).join(' ').length - halfway) < Math.abs(words.slice(0, best).join(' ').length - halfway)) best = i;
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}
