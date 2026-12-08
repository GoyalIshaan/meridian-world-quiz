export const regions = [
  { id: 'na', name: 'North America', short: 'N. America', codes: 'AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US' },
  { id: 'sa', name: 'South America', short: 'S. America', codes: 'AR BO BR CL CO EC GY PY PE SR UY VE' },
  { id: 'eu', name: 'Europe', short: 'Europe', codes: 'AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA' },
  { id: 'af', name: 'Africa', short: 'Africa', codes: 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD DJ EG GQ ER SZ ET GA GM GH GN GW CI KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW' },
  { id: 'as', name: 'Asia', short: 'Asia', codes: 'AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE' },
  { id: 'oc', name: 'Oceania', short: 'Oceania', codes: 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU' },
].map(region => ({ ...region, codes: region.codes.split(' ') }));

const names = new Intl.DisplayNames(['en'], { type: 'region' });
const aliases = {
  AE: ['United Arab Emirates', 'UAE', 'Emirates'],
  AG: ['Antigua and Barbuda', 'Antigua'],
  BA: ['Bosnia and Herzegovina', 'Bosnia', 'Bosnia Herzegovina'],
  BS: ['Bahamas', 'The Bahamas'],
  CD: ['DR Congo', 'Democratic Republic of the Congo', 'DRC', 'Congo Kinshasa', 'DR of Congo', 'Democratic Republic of Congo'],
  CF: ['Central African Republic', 'CAR'],
  CG: ['Republic of the Congo', 'Republic of Congo', 'Congo Brazzaville'],
  CI: ['Côte d’Ivoire', 'Ivory Coast', 'Cote D Ivoire'],
  CV: ['Cabo Verde', 'Cape Verde'],
  CZ: ['Czechia', 'Czech Republic'],
  DM: ['Dominica', 'Commonwealth of Dominica'],
  DO: ['Dominican Republic', 'DR'],
  FM: ['Micronesia', 'Federated States of Micronesia', 'FSM'],
  GB: ['United Kingdom', 'UK', 'Great Britain', 'Britain', 'United Kingdom of Great Britain and Northern Ireland'],
  GM: ['The Gambia', 'Gambia'],
  GW: ['Guinea-Bissau', 'Guinea Bissau'],
  IR: ['Iran', 'Islamic Republic of Iran'],
  KN: ['Saint Kitts and Nevis', 'St Kitts and Nevis', 'St Kitts Nevis', 'Saint Christopher and Nevis'],
  KP: ['North Korea', 'DPRK', 'Democratic People’s Republic of Korea'],
  KR: ['South Korea', 'Republic of Korea', 'ROK'],
  LA: ['Laos', 'Lao PDR', 'Lao People’s Democratic Republic'],
  LC: ['Saint Lucia', 'St Lucia'],
  MK: ['North Macedonia', 'Macedonia', 'FYROM'],
  MM: ['Myanmar', 'Burma'],
  NZ: ['New Zealand', 'Aotearoa', 'Aotearoa New Zealand'],
  PG: ['Papua New Guinea', 'PNG'],
  PS: ['Palestine', 'State of Palestine', 'Palestinian Territories'],
  RU: ['Russia', 'Russian Federation'],
  ST: ['São Tomé and Príncipe', 'Sao Tome Principe', 'Sao Tome'],
  SZ: ['Eswatini', 'Swaziland'],
  TL: ['Timor-Leste', 'East Timor', 'Timor Leste'],
  TR: ['Türkiye', 'Turkey', 'Republic of Türkiye'],
  TT: ['Trinidad and Tobago', 'Trinidad Tobago', 'Trinidad'],
  TW: ['Taiwan', 'Republic of China'],
  TZ: ['Tanzania', 'United Republic of Tanzania'],
  US: ['United States', 'United States of America', 'USA', 'U.S.', 'America'],
  VA: ['Vatican City', 'Vatican', 'Holy See', 'The Vatican'],
  VC: ['Saint Vincent and the Grenadines', 'St Vincent and the Grenadines', 'St Vincent', 'Saint Vincent'],
  VN: ['Vietnam', 'Viet Nam'],
};

const shortLabels = {
  AG: 'Antigua & Barbuda', BA: 'Bosnia & Herzegovina', CF: 'Central African Rep.', DO: 'Dominican Rep.',
  KN: 'St. Kitts & Nevis', LC: 'St. Lucia', ST: 'São Tomé & Príncipe', TT: 'Trinidad & Tobago', VC: 'St. Vincent & the Grenadines',
};

const capitals = {
  // North America
  AG: ['St. John’s', 'Saint John’s', 'St Johns', 'Saint Johns'],
  BS: ['Nassau'],
  BB: ['Bridgetown'],
  BZ: ['Belmopan'],
  CA: ['Ottawa'],
  CR: ['San José', 'San Jose'],
  CU: ['Havana', 'La Habana'],
  DM: ['Roseau'],
  DO: ['Santo Domingo'],
  SV: ['San Salvador'],
  GD: ['St. George’s', 'Saint George’s', 'St Georges', 'Saint Georges'],
  GT: ['Guatemala City', 'Guatemala'],
  HT: ['Port-au-Prince', 'Port au Prince'],
  HN: ['Tegucigalpa'],
  JM: ['Kingston'],
  MX: ['Mexico City', 'Ciudad de México', 'CDMX'],
  NI: ['Managua'],
  PA: ['Panama City', 'Panama'],
  KN: ['Basseterre'],
  LC: ['Castries'],
  VC: ['Kingstown'],
  TT: ['Port of Spain', 'Port-of-Spain'],
  US: ['Washington, D.C.', 'Washington DC', 'Washington'],
  // South America
  AR: ['Buenos Aires'],
  BO: ['Sucre', 'La Paz'],
  BR: ['Brasília', 'Brasilia'],
  CL: ['Santiago', 'Santiago de Chile'],
  CO: ['Bogotá', 'Bogota'],
  EC: ['Quito'],
  GY: ['Georgetown'],
  PY: ['Asunción', 'Asuncion'],
  PE: ['Lima'],
  SR: ['Paramaribo'],
  UY: ['Montevideo'],
  VE: ['Caracas'],
  // Europe
  AL: ['Tirana', 'Tirane'],
  AD: ['Andorra la Vella'],
  AT: ['Vienna', 'Wien'],
  BY: ['Minsk'],
  BE: ['Brussels', 'Bruxelles'],
  BA: ['Sarajevo'],
  BG: ['Sofia'],
  HR: ['Zagreb'],
  CZ: ['Prague', 'Praha'],
  DK: ['Copenhagen', 'København', 'Kobenhavn'],
  EE: ['Tallinn'],
  FI: ['Helsinki'],
  FR: ['Paris'],
  DE: ['Berlin'],
  GR: ['Athens', 'Athina'],
  HU: ['Budapest'],
  IS: ['Reykjavík', 'Reykjavik'],
  IE: ['Dublin'],
  IT: ['Rome', 'Roma'],
  XK: ['Pristina', 'Prishtina'],
  LV: ['Riga'],
  LI: ['Vaduz'],
  LT: ['Vilnius'],
  LU: ['Luxembourg', 'Luxembourg City'],
  MT: ['Valletta', 'Valetta'],
  MD: ['Chișinău', 'Chisinau', 'Kishinev'],
  MC: ['Monaco', 'Monaco-Ville'],
  ME: ['Podgorica'],
  NL: ['Amsterdam'],
  MK: ['Skopje'],
  NO: ['Oslo'],
  PL: ['Warsaw', 'Warszawa'],
  PT: ['Lisbon', 'Lisboa'],
  RO: ['Bucharest', 'București'],
  RU: ['Moscow', 'Moskva'],
  SM: ['San Marino', 'City of San Marino'],
  RS: ['Belgrade', 'Beograd'],
  SK: ['Bratislava'],
  SI: ['Ljubljana'],
  ES: ['Madrid'],
  SE: ['Stockholm'],
  CH: ['Bern', 'Berne'],
  UA: ['Kyiv', 'Kiev'],
  GB: ['London'],
  VA: ['Vatican City', 'Vatican'],
  // Africa
  DZ: ['Algiers'],
  AO: ['Luanda'],
  BJ: ['Porto-Novo', 'Porto Novo'],
  BW: ['Gaborone'],
  BF: ['Ouagadougou'],
  BI: ['Gitega'],
  CV: ['Praia'],
  CM: ['Yaoundé', 'Yaounde'],
  CF: ['Bangui'],
  TD: ['N’Djamena', 'Ndjamena', 'N Djamena'],
  KM: ['Moroni'],
  CG: ['Brazzaville'],
  CD: ['Kinshasa'],
  DJ: ['Djibouti', 'Djibouti City'],
  EG: ['Cairo'],
  GQ: ['Ciudad de la Paz', 'Malabo', 'Oyala'],
  ER: ['Asmara'],
  SZ: ['Mbabane', 'Lobamba'],
  ET: ['Addis Ababa'],
  GA: ['Libreville'],
  GM: ['Banjul'],
  GH: ['Accra'],
  GN: ['Conakry'],
  GW: ['Bissau'],
  CI: ['Yamoussoukro'],
  KE: ['Nairobi'],
  LS: ['Maseru'],
  LR: ['Monrovia'],
  LY: ['Tripoli'],
  MG: ['Antananarivo'],
  MW: ['Lilongwe'],
  ML: ['Bamako'],
  MR: ['Nouakchott'],
  MU: ['Port Louis'],
  MA: ['Rabat'],
  MZ: ['Maputo'],
  NA: ['Windhoek'],
  NE: ['Niamey'],
  NG: ['Abuja'],
  RW: ['Kigali'],
  ST: ['São Tomé', 'Sao Tome'],
  SN: ['Dakar'],
  SC: ['Victoria'],
  SL: ['Freetown'],
  SO: ['Mogadishu'],
  ZA: ['Pretoria', 'Cape Town', 'Bloemfontein'],
  SS: ['Juba'],
  SD: ['Khartoum'],
  TZ: ['Dodoma'],
  TG: ['Lomé', 'Lome'],
  TN: ['Tunis'],
  UG: ['Kampala'],
  ZM: ['Lusaka'],
  ZW: ['Harare'],
  // Asia
  AF: ['Kabul'],
  AM: ['Yerevan'],
  AZ: ['Baku'],
  BH: ['Manama'],
  BD: ['Dhaka', 'Dacca'],
  BT: ['Thimphu', 'Thimbu'],
  BN: ['Bandar Seri Begawan', 'BSB'],
  KH: ['Phnom Penh'],
  CN: ['Beijing', 'Peking'],
  CY: ['Nicosia', 'Lefkosia'],
  GE: ['Tbilisi'],
  IN: ['New Delhi', 'Delhi'],
  ID: ['Jakarta', 'Nusantara'],
  IR: ['Tehran', 'Teheran'],
  IQ: ['Baghdad'],
  IL: ['Jerusalem'],
  JP: ['Tokyo'],
  JO: ['Amman'],
  KZ: ['Astana', 'Nur-Sultan', 'Nursultan'],
  KW: ['Kuwait City', 'Kuwait'],
  KG: ['Bishkek'],
  LA: ['Vientiane'],
  LB: ['Beirut'],
  MY: ['Kuala Lumpur', 'Putrajaya', 'KL'],
  MV: ['Malé', 'Male'],
  MN: ['Ulaanbaatar', 'Ulan Bator'],
  MM: ['Naypyidaw', 'Nay Pyi Taw', 'Naypyitaw'],
  NP: ['Kathmandu'],
  KP: ['Pyongyang'],
  OM: ['Muscat'],
  PK: ['Islamabad'],
  PS: ['Ramallah', 'East Jerusalem', 'Jerusalem'],
  PH: ['Manila'],
  QA: ['Doha'],
  SA: ['Riyadh'],
  SG: ['Singapore', 'Singapore City'],
  KR: ['Seoul'],
  LK: ['Sri Jayawardenepura Kotte', 'Kotte', 'Jayawardenepura Kotte', 'Sri Jayawardenapura Kotte', 'Colombo'],
  SY: ['Damascus'],
  TW: ['Taipei'],
  TJ: ['Dushanbe'],
  TH: ['Bangkok', 'Krung Thep'],
  TL: ['Dili'],
  TR: ['Ankara'],
  TM: ['Ashgabat', 'Ashkhabad'],
  AE: ['Abu Dhabi'],
  UZ: ['Tashkent'],
  VN: ['Hanoi', 'Ha Noi'],
  YE: ['Sana’a', 'Sanaa', 'Sana', 'Aden'],
  // Oceania
  AU: ['Canberra'],
  FJ: ['Suva'],
  KI: ['South Tarawa', 'Tarawa'],
  MH: ['Majuro'],
  FM: ['Palikir'],
  NR: ['Yaren', 'Yaren District'],
  NZ: ['Wellington'],
  PW: ['Ngerulmud'],
  PG: ['Port Moresby'],
  WS: ['Apia'],
  SB: ['Honiara'],
  TO: ['Nukuʻalofa', 'Nukualofa', 'Nuku alofa'],
  TV: ['Funafuti'],
  VU: ['Port Vila', 'Vila'],
};

const capitalDisplay = {
  BO: 'Sucre / La Paz',
  GQ: 'Ciudad de la Paz / Malabo',
  PS: 'Ramallah / East Jerusalem',
  SZ: 'Mbabane / Lobamba',
  ZA: 'Pretoria / Cape Town',
};

export const countries = regions.flatMap(region => region.codes.map(code => ({
  code,
  region: region.id,
  name: aliases[code]?.[0] ?? names.of(code),
  label: shortLabels[code] ?? aliases[code]?.[0] ?? names.of(code),
  aliases: aliases[code] ?? [names.of(code)],
  capital: capitals[code][0],
  capitalLabel: capitalDisplay[code] ?? capitals[code][0],
  capitalAliases: capitals[code],
}))).sort((a, b) => a.name.localeCompare(b.name, 'en'));

export const byCode = new Map(countries.map(country => [country.code, country]));
export const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '');

const answers = new Map(countries.flatMap(country => country.aliases.map(alias => [normalize(alias), country])));
const entries = [...answers];

const capitalByKey = new Map();
const capitalEntries = [];
for (const country of countries) {
  for (const alias of country.capitalAliases) {
    const key = normalize(alias);
    if (!capitalByKey.has(key)) capitalByKey.set(key, []);
    capitalByKey.get(key).push(country);
    capitalEntries.push([key, country]);
  }
}

const normalizedCapitals = new Map(countries.map(country => [
  country.code,
  [...new Set(country.capitalAliases.map(normalize))],
]));

function distance(a, b) {
  const cost = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  cost[0] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      let next = Math.min(cost[i - 1][j] + 1, cost[i][j - 1] + 1, cost[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next = Math.min(next, cost[i - 2][j - 2] + 1);
      cost[i][j] = next;
    }
  }
  return cost[a.length][b.length];
}

function matchFromIndex(value, submitted, found, lookupExact, indexEntries) {
  const key = normalize(value);
  if (!key) return {};
  const exact = lookupExact(key);
  const isPrefix = indexEntries.some(([alias, country]) =>
    alias !== key && alias.startsWith(key) && country !== exact && !found.has(country.code));
  if (exact) return !submitted && isPrefix ? { pending: exact } : { country: exact };
  if (!submitted || isPrefix || key.length < 5 || key.length > 60) return {};

  const tolerance = key.length >= 11 ? 2 : 1;
  const candidates = new Map();
  for (const [alias, country] of indexEntries) {
    if (alias.length < 5 || Math.abs(alias.length - key.length) > tolerance) continue;
    const edits = distance(key, alias);
    if (edits <= tolerance) candidates.set(country, Math.min(edits, candidates.get(country) ?? Infinity));
  }
  const ranked = [...candidates].sort((a, b) => a[1] - b[1]);
  if (ranked.length && ranked[0][1] < (ranked[1]?.[1] ?? Infinity)) return { country: ranked[0][0], corrected: true };
  return {};
}

export function matchAnswer(value, submitted, found) {
  return matchFromIndex(value, submitted, found, key => answers.get(key), entries);
}

export function matchAnyCapital(value, submitted, found) {
  return matchFromIndex(value, submitted, found, key => {
    const matches = capitalByKey.get(key);
    return matches?.find(country => !found.has(country.code)) ?? matches?.[0];
  }, capitalEntries);
}

export function matchCapital(value, submitted, targetCode) {
  const country = byCode.get(targetCode);
  if (!country) return {};
  const key = normalize(value);
  if (!key) return {};
  const targetKeys = normalizedCapitals.get(targetCode);
  const isExact = targetKeys.includes(key);
  const isPrefixOfLonger = targetKeys.some(alias => alias !== key && alias.startsWith(key));
  if (isExact) {
    return !submitted && isPrefixOfLonger ? { pending: country } : { country };
  }
  if (!submitted) return {};

  const otherMatches = (capitalByKey.get(key) ?? []).filter(other => other.code !== targetCode);
  if (otherMatches.length) {
    return { wrongCountry: otherMatches[0] };
  }
  if (key.length < 5 || key.length > 60) return {};

  const tolerance = key.length >= 15 ? 3 : key.length >= 9 ? 2 : 1;
  for (const alias of targetKeys) {
    if (alias.length < 5 || Math.abs(alias.length - key.length) > tolerance) continue;
    if (distance(key, alias) <= tolerance) return { country, corrected: true };
  }
  return {};
}
