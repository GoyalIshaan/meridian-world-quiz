import { readFile, writeFile } from 'node:fs/promises';
import { geoGraticule, geoNaturalEarth1, geoPath } from 'd3-geo';
import { byCode, regions } from '../src/countries.js';

const source = JSON.parse(await readFile(process.argv[2], 'utf8'));
const projection = geoNaturalEarth1().scale(188).translate([535, 296]).precision(0.35);
const path = geoPath(projection).digits(2);
const round = numbers => numbers.map(value => Number(value.toFixed(2)));
const regionPoints = new Map(regions.map(region => [region.id, []]));
const mapped = new Set();
const shapes = source.features.map(({ properties, geometry }) => {
  const { ADM0_A3: id, ISO_A2_EH: iso, LABEL_X: x, LABEL_Y: y } = properties;
  const code = id === 'SOL' ? 'SO' : id === 'CYN' ? 'CY' : iso;
  const country = byCode.get(code);
  // Mapshaper writes GeoJSON with counterclockwise exteriors. D3 uses clockwise spherical rings.
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const polygon of polygons) for (const ring of polygon) ring.reverse();
  const d = path(geometry);
  if (!country || !['SOL', 'CYN'].includes(id) && mapped.has(code)) return { d, antarctica: id === 'ATA' };
  if (['SOL', 'CYN'].includes(id)) return { d, supplemental: code };
  mapped.add(code);
  const point = round(projection([x, y]));
  const group = regionPoints.get(country.region);
  group.push(point);
  const pieces = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const largest = pieces.map(coordinates => ({ type: 'Polygon', coordinates }))
    .sort((a, b) => path.area(b) - path.area(a))[0];
  const bounds = path.bounds(largest).map(round);
  const area = Math.round(path.area(largest) * 100) / 100;
  return { code, d, point, bounds, area };
}).filter(shape => shape.d);
const missing = [...byCode.keys()].filter(code => !mapped.has(code));
if (missing.length) throw new Error('Missing map features: ' + missing.join(', '));

const oceans = [
  ['NORTH PACIFIC', -142, 22], ['NORTH ATLANTIC', -38, 32], ['INDIAN OCEAN', 78, -27],
  ['SOUTH PACIFIC', -116, -30], ['SOUTH ATLANTIC', -14, -28],
].map(([name, x, y]) => [name, round(projection([x, y]))]);
const grid = path(geoGraticule().step([20, 20]).extent([[-180, -80], [180, 80]])());
const extents = Object.fromEntries([...regionPoints].map(([id, points]) => [id, [
  [Math.min(...points.map(p => p[0])) - 36, Math.min(...points.map(p => p[1])) - 23],
  [Math.max(...points.map(p => p[0])) + 36, Math.max(...points.map(p => p[1])) + 23],
]]));
extents.na = [[65, 45], [385, 280]];
extents.eu = [[425, 47], [697, 225]];
extents.as = [[570, 44], [1005, 325]];
extents.oc = [[793, 275], [1060, 485]];
await writeFile('public/data/atlas.json', JSON.stringify({ shapes, oceans, grid, extents }) + '\n');
