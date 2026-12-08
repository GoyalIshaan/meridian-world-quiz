import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import '@fontsource/ibm-plex-mono/500.css';
import './styles.css';
import { byCode, countries, matchAnswer, matchCapital, regions } from './countries.js';
import { createAtlas } from './map.js';
import { icon } from './icons.js';
import { roundElapsed, roundMaxScore, roundQuiz, roundScore, summarize } from './stats.js';
import { createCompetition } from './competition.js';

const countryCount = countries.length;
const defaultDurationSec = 15 * 60;
const minDurationSec = 10;
const maxDurationSec = 180 * 60;
const presetSeconds = new Set([300, 600, 900, 1200, 1800]);
const storageKey = 'meridian.rounds.v1';

const quizMeta = {
  countries: {
    name: 'Countries',
    heading: 'Countries of the World',
    subtitle: 'Name as many countries as you can and watch the map fill in.',
    scoreLabel: 'Countries found',
    scoreIcon: 'flag',
    trackerHeading: 'Country checklist',
    placeholder: 'Type a country name…',
  },
  capitals: {
    name: 'Capitals',
    heading: 'Capitals of the World',
    subtitle: 'You know the country — name its capital city to claim it on the map.',
    scoreLabel: 'Capitals found',
    scoreIcon: 'landmark',
    trackerHeading: 'Capital checklist',
    placeholder: 'Type the capital city…',
  },
  both: {
    name: 'Countries & Capitals',
    heading: 'Countries & Capitals',
    subtitle: 'Name each country from memory, then type its capital city.',
    scoreLabel: 'Total found',
    scoreIcon: 'layers',
    trackerHeading: 'Countries & Capitals',
    placeholder: 'Type a country name…',
  },
};

const regionById = new Map(regions.map(region => [region.id, region]));
const app = document.querySelector('#app');
app.innerHTML = `
  <header class="site-header">
    <div class="shell masthead">
      <a class="brand" href="#quiz" aria-label="Meridian quiz"><img src="/meridian.svg" width="34" height="34" alt="">Meridian<span>.</span></a>
      <nav class="site-nav" aria-label="Main navigation">
        <a class="nav-link" id="nav-quiz" href="#quiz">${icon('globe')}<span>World Quiz</span></a>
        <a class="nav-link" id="nav-competitive" href="#competitive">${icon('users')}<span>Competitive</span></a>
        <a class="nav-link" id="nav-history" href="#history">${icon('history')}<span>History</span></a>
      </nav>
      <button class="help-button" id="help-button" type="button" aria-label="How to play">${icon('circle-help')}<span>How to play</span></button>
    </div>
  </header>

  <main class="shell">
    <section id="quiz-view">
      <div class="intro">
        <div>
          <h1 id="quiz-title">Countries of the World<span>.</span></h1>
          <p id="quiz-subtitle">Name as many countries as you can and watch the map fill in.</p>
        </div>
        <div class="scoreboard" aria-label="Round statistics">
          <div class="scoreboard-item">
            <div class="score-label" id="score-label">${icon('flag')}Countries found</div>
            <div class="score-value"><strong id="score">0</strong><span id="score-total"> / ${countryCount}</span></div>
          </div>
          <div class="scoreboard-item">
            <div class="score-label">${icon('clock-3')}<span id="clock-label">Time limit</span></div>
            <div class="score-value time-value"><strong id="clock" role="timer">15:00</strong><span id="clock-unit">min</span></div>
          </div>
        </div>
      </div>

      <section id="setup-bar" class="setup-bar" aria-label="Round settings">
        <div class="mode-switch" role="group" aria-label="Quiz mode">
          <button type="button" class="mode-pill" data-quiz="countries" aria-pressed="true">${icon('flag')}<span>Countries</span></button>
          <button type="button" class="mode-pill" data-quiz="capitals" aria-pressed="false">${icon('landmark')}<span>Capitals</span></button>
          <button type="button" class="mode-pill" data-quiz="both" aria-pressed="false">${icon('layers')}<span>Countries &amp; Capitals</span></button>
        </div>
        <div class="timer-setup">
          <label class="timer-label" for="timer-preset">${icon('timer')}<span>Timer</span></label>
          <select id="timer-preset" aria-label="Round timer">
            <option value="300">5 min</option>
            <option value="600">10 min</option>
            <option value="900">15 min</option>
            <option value="1200">20 min</option>
            <option value="1800">30 min</option>
            <option value="custom">Custom…</option>
            <option value="practice">Untimed</option>
          </select>
          <div id="custom-timer" class="custom-timer" hidden>
            <label class="time-input"><input id="custom-min" type="number" min="0" max="180" step="1" inputmode="numeric" aria-label="Custom timer minutes"><span>m</span></label>
            <label class="time-input"><input id="custom-sec" type="number" min="0" max="59" step="1" inputmode="numeric" aria-label="Custom timer seconds"><span>s</span></label>
          </div>
        </div>
      </section>

      <section id="competition-band" class="competition-band" aria-label="Competitive scores" hidden>
        <div class="competition-room">
          <div class="room-label">${icon('users')}<strong>Room <span id="room-code"></span></strong><span id="room-mode-badge" class="room-mode-badge"></span></div>
          <p id="room-status" role="status"></p>
          <div id="room-invite" class="room-invite" hidden>
            <input id="invite-link" type="text" readonly aria-label="Room invite link">
            <button class="secondary-button" id="copy-invite" type="button">${icon('copy')} Copy invite</button>
          </div>
        </div>
        <div class="versus" aria-label="Live score comparison">
          <div><span>You</span><strong id="your-match-score">0</strong><small id="your-match-total"> / ${countryCount}</small></div>
          <div><span>Opponent</span><strong id="opponent-match-score">—</strong><small id="opponent-match-total"> / ${countryCount}</small></div>
        </div>
        <button class="text-button leave-button" id="leave-room" type="button">Leave room</button>
      </section>
      <div id="review-banner" class="review-banner" hidden></div>
      <div id="round-regions" class="round-regions" hidden></div>
      <div class="workspace" id="workspace">
        <div class="play-area">
          <section class="atlas-card" aria-labelledby="map-heading">
            <div class="atlas-toolbar">
              <h2 id="map-heading">${icon('map')}World map</h2>
              <div class="region-picker">
                <select id="map-region" aria-label="Map region">
                  <option value="world">World view</option>
                  ${regions.map(region => `<option value="${region.id}">${region.name}</option>`).join('')}
                </select>
                ${icon('chevron-down')}
              </div>
            </div>
            <div class="map-stage">
              <svg id="atlas" tabindex="0" viewBox="0 0 1070 535" role="img" aria-label="Interactive world map. Use arrow keys to pan, plus and minus to zoom, or zero to reset."></svg>
              <div class="map-load" id="map-load" role="status">Loading the map…</div>
              <div class="pause-overlay" id="pause-overlay" hidden>
                <div class="pause-card">
                  <div class="pause-icon">${icon('pause')}</div>
                  <h3>Round paused</h3>
                  <p>Your timer is frozen. Take your time and resume whenever you’re ready.</p>
                  <div class="pause-actions">
                    <button class="primary-button" id="resume-overlay" type="button">${icon('play')}<span>Resume round</span></button>
                    <button class="secondary-button" id="end-overlay" type="button">End round</button>
                  </div>
                </div>
              </div>
              <div class="map-compass" aria-hidden="true">
                <svg viewBox="0 0 48 57" width="43" height="51" fill="none">
                  <text x="24" y="9">N</text>
                  <circle cx="24" cy="33" r="15" stroke="currentColor" stroke-width=".65"/>
                  <path d="M24 12v42M3 33h42" stroke="currentColor" stroke-width=".65"/>
                  <path d="m24 17 4 16-4 16-4-16z" stroke="currentColor" stroke-width=".85"/>
                  <path d="m24 17 4 16h-8z" fill="currentColor"/>
                </svg>
              </div>
              <div class="zoom-controls" role="group" aria-label="Map zoom">
                <button id="zoom-in" type="button" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button>
                <button id="zoom-out" type="button" aria-label="Zoom out" title="Zoom out" disabled>${icon('minus')}</button>
                <button id="map-reset" type="button" aria-label="Reset map view" title="Reset map view">${icon('crosshair')}</button>
              </div>
              <div class="map-key" aria-label="Map legend">
                <span><i class="key-unfound"></i>Unfound</span>
                <span id="target-key" hidden><i class="key-target"></i>Current</span>
                <span id="partial-key" hidden><i class="key-partial"></i>Country only</span>
                <span><i class="key-found"></i><span id="found-key-label">Found</span></span>
                <span id="missed-key" hidden><i class="key-missed"></i>Missed</span>
              </div>
            </div>
            <div class="atlas-footer"><span id="atlas-hint">Drag to pan · Click a country to zoom</span><a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth ${icon('arrow-up-right')}</a></div>
          </section>

          <section class="answer-panel" aria-label="Submit an answer">
            <div id="prompt-bar" class="prompt-bar" hidden></div>
            <form id="answer-form" autocomplete="off">
              <label class="answer-field" for="answer-input">
                ${icon('map-pin')}
                <input id="answer-input" type="text" aria-label="Answer input" placeholder="Type a country name…" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="70" enterkeyhint="go">
                <kbd title="Press Enter to submit">${icon('corner-down-left')}</kbd>
              </label>
              <button class="primary-button" id="round-action" type="button">${icon('play')}<span>Start quiz</span></button>
              <button class="secondary-button" id="pause-round" type="button" hidden>${icon('pause')}<span>Pause</span></button>
            </form>
            <div class="answer-meta">
              <span id="answer-status" role="status" aria-live="polite">Exact matches count as you type. Press Enter to check spelling.</span>
              <div class="answer-actions">
                <button class="text-button" id="reset-round" type="button">${icon('rotate-ccw')} Reset</button>
                <button class="text-button" id="end-round" type="button" hidden>End round</button>
              </div>
            </div>
          </section>
        </div>

        <aside class="tracker" aria-labelledby="tracker-heading">
          <div class="tracker-head">
            <div>
              <h2 id="tracker-heading">Country checklist</h2>
              <p id="tracker-sub" class="tracker-sub" hidden></p>
            </div>
            <span id="tracker-percent">0%</span>
            <div class="progress-track" role="progressbar" id="tracker-progress" aria-label="Round progress" aria-valuemin="0" aria-valuemax="${countryCount}" aria-valuenow="0"><span></span></div>
          </div>
          <div class="tracker-tabs" role="group" aria-label="Checklist view">
            <button id="tab-found" type="button" aria-pressed="true">Found <span id="found-tab-count">0</span></button>
            <button id="tab-all" type="button" aria-pressed="false">All countries</button>
            <button id="tab-missed" type="button" aria-pressed="false" hidden>Missed</button>
          </div>
          <div id="country-list" class="country-list" tabindex="0" role="region" aria-label="Checklist entries"></div>
        </aside>
      </div>
      <footer class="page-footer">
        <span>${icon('compass')}Meridian</span>
        <span class="footer-note">Pause any solo round without losing time · Set any custom timer above</span>
      </footer>
    </section>

    <section id="competitive-view" hidden>
      <div class="intro"><div><h1>Competitive<span>.</span></h1><p>Two separate maps. One timer. The higher score wins.</p></div></div>
      <div class="lobby">
        <section class="lobby-action">
          <h2>Host a match</h2><p>Create a room and share its invite with someone on the same Wi-Fi.</p>
          <div class="host-options">
            <label><span>Mode</span>
              <select id="host-quiz">
                <option value="countries">Countries</option>
                <option value="capitals">Capitals</option>
                <option value="both">Countries &amp; Capitals</option>
              </select>
            </label>
            <label><span>Timer</span>
              <select id="host-timer">
                <option value="300">5 min</option>
                <option value="600">10 min</option>
                <option value="900" selected>15 min</option>
                <option value="1200">20 min</option>
                <option value="1800">30 min</option>
                <option value="custom">Custom…</option>
              </select>
            </label>
            <label id="host-custom-wrap" class="host-custom" hidden><span>Minutes</span>
              <input id="host-custom-min" type="number" min="1" max="180" step="1" value="15" inputmode="numeric">
            </label>
          </div>
          <button class="primary-button" id="host-match" type="button">${icon('users')} Create room</button>
        </section>
        <section class="lobby-action">
          <h2>Join a match</h2><p>Enter the six-character code from the host.</p>
          <form id="join-match">
            <input type="text" id="join-code" aria-label="Room code" placeholder="Room code" autocapitalize="characters" spellcheck="false" maxlength="6" required>
            <button type="submit" class="secondary-button" id="join-button">Join room ${icon('arrow-right')}</button>
          </form>
        </section>
      </div>
      <p id="lobby-status" class="lobby-status" role="status"></p>
    </section>

    <section id="history-view" hidden>
      <div class="intro history-intro">
        <div><h1>Round history<span>.</span></h1><p>Review your scores and revisit countries and capitals you missed.</p></div>
        <a class="primary-button" href="#quiz">Back to quiz ${icon('arrow-right')}</a>
      </div>
      <div id="history-content"></div>
    </section>
  </main>

  <dialog id="help-dialog">
    <div class="dialog-head"><h2>How to play</h2><button class="icon-button" data-close aria-label="Close instructions">${icon('x')}</button></div>
    <ol>
      <li><strong>Countries:</strong> Type country names in any order. Exact matches fill in the map as you type; press Enter to check spelling.</li>
      <li><strong>Capitals:</strong> A country is shown and highlighted on the map — type its capital city. Use Prev/Skip or click any country on the map or checklist to jump around.</li>
      <li><strong>Countries &amp; Capitals:</strong> Name any country from memory, then type its capital (or press Esc / Skip to come back to its capital later).</li>
      <li><strong>Pause &amp; Custom Timer:</strong> Pick any preset, set a custom timer, or play untimed. Click <strong>Pause</strong> anytime during a solo round to freeze the clock safely.</li>
    </ol>
    <p>Covers 193 UN members plus Kosovo, Palestine, Taiwan, and Vatican City. Multi-capital countries accept any official capital.</p>
    <button class="primary-button" data-close>Got it ${icon('check')}</button>
  </dialog>

  <dialog id="finish-dialog">
    <div class="dialog-head"><h2 id="finish-title">End this round?</h2><button class="icon-button" data-close aria-label="Close end round confirmation">${icon('x')}</button></div>
    <p id="finish-detail">Your score will be saved and the remaining answers will be revealed.</p>
    <div class="dialog-actions"><button type="button" class="secondary-button" data-close>Keep playing</button><button type="button" class="primary-button" id="confirm-finish">End round</button></div>
  </dialog>
  <dialog id="reset-dialog">
    <div class="dialog-head"><h2 id="reset-title">Reset this round?</h2><button class="icon-button" data-close aria-label="Close reset confirmation">${icon('x')}</button></div>
    <p id="reset-detail"></p>
    <div class="dialog-actions"><button type="button" class="secondary-button" data-close>Cancel</button><button type="button" class="primary-button" id="confirm-reset">Reset round</button></div>
  </dialog>
`;

const $ = id => document.getElementById(id);
const form = $('answer-form');
const input = $('answer-input');
const list = $('country-list');
const action = $('round-action');
const pauseButton = $('pause-round');
const status = $('answer-status');
const timerPreset = $('timer-preset');
const customTimerWrap = $('custom-timer');
const customMinInput = $('custom-min');
const customSecInput = $('custom-sec');
const promptBar = $('prompt-bar');
const idleMessage = 'Exact matches count as you type. Press Enter to check spelling.';
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function clampDurationSec(sec) {
  const num = Number(sec);
  if (!Number.isFinite(num)) return defaultDurationSec;
  return Math.max(minDurationSec, Math.min(maxDurationSec, Math.round(num)));
}

function shuffleCodes() {
  const codes = countries.map(country => country.code);
  for (let i = codes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [codes[i], codes[j]] = [codes[j], codes[i]];
  }
  return codes;
}

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    const quiz = data?.quiz === 'capitals' || data?.quiz === 'both' ? data.quiz : 'countries';
    const mode = data?.mode === 'practice' ? 'practice' : 'timed';
    const durationSec = clampDurationSec(data?.durationSec ?? defaultDurationSec);
    const custom = Boolean(data?.customTimer) || (mode === 'timed' && !presetSeconds.has(durationSec));
    return {
      active: data?.active ?? null,
      history: Array.isArray(data?.history) ? data.history : [],
      quiz,
      mode,
      durationSec,
      customTimer: custom,
    };
  } catch {
    return { active: null, history: [], quiz: 'countries', mode: 'timed', durationSec: defaultDurationSec, customTimer: false };
  }
}

let { active, history, quiz: preferredQuiz, mode: preferredMode, durationSec: preferredDurationSec, customTimer: useCustomTimer } = restore();
let review = null;
let fromHistory = false;
let tab = 'found';
let atlas = null;
let historyQuiz = preferredQuiz;
let historyMode = 'all';
let showAllMisses = false;
const openRegions = new Set();
let roomTarget = null;
let roomPendingCapital = null;
let guessBusy = false;
let queuedEnter = false;
let resetRoomCode = null;
let locateOnReview = null;

const roomView = () => location.hash.split('/')[0] === '#competitive';
const currentRoom = () => roomView() ? competition.room : null;
const showingReview = () => currentRoom() ? currentRoom().phase === 'finished' : Boolean(review);
const isPaused = () => !currentRoom() && Boolean(active?.pausedAt);
const competition = createCompetition({ onUpdate: updateCompetition, onConnection: renderConnection });

function currentQuiz() {
  const room = currentRoom();
  if (room) return roundQuiz(room);
  if (review) return roundQuiz(review);
  if (active) return roundQuiz(active);
  return preferredQuiz;
}

function codeSet(values) {
  return new Set((values ?? []).filter(code => byCode.has(code)));
}

function currentState() {
  const room = currentRoom();
  const source = room ?? review ?? active;
  const quiz = currentQuiz();
  const guesses = codeSet(source?.guesses);
  const capitals = codeSet(source?.capitals);
  let completed;
  let partial = new Set();
  if (quiz === 'capitals') {
    completed = capitals;
  } else if (quiz === 'both') {
    completed = new Set([...guesses].filter(code => capitals.has(code)));
    partial = new Set([...guesses].filter(code => !capitals.has(code)));
  } else {
    completed = guesses;
  }
  const score = quiz === 'capitals' ? capitals.size : quiz === 'both' ? guesses.size + capitals.size : guesses.size;
  const maxScore = roundMaxScore(quiz);
  return { quiz, guesses, capitals, completed, partial, score, maxScore };
}

function currentOrder() {
  const room = currentRoom();
  if (room?.order?.length) return room.order;
  if (active?.order?.length) return active.order;
  return countries.map(country => country.code);
}

function currentTarget() {
  const room = currentRoom();
  const quiz = currentQuiz();
  if (showingReview() || isPaused()) return null;
  if (room) {
    if (room.phase !== 'playing' || room.done) return null;
    if (quiz === 'capitals') return roomTarget;
    if (quiz === 'both') return roomPendingCapital;
    return null;
  }
  if (!active) return null;
  if (quiz === 'capitals') return active.target ?? null;
  if (quiz === 'both') return active.target ?? null;
  return null;
}

function setTarget(code) {
  const room = currentRoom();
  if (room) {
    if (currentQuiz() === 'capitals') roomTarget = code;
    else roomPendingCapital = code;
  } else if (active) {
    active.target = code;
    persist();
  }
}

function findNextUnfoundCapital(fromCode, step = 1) {
  const { capitals } = currentState();
  const order = currentOrder();
  const remaining = order.filter(code => !capitals.has(code));
  if (!remaining.length) return null;
  if (!fromCode) return remaining[0];
  const index = order.indexOf(fromCode);
  if (index === -1) return remaining[0];
  for (let offset = 1; offset <= order.length; offset++) {
    const candidate = order[(index + offset * step + order.length) % order.length];
    if (!capitals.has(candidate)) return candidate;
  }
  return null;
}

function findNextPendingCapital(excludeCode = null) {
  const { partial } = currentState();
  for (const code of partial) {
    if (code !== excludeCode) return code;
  }
  return partial.size ? [...partial][0] : null;
}

function syncTarget() {
  const { quiz, capitals, guesses } = currentState();
  const room = currentRoom();
  if (showingReview()) return;
  if (room) {
    if (room.phase !== 'playing' || room.done) {
      roomTarget = null;
      roomPendingCapital = null;
      return;
    }
    if (quiz === 'capitals') {
      if (!roomTarget || capitals.has(roomTarget)) roomTarget = findNextUnfoundCapital(roomTarget, 1);
    } else if (quiz === 'both') {
      if (roomPendingCapital && (!guesses.has(roomPendingCapital) || capitals.has(roomPendingCapital))) {
        roomPendingCapital = null;
      }
      if (!roomPendingCapital && guesses.size === countryCount && capitals.size < countryCount) {
        roomPendingCapital = findNextPendingCapital();
      }
    }
    return;
  }
  if (!active) return;
  if (quiz === 'capitals') {
    if (!active.order?.length) active.order = shuffleCodes();
    if (!active.target || capitals.has(active.target)) {
      active.target = findNextUnfoundCapital(active.target, 1);
    }
  } else if (quiz === 'both') {
    if (active.target && (!guesses.has(active.target) || capitals.has(active.target))) {
      active.target = null;
    }
    if (!active.target && guesses.size === countryCount && capitals.size < countryCount) {
      active.target = findNextPendingCapital();
    }
  }
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      active,
      history,
      quiz: preferredQuiz,
      mode: preferredMode,
      durationSec: preferredDurationSec,
      customTimer: useCustomTimer,
    }));
  } catch {
    $('review-banner').dataset.unsaved = 'true';
  }
}

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function formatDurationLabel(round) {
  if (round.mode === 'practice') return 'Untimed practice';
  const ms = round.durationMs ?? (round.deadline && round.started ? round.deadline - round.started - (round.pausedMs ?? 0) : defaultDurationSec * 1000);
  return `${formatTime(ms)} timed`;
}

function syncTimerControls() {
  if (preferredMode === 'practice') {
    timerPreset.value = 'practice';
    customTimerWrap.hidden = true;
  } else if (!useCustomTimer && presetSeconds.has(preferredDurationSec)) {
    timerPreset.value = String(preferredDurationSec);
    customTimerWrap.hidden = true;
  } else {
    timerPreset.value = 'custom';
    customTimerWrap.hidden = false;
  }
  const mins = Math.floor(preferredDurationSec / 60);
  const secs = preferredDurationSec % 60;
  if (document.activeElement !== customMinInput) customMinInput.value = String(mins);
  if (document.activeElement !== customSecInput) customSecInput.value = String(secs).padStart(2, '0');
}

function readCustomTimerInputs(normalizeInputs = false) {
  const rawMin = parseInt(customMinInput.value, 10);
  const rawSec = parseInt(customSecInput.value, 10);
  const mins = Number.isFinite(rawMin) ? Math.max(0, Math.min(180, rawMin)) : 0;
  const secs = Number.isFinite(rawSec) ? Math.max(0, Math.min(59, rawSec)) : 0;
  const totalSec = clampDurationSec(mins * 60 + secs);
  preferredDurationSec = totalSec;
  preferredMode = 'timed';
  useCustomTimer = true;
  if (normalizeInputs) {
    customMinInput.value = String(Math.floor(totalSec / 60));
    customSecInput.value = String(totalSec % 60).padStart(2, '0');
  }
  persist();
  updateClock();
}

function message(text, tone = '', country = null) {
  status.dataset.tone = tone;
  status.replaceChildren();
  if (tone === 'success') {
    const check = document.createElement('span');
    check.innerHTML = icon('check');
    status.append(check);
  }
  status.append(text);
  if (country) {
    const locate = document.createElement('button');
    locate.type = 'button';
    locate.className = 'status-locate';
    locate.dataset.country = country.code;
    locate.title = `Locate ${country.name} on the map`;
    locate.setAttribute('aria-label', locate.title);
    locate.innerHTML = icon('crosshair');
    status.append(locate);
  }
}

function startRound(initialTarget = null) {
  fromHistory = false;
  review = null;
  const started = Date.now();
  const durationMs = preferredMode === 'timed' ? preferredDurationSec * 1000 : null;
  const order = preferredQuiz === 'capitals' ? shuffleCodes() : [];
  const target = preferredQuiz === 'capitals' ? (initialTarget && byCode.has(initialTarget) ? initialTarget : order[0]) : null;
  active = {
    id: crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16)).join('-'),
    quiz: preferredQuiz,
    started,
    mode: preferredMode,
    durationMs,
    deadline: durationMs ? started + durationMs : null,
    pausedAt: null,
    pausedMs: 0,
    guesses: [],
    capitals: [],
    order,
    target,
  };
  tab = 'found';
  openRegions.clear();
  persist();
  renderRound();
}

function pauseRound() {
  if (!active || active.pausedAt || currentRoom()) return;
  if (checkTimer()) return;
  active.pausedAt = Date.now();
  persist();
  renderRound();
}

function resumeRound() {
  if (!active || !active.pausedAt || currentRoom()) return;
  const delta = Math.max(0, Date.now() - active.pausedAt);
  active.pausedMs = (active.pausedMs ?? 0) + delta;
  if (active.deadline) active.deadline += delta;
  active.pausedAt = null;
  persist();
  renderRound();
  input.focus();
}

function finish(reason) {
  if (!active) return;
  const now = active.pausedAt ?? Date.now();
  const ended = active.deadline ? Math.min(now, active.deadline) : now;
  const elapsed = Math.max(0, ended - active.started - (active.pausedMs ?? 0));
  const saved = { ...active, pausedAt: null, ended, elapsed, reason };
  history = [saved, ...history.filter(round => round.id !== saved.id)];
  active = null;
  if (!fromHistory) {
    review = saved;
    if (!roomView()) {
      tab = 'missed';
      openRegions.clear();
      input.value = '';
    }
  }
  persist();
  if (!roomView()) {
    $('finish-dialog').close();
    renderRound();
    if (location.hash === '#history') renderHistory();
  }
}

function checkTimer() {
  if (!active || active.pausedAt) return false;
  if (active.deadline && Date.now() >= active.deadline) {
    finish('time');
    return true;
  }
  return false;
}

function updateClock() {
  const room = currentRoom();
  if (room) {
    const time = room.phase === 'finished' ? Math.max(0, room.deadline - room.ended) : competition.timeLeft();
    $('clock').textContent = formatTime(time);
    $('clock-unit').textContent = 'min';
    $('clock-label').textContent = room.phase === 'lobby' ? 'Time limit' : 'Shared time left';
    $('clock').classList.toggle('urgent', room.phase === 'playing' && time <= 60000);
    $('clock').classList.remove('is-paused');
    return;
  }
  const paused = isPaused();
  const timed = (review?.mode ?? active?.mode ?? preferredMode) === 'timed';
  let time = preferredMode === 'timed' ? preferredDurationSec * 1000 : 0;
  if (review) {
    time = review.deadline ? Math.max(0, review.deadline - review.ended) : roundElapsed(review);
  } else if (active) {
    if (paused) {
      time = active.deadline ? Math.max(0, active.deadline - active.pausedAt) : roundElapsed(active);
    } else {
      time = active.deadline ? Math.max(0, active.deadline - Date.now()) : roundElapsed(active);
    }
  }
  $('clock').textContent = formatTime(time);
  $('clock-unit').textContent = paused ? 'paused' : (timed ? 'min' : 'elapsed');
  $('clock-label').textContent = paused ? 'Paused' : (active || review ? (timed ? 'Time left' : 'Time played') : (timed ? 'Time limit' : 'Practice time'));
  $('clock').classList.toggle('urgent', Boolean(!review && !paused && active?.deadline && time <= 60000));
  $('clock').classList.toggle('is-paused', paused);
}

function renderPromptBar() {
  const room = currentRoom();
  const hasReview = showingReview();
  const paused = isPaused();
  const { quiz, partial, capitals } = currentState();
  const target = currentTarget();

  if (hasReview || paused || (room && (room.phase !== 'playing' || room.done))) {
    promptBar.hidden = true;
    promptBar.className = 'prompt-bar';
    return;
  }

  if (quiz === 'capitals') {
    if (!active && !room) {
      promptBar.hidden = false;
      promptBar.className = 'prompt-bar is-idle';
      promptBar.innerHTML = `<div class="prompt-main"><span class="prompt-kicker">Capitals mode</span><strong>Press Start quiz or pick any country on the map to begin.</strong></div>`;
      return;
    }
    const country = target ? byCode.get(target) : null;
    if (!country) {
      promptBar.hidden = true;
      return;
    }
    const region = regionById.get(country.region);
    const leftCount = countryCount - capitals.size;
    promptBar.hidden = false;
    promptBar.className = 'prompt-bar is-target';
    promptBar.innerHTML = `
      <div class="prompt-main">
        <span class="prompt-kicker">Capital of</span>
        <strong class="prompt-country">${country.name}</strong>
        <span class="prompt-tag">${region.name}</span>
        <span class="prompt-count">${leftCount} left</span>
      </div>
      <div class="prompt-actions">
        <button type="button" class="prompt-btn" data-prompt-action="locate" title="Locate ${country.name} on the map">${icon('crosshair')}<span>Locate</span></button>
        <button type="button" class="prompt-btn" data-prompt-action="prev" ${leftCount <= 1 ? 'disabled' : ''} title="Previous country">${icon('chevron-left')}<span>Prev</span></button>
        <button type="button" class="prompt-btn" data-prompt-action="skip" ${leftCount <= 1 ? 'disabled' : ''} title="Skip to next country"><span>Skip</span>${icon('skip-forward')}</button>
      </div>`;
    return;
  }

  if (quiz === 'both') {
    const country = target ? byCode.get(target) : null;
    if (country) {
      const region = regionById.get(country.region);
      promptBar.hidden = false;
      promptBar.className = 'prompt-bar is-target';
      promptBar.innerHTML = `
        <div class="prompt-main">
          <span class="prompt-kicker">Step 2 · Capital of</span>
          <strong class="prompt-country">${country.name}</strong>
          <span class="prompt-tag">${region.name}</span>
        </div>
        <div class="prompt-actions">
          <button type="button" class="prompt-btn" data-prompt-action="locate" title="Locate ${country.name} on the map">${icon('crosshair')}<span>Locate</span></button>
          <button type="button" class="prompt-btn" data-prompt-action="skip-capital" title="Skip capital for now (Esc)"><span>Skip for now</span>${icon('skip-forward')}</button>
        </div>`;
      return;
    }
    if (partial.size > 0) {
      promptBar.hidden = false;
      promptBar.className = 'prompt-bar is-hint';
      promptBar.innerHTML = `
        <div class="prompt-main">
          <span class="prompt-kicker">${partial.size} ${partial.size === 1 ? 'capital' : 'capitals'} pending</span>
          <span>Keep naming countries, or jump into your skipped capitals.</span>
        </div>
        <div class="prompt-actions">
          <button type="button" class="prompt-btn" data-prompt-action="next-pending"><span>Answer next capital</span>${icon('arrow-right')}</button>
        </div>`;
      return;
    }
  }

  promptBar.hidden = true;
  promptBar.className = 'prompt-bar';
}

function renderRound() {
  syncTarget();
  const room = currentRoom();
  const hasReview = showingReview();
  const paused = isPaused();
  const { quiz, guesses, capitals, completed, partial, score, maxScore } = currentState();
  const meta = quizMeta[quiz];
  const target = currentTarget();

  $('quiz-title').innerHTML = `${meta.heading}<span>.</span>`;
  $('quiz-subtitle').textContent = meta.subtitle;
  $('score-label').innerHTML = `${icon(meta.scoreIcon)}${meta.scoreLabel}`;
  $('score-total').textContent = ` / ${maxScore}`;
  $('tracker-heading').textContent = meta.trackerHeading;
  $('tracker-progress').setAttribute('aria-valuemax', maxScore);

  const setupBar = $('setup-bar');
  setupBar.hidden = Boolean(room) || fromHistory;
  const setupLocked = Boolean(active) || fromHistory;
  for (const button of setupBar.querySelectorAll('[data-quiz]')) {
    button.setAttribute('aria-pressed', String(button.dataset.quiz === (active ? quiz : preferredQuiz)));
    button.disabled = setupLocked;
  }
  timerPreset.disabled = setupLocked;
  customMinInput.disabled = setupLocked;
  customSecInput.disabled = setupLocked;
  syncTimerControls();

  $('workspace').classList.toggle('is-paused', paused);
  $('pause-overlay').hidden = !paused;

  const targetCountry = target ? byCode.get(target) : null;
  if (paused) {
    input.placeholder = 'Round paused — click Resume to continue';
  } else if (quiz === 'capitals') {
    input.placeholder = targetCountry ? `Type the capital of ${targetCountry.name}…` : 'Press Start quiz to begin…';
  } else if (quiz === 'both') {
    input.placeholder = targetCountry ? `Type the capital of ${targetCountry.name}…` : 'Type a country name…';
  } else {
    input.placeholder = meta.placeholder;
  }

  input.disabled = room ? room.phase !== 'playing' || room.done : (hasReview || paused);
  action.hidden = room ? !room.host || room.phase !== 'lobby' : Boolean(active && !hasReview);
  action.disabled = Boolean(room && !room.ready);
  action.innerHTML = room ? `${icon('play')}<span>Start match</span>` :
    `${icon(hasReview ? (fromHistory ? 'arrow-right' : 'rotate-ccw') : 'play')}<span>${hasReview ? (fromHistory ? 'Back to quiz' : 'Play again') : 'Start quiz'}</span>`;

  pauseButton.hidden = Boolean(room) || !active || hasReview;
  pauseButton.className = paused ? 'primary-button' : 'secondary-button';
  pauseButton.innerHTML = paused ? `${icon('play')}<span>Resume</span>` : `${icon('pause')}<span>Pause</span>`;

  $('end-round').hidden = room ? room.phase !== 'playing' || room.done : !active || hasReview;
  $('end-round').textContent = room ? 'Finish my round' : 'End round';
  $('reset-round').hidden = room ? !room.host || room.phase === 'lobby' : fromHistory;
  $('reset-round').disabled = room ? false : !active && !review;

  $('target-key').hidden = !target;
  $('partial-key').hidden = quiz !== 'both';
  $('found-key-label').textContent = quiz === 'both' ? 'Complete' : 'Found';
  $('missed-key').hidden = !hasReview;
  $('tab-missed').hidden = !hasReview;
  $('round-regions').hidden = !hasReview;
  $('atlas-hint').textContent = quiz === 'capitals'
    ? 'Drag to pan · Click any country to guess its capital'
    : quiz === 'both'
      ? 'Drag to pan · Click a partial country to add its capital'
      : 'Drag to pan · Click a country to zoom';

  renderPromptBar();

  const banner = $('review-banner');
  banner.hidden = !hasReview;
  if (hasReview) {
    const result = room ?? review;
    const elapsed = room ? (result.ended - result.started) : roundElapsed(result);
    const title = room ? (score === room.opponentScore ? 'It’s a tie' : score > room.opponentScore ? 'You won!' : 'Opponent won') :
      (review.reason === 'complete'
        ? (quiz === 'capitals' ? 'All capitals found!' : quiz === 'both' ? 'Every country & capital found!' : 'All countries found!')
        : review.reason === 'time' ? 'Time’s up' : 'Round complete');
    const detail = room
      ? `You ${score} · Opponent ${room.opponentScore} · ${formatTime(elapsed)} played`
      : quiz === 'both'
        ? `${guesses.size} / ${countryCount} countries · ${capitals.size} / ${countryCount} capitals · ${formatTime(elapsed)} played`
        : `${score} / ${maxScore} found · ${maxScore - score} missed · ${formatTime(elapsed)} played`;
    $('round-regions').innerHTML = regions.map(region => {
      const regionMax = quiz === 'both' ? region.codes.length * 2 : region.codes.length;
      const count = quiz === 'capitals'
        ? region.codes.filter(code => capitals.has(code)).length
        : quiz === 'both'
          ? region.codes.reduce((sum, code) => sum + Number(guesses.has(code)) + Number(capitals.has(code)), 0)
          : region.codes.filter(code => guesses.has(code)).length;
      return `<button type="button" data-breakdown="${region.id}" aria-label="Review ${region.name}, ${count} of ${regionMax} found">
        <span>${region.name}</span><strong>${count}<span> / ${regionMax}</span></strong>
        <span class="breakdown-meter" aria-hidden="true"><i style="--progress:${count / regionMax}"></i></span>
      </button>`;
    }).join('');
    const historyButton = room ? '' : `<button class="text-button" type="button" id="review-return">${fromHistory ? 'Back to history' : 'View history'} ${icon('arrow-right')}</button>`;
    banner.innerHTML = `<div>${icon(room || review.reason === 'complete' ? 'trophy' : 'flag')}<strong>${title}</strong><span>${detail}</span></div>${historyButton}`;
    $('review-return')?.addEventListener('click', () => { location.hash = '#history'; });
    message(!room && banner.dataset.unsaved ? 'Storage is unavailable. This round is saved for the current session.' : 'Select a row in the checklist to see it on your map.');
  } else if (paused) {
    message('Round paused. Your timer is safely frozen.');
  } else if (room?.phase === 'lobby') {
    message('The host starts the match when both players are ready.');
  } else if (room?.done) {
    message('Your score is locked in. Waiting for your opponent to finish.');
  } else if (quiz === 'capitals') {
    message(targetCountry ? `Type the capital of ${targetCountry.name}, or click Skip.` : 'Click Start quiz to reveal your first country.');
  } else if (quiz === 'both' && targetCountry) {
    message(`Now type the capital of ${targetCountry.name}, or press Esc to skip it for now.`);
  } else {
    message(idleMessage);
  }

  updateScore();
  updateClock();
}

function updateScore(recent = null) {
  const { quiz, guesses, capitals, completed, partial, score, maxScore } = currentState();
  $('score').textContent = score;
  $('tracker-percent').textContent = Math.round(score / maxScore * 100) + '%';
  $('tracker-progress').setAttribute('aria-valuenow', score);
  $('tracker-progress').firstElementChild.style.setProperty('--progress', score / maxScore);
  $('found-tab-count').textContent = quiz === 'both' ? guesses.size : completed.size;
  const sub = $('tracker-sub');
  if (quiz === 'both') {
    sub.hidden = false;
    sub.textContent = `${guesses.size} ${guesses.size === 1 ? 'country' : 'countries'} · ${capitals.size} ${capitals.size === 1 ? 'capital' : 'capitals'}`;
  } else {
    sub.hidden = true;
  }
  atlas?.update(completed, showingReview(), recent, { partial, target: currentTarget(), quiz });
  renderList(recent);
}

function regionLine(region, count, max, expanded) {
  return `<button type="button" class="region-row" data-region="${region.id}" aria-expanded="${expanded}" aria-controls="region-${region.id}">
    <span class="region-name">${icon('chevron-right')}${region.name}</span>
    <span class="region-count">${count}<span> / ${max}</span></span>
  </button>`;
}

function countryLine(country, recent = null, index = 0) {
  const { quiz, guesses, capitals } = currentState();
  const hasReview = showingReview();
  const target = currentTarget();
  const isTarget = !hasReview && target === country.code;

  if (quiz === 'countries') {
    const named = guesses.has(country.code);
    if (!named && !hasReview) {
      return `<div class="country-row unknown"><i aria-hidden="true"></i><span>Country ${index + 1}</span><span class="sr-only"> undiscovered</span></div>`;
    }
    return `<button type="button" class="country-row ${named ? 'discovered' : 'missed'}${recent === country.code ? ' just-found' : ''}" data-country="${country.code}" aria-label="Locate ${country.name}, ${named ? 'found' : 'missed'}">
      <span class="country-check">${named ? icon('check') : ''}</span><span>${country.name}</span>${icon('crosshair')}
    </button>`;
  }

  if (quiz === 'capitals') {
    const solved = capitals.has(country.code);
    if (solved) {
      return `<button type="button" class="country-row discovered has-sub${recent === country.code ? ' just-found' : ''}" data-country="${country.code}" aria-label="Locate ${country.name}, capital ${country.capitalLabel}">
        <span class="country-check">${icon('check')}</span>
        <span class="country-text"><strong>${country.name}</strong><small>${country.capitalLabel}</small></span>
        ${icon('crosshair')}
      </button>`;
    }
    if (hasReview) {
      return `<button type="button" class="country-row missed has-sub" data-country="${country.code}" aria-label="Locate ${country.name}, missed capital ${country.capitalLabel}">
        <span class="country-check"></span>
        <span class="country-text"><strong>${country.name}</strong><small>${country.capitalLabel}</small></span>
        ${icon('crosshair')}
      </button>`;
    }
    return `<button type="button" class="country-row pending-row has-sub${isTarget ? ' is-target' : ''}" data-pick-target="${country.code}" aria-label="Guess the capital of ${country.name}">
      <span class="country-check"></span>
      <span class="country-text"><strong>${country.name}</strong><small>${isTarget ? 'Guessing now' : 'Guess capital'}</small></span>
      ${icon('arrow-right')}
    </button>`;
  }

  // Countries & Capitals ('both')
  const namedCountry = guesses.has(country.code);
  const namedCapital = capitals.has(country.code);
  if (!namedCountry && !hasReview) {
    return `<div class="country-row unknown"><i aria-hidden="true"></i><span>Country ${index + 1}</span><span class="sr-only"> undiscovered</span></div>`;
  }
  if (namedCountry && namedCapital) {
    return `<button type="button" class="country-row discovered has-sub${recent === country.code ? ' just-found' : ''}" data-country="${country.code}" aria-label="Locate ${country.name}, capital ${country.capitalLabel}">
      <span class="country-check">${icon('check')}</span>
      <span class="country-text"><strong>${country.name}</strong><small>${country.capitalLabel}</small></span>
      ${icon('crosshair')}
    </button>`;
  }
  if (namedCountry && !namedCapital) {
    if (hasReview) {
      return `<button type="button" class="country-row partial-missed has-sub" data-country="${country.code}" aria-label="${country.name} found, missed capital ${country.capitalLabel}">
        <span class="country-check">${icon('check')}</span>
        <span class="country-text"><strong>${country.name}</strong><small>Missed capital: ${country.capitalLabel}</small></span>
        ${icon('crosshair')}
      </button>`;
    }
    return `<button type="button" class="country-row partial-row has-sub${isTarget ? ' is-target' : ''}${recent === country.code ? ' just-found' : ''}" data-pick-capital="${country.code}" aria-label="Add capital for ${country.name}">
      <span class="country-check">${icon('check')}</span>
      <span class="country-text"><strong>${country.name}</strong><small class="add-capital-cue">${isTarget ? 'Type capital…' : 'Add capital'}</small></span>
      ${icon('arrow-right')}
    </button>`;
  }
  return `<button type="button" class="country-row missed has-sub" data-country="${country.code}" aria-label="Missed ${country.name} and capital ${country.capitalLabel}">
    <span class="country-check"></span>
    <span class="country-text"><strong>${country.name}</strong><small>${country.capitalLabel}</small></span>
    ${icon('crosshair')}
  </button>`;
}

function renderList(recent = null) {
  const restoreFocus = list.contains(document.activeElement) ? document.activeElement.dataset : null;
  const scroll = list.scrollTop;
  const { quiz, guesses, capitals, completed } = currentState();
  $('tab-found').setAttribute('aria-pressed', tab === 'found');
  $('tab-all').setAttribute('aria-pressed', tab === 'all');
  $('tab-missed').setAttribute('aria-pressed', tab === 'missed');

  const progress = regions.map(region => {
    const regionMax = quiz === 'both' ? region.codes.length * 2 : region.codes.length;
    const count = quiz === 'capitals'
      ? region.codes.filter(code => capitals.has(code)).length
      : quiz === 'both'
        ? region.codes.reduce((sum, code) => sum + Number(guesses.has(code)) + Number(capitals.has(code)), 0)
        : region.codes.filter(code => guesses.has(code)).length;
    const expanded = openRegions.has(region.id);
    return `<div class="region-group">${regionLine(region, count, regionMax, expanded)}
      <div id="region-${region.id}" ${expanded ? '' : 'hidden'}>${expanded ? countries.filter(country => country.region === region.id).map((country, index) => countryLine(country, recent, index)).join('') : ''}</div></div>`;
  }).join('');

  if (tab === 'missed') {
    const missing = countries.filter(country => {
      if (quiz === 'capitals') return !capitals.has(country.code);
      if (quiz === 'both') return !guesses.has(country.code) || !capitals.has(country.code);
      return !guesses.has(country.code);
    });
    list.innerHTML = missing.length
      ? `<div class="found-list" aria-label="Missed entries">${missing.map(country => countryLine(country)).join('')}</div>`
      : `<div class="tracker-empty"><div class="empty-icon">${icon('trophy')}</div><h3>${quiz === 'capitals' ? 'Every capital found' : quiz === 'both' ? 'Every country & capital found' : 'Every country found'}</h3></div>`;
  } else if (tab === 'all') {
    list.innerHTML = `<div class="region-list" aria-label="All countries by continent">${progress}</div>`;
  } else {
    const foundCodes = quiz === 'both' ? [...guesses].reverse() : [...completed].reverse();
    if (foundCodes.length) {
      list.innerHTML = `<div class="found-list" aria-label="Found entries, most recent first">${foundCodes.map(code => countryLine(byCode.get(code), recent)).join('')}</div>`;
    } else {
      const emptyLabel = quiz === 'capitals' ? 'No capitals found yet' : 'No countries found yet';
      list.innerHTML = `<div class="tracker-empty"><div class="empty-icon">${icon(quizMeta[quiz].scoreIcon)}</div><h3>${emptyLabel}</h3><p>Your correct answers will appear here.</p></div>
        <div class="region-overview">${regions.map(region => {
          const regionMax = quiz === 'both' ? region.codes.length * 2 : region.codes.length;
          return `<button class="region-overview-row" type="button" data-preview-region="${region.id}"><span>${region.name}</span><span>0 <span>/ ${regionMax}</span></span></button>`;
        }).join('')}</div>`;
    }
  }
  list.scrollTop = recent && tab === 'found' ? 0 : scroll;
  if (restoreFocus?.region) list.querySelector(`[data-region="${restoreFocus.region}"]`)?.focus({ preventScroll: true });
  if (restoreFocus?.country) list.querySelector(`[data-country="${restoreFocus.country}"]`)?.focus({ preventScroll: true });
  if (restoreFocus?.pickTarget) list.querySelector(`[data-pick-target="${restoreFocus.pickTarget}"]`)?.focus({ preventScroll: true });
  if (restoreFocus?.pickCapital) list.querySelector(`[data-pick-capital="${restoreFocus.pickCapital}"]`)?.focus({ preventScroll: true });
}

function submitGuess(submitted) {
  const room = currentRoom();
  if (room ? room.phase !== 'playing' || room.done : review || isPaused() || checkTimer()) return;
  const quiz = currentQuiz();
  const value = input.value.trim();

  if (!value) {
    if (submitted && !room && !active && quiz === 'capitals') {
      startRound();
      input.focus();
    }
    return;
  }

  if (!room && !active) {
    if (quiz === 'capitals') {
      startRound();
      input.value = '';
      input.focus();
      return;
    }
    startRound();
  }

  const { guesses, capitals, maxScore } = currentState();
  const target = currentTarget();
  const answeringCapital = quiz === 'capitals' || (quiz === 'both' && Boolean(target));

  if (answeringCapital) {
    if (!target) return;
    const targetCountry = byCode.get(target);
    const { country, corrected, pending, wrongCountry } = matchCapital(value, submitted, target);
    if (!country) {
      if (pending) {
        message(`Press Enter to confirm ${pending.capitalLabel}, or keep typing.`);
      } else if (submitted) {
        if (wrongCountry) {
          message(`${wrongCountry.capitalLabel} is the capital of ${wrongCountry.name}.`, 'error');
        } else {
          message(`No match for ${targetCountry.name}. Check spelling or skip.`, 'error');
        }
        input.select();
      } else if (status.dataset.tone !== 'success') {
        message(`Type the capital of ${targetCountry.name}.`);
      }
      return;
    }
    if (capitals.has(country.code)) return;

    if (room) {
      if (guessBusy) {
        queuedEnter ||= submitted;
        return;
      }
      submitMatchGuess(room, value, submitted, country.code);
      return;
    }

    active.capitals = active.capitals ?? [];
    active.capitals.push(country.code);
    input.value = '';

    if (quiz === 'capitals') {
      active.target = findNextUnfoundCapital(country.code, 1);
    } else {
      active.target = guesses.size === countryCount ? findNextPendingCapital(country.code) : null;
    }

    renderPromptBar();
    updateScore(country.code);
    const nextTargetCountry = currentTarget() ? byCode.get(currentTarget()) : null;
    input.placeholder = nextTargetCountry
      ? `Type the capital of ${nextTargetCountry.name}…`
      : quizMeta[quiz].placeholder;
    const successText = corrected
      ? `Spelling corrected to ${country.capitalLabel} (${country.name})`
      : `${country.capitalLabel} — ${country.name}`;
    message(successText, 'success', country);
    if (currentState().score === maxScore) finish('complete');
    else persist();
    return;
  }

  // Naming a country ('countries' or Step 1 of 'both')
  const { country, corrected, pending } = matchAnswer(value, submitted, guesses);
  if (!country) {
    if (pending) message(`Press Enter to confirm ${pending.name}, or keep typing.`);
    else if (submitted) {
      message('No match. Check the spelling or try another country.', 'error');
      input.select();
    } else if (status.dataset.tone !== 'success') message(idleMessage);
    return;
  }
  if (guesses.has(country.code)) {
    if (submitted) {
      if (quiz === 'both' && !capitals.has(country.code)) {
        setTarget(country.code);
        input.value = '';
        renderPromptBar();
        updateScore();
        input.placeholder = `Type the capital of ${country.name}…`;
        message(`${country.name} is already found — now enter its capital.`, '', country);
      } else {
        message(`${country.name} is already on your list.`, '', country);
        input.select();
      }
    }
    return;
  }
  if (room) {
    if (guessBusy) {
      queuedEnter ||= submitted;
      return;
    }
    submitMatchGuess(room, value, submitted, null);
    return;
  }

  active.guesses.push(country.code);
  input.value = '';
  if (quiz === 'both') {
    active.target = country.code;
    renderPromptBar();
    input.placeholder = `Type the capital of ${country.name}…`;
  }
  updateScore(country.code);
  const foundMsg = quiz === 'both'
    ? (corrected ? `Spelling corrected to ${country.name} — now type its capital` : `${country.name} found — now type its capital`)
    : (corrected ? `Spelling corrected to ${country.name}` : `${country.name} found`);
  message(foundMsg, 'success', country);
  if (currentState().score === maxScore) finish('complete');
  else persist();
}

function selectTargetCountry(code) {
  if (showingReview() || isPaused()) return;
  const room = currentRoom();
  const { quiz, guesses, capitals } = currentState();
  if (room && (room.phase !== 'playing' || room.done)) return;

  if (quiz === 'capitals') {
    if (capitals.has(code)) {
      atlas?.focusCountry(code);
      return;
    }
    if (!room && !active) {
      startRound(code);
      input.focus();
      return;
    }
    setTarget(code);
    input.value = '';
    renderPromptBar();
    updateScore();
    const country = byCode.get(code);
    input.placeholder = `Type the capital of ${country.name}…`;
    message(`Now guessing the capital of ${country.name}.`);
    input.focus();
    return;
  }

  if (quiz === 'both' && guesses.has(code) && !capitals.has(code)) {
    setTarget(code);
    input.value = '';
    renderPromptBar();
    updateScore();
    const country = byCode.get(code);
    input.placeholder = `Type the capital of ${country.name}…`;
    message(`Now type the capital of ${country.name}, or press Esc to skip.`);
    input.focus();
  }
}

input.addEventListener('input', event => { if (!event.isComposing) submitGuess(false); });
input.addEventListener('compositionend', () => submitGuess(false));
input.addEventListener('keydown', event => {
  if (event.key === 'Escape' && currentQuiz() === 'both' && currentTarget() && !isPaused()) {
    event.preventDefault();
    setTarget(null);
    input.value = '';
    renderPromptBar();
    updateScore();
    input.placeholder = quizMeta.both.placeholder;
    message('Capital skipped for now. Keep naming countries.');
  }
});
form.addEventListener('submit', event => { event.preventDefault(); submitGuess(true); });

action.addEventListener('click', async () => {
  if (currentRoom()) {
    await matchAction('start');
    if (!input.disabled) input.focus();
    return;
  }
  if (fromHistory) {
    review = null;
    fromHistory = false;
    tab = 'found';
    openRegions.clear();
    atlas?.reset();
    renderRound();
    input.focus();
    return;
  }
  if (review) atlas?.reset();
  if (!active) startRound();
  input.focus();
});

pauseButton.addEventListener('click', () => {
  if (isPaused()) resumeRound();
  else pauseRound();
});
$('resume-overlay').addEventListener('click', resumeRound);
$('end-overlay').addEventListener('click', () => $('end-round').click());

$('setup-bar').addEventListener('click', event => {
  const pill = event.target.closest('[data-quiz]');
  if (!pill || pill.disabled) return;
  const nextQuiz = pill.dataset.quiz;
  if (nextQuiz === preferredQuiz && !review) return;
  preferredQuiz = nextQuiz;
  historyQuiz = nextQuiz;
  if (review && !fromHistory) {
    review = null;
    tab = 'found';
    openRegions.clear();
    atlas?.reset();
  }
  persist();
  renderRound();
});

timerPreset.addEventListener('change', () => {
  const val = timerPreset.value;
  if (val === 'practice') {
    preferredMode = 'practice';
    useCustomTimer = false;
  } else if (val === 'custom') {
    preferredMode = 'timed';
    useCustomTimer = true;
  } else {
    preferredMode = 'timed';
    useCustomTimer = false;
    preferredDurationSec = clampDurationSec(Number(val));
  }
  if (review && !fromHistory) {
    review = null;
    tab = 'found';
    openRegions.clear();
    atlas?.reset();
  }
  persist();
  syncTimerControls();
  renderRound();
  if (val === 'custom') customMinInput.focus();
});

customMinInput.addEventListener('input', () => readCustomTimerInputs(false));
customSecInput.addEventListener('input', () => readCustomTimerInputs(false));
customMinInput.addEventListener('change', () => readCustomTimerInputs(true));
customSecInput.addEventListener('change', () => readCustomTimerInputs(true));

promptBar.addEventListener('click', event => {
  const button = event.target.closest('[data-prompt-action]');
  if (!button || button.disabled) return;
  const act = button.dataset.promptAction;
  const target = currentTarget();
  if (act === 'locate' && target) {
    atlas?.focusCountry(target);
    input.focus();
  } else if (act === 'skip' || act === 'prev') {
    const next = findNextUnfoundCapital(target, act === 'prev' ? -1 : 1);
    if (next) {
      setTarget(next);
      input.value = '';
      renderPromptBar();
      updateScore();
      const country = byCode.get(next);
      input.placeholder = `Type the capital of ${country.name}…`;
      message(`Skipped to ${country.name}.`);
      input.focus();
    }
  } else if (act === 'skip-capital') {
    const { guesses, capitals } = currentState();
    if (guesses.size === countryCount && capitals.size < countryCount) {
      const next = findNextPendingCapital(target);
      setTarget(next);
    } else {
      setTarget(null);
    }
    input.value = '';
    renderPromptBar();
    updateScore();
    const nextTarget = currentTarget();
    input.placeholder = nextTarget ? `Type the capital of ${byCode.get(nextTarget).name}…` : quizMeta.both.placeholder;
    message(nextTarget ? `Skipped to ${byCode.get(nextTarget).name}.` : 'Capital skipped for now. Keep naming countries.');
    input.focus();
  } else if (act === 'next-pending') {
    const next = findNextPendingCapital();
    if (next) selectTargetCountry(next);
  }
});

$('tab-found').addEventListener('click', () => { tab = 'found'; list.scrollTop = 0; renderList(); });
$('tab-all').addEventListener('click', () => { tab = 'all'; list.scrollTop = 0; renderList(); });
$('tab-missed').addEventListener('click', () => { tab = 'missed'; list.scrollTop = 0; renderList(); });

$('round-regions').addEventListener('click', event => {
  const id = event.target.closest('[data-breakdown]')?.dataset.breakdown;
  if (!id) return;
  tab = 'all';
  openRegions.clear();
  openRegions.add(id);
  renderList();
  const row = list.querySelector(`[data-region="${id}"]`);
  if (row) list.scrollTop = row.parentElement.offsetTop - list.offsetTop;
  atlas?.chooseRegion(id);
});

list.addEventListener('click', event => {
  if (isPaused()) return;
  const button = event.target.closest('button');
  if (!button) return;
  const { country, region, previewRegion, pickTarget, pickCapital } = button.dataset;
  if (pickTarget) {
    selectTargetCountry(pickTarget);
    atlas?.focusCountry(pickTarget);
    if (matchMedia('(max-width: 760px)').matches) document.querySelector('.atlas-card').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    return;
  }
  if (pickCapital) {
    selectTargetCountry(pickCapital);
    atlas?.focusCountry(pickCapital);
    if (matchMedia('(max-width: 760px)').matches) document.querySelector('.atlas-card').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    return;
  }
  if (country) {
    atlas?.focusCountry(country);
    if (matchMedia('(max-width: 760px)').matches) document.querySelector('.atlas-card').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  if (region || previewRegion) {
    const id = region ?? previewRegion;
    if (openRegions.has(id) && region) openRegions.delete(id);
    else openRegions.add(id);
    tab = 'all';
    renderList();
    if (previewRegion) list.querySelector(`[data-region="${id}"]`)?.focus();
  }
});

status.addEventListener('click', event => {
  const country = event.target.closest('[data-country]')?.dataset.country;
  if (country) atlas?.focusCountry(country);
});

$('help-button').addEventListener('click', () => $('help-dialog').showModal());
$('end-round').addEventListener('click', () => {
  const room = currentRoom();
  if (!room && checkTimer()) return;
  $('finish-title').textContent = room ? 'Finish your round?' : 'End this round?';
  $('finish-detail').textContent = room ? 'Your score will lock in. Your opponent can keep guessing until they finish or time runs out.' :
    'Your score will be saved and the remaining answers will be revealed.';
  $('confirm-finish').textContent = room ? 'Finish my round' : 'End round';
  $('finish-dialog').showModal();
});
$('confirm-finish').addEventListener('click', () => {
  const room = currentRoom();
  if (room) {
    $('finish-dialog').close();
    matchAction('done', { started: room.started });
  } else if (!checkTimer()) finish('ended');
});
$('reset-round').addEventListener('click', () => {
  const room = currentRoom();
  if (room?.phase === 'finished' || (!room && !active)) {
    resetRound(room);
    return;
  }
  resetRoomCode = room?.code ?? null;
  $('reset-title').textContent = room ? 'Reset this match?' : 'Reset this round?';
  $('reset-detail').textContent = room ? 'Both scores and the timer will reset. You can start another match in this room.' :
    'Your current guesses and timer will be cleared.';
  $('confirm-reset').textContent = room ? 'Reset match' : 'Reset round';
  $('reset-dialog').showModal();
});
$('confirm-reset').addEventListener('click', () => {
  $('reset-dialog').close();
  const room = currentRoom();
  if ((room?.code ?? null) === resetRoomCode) resetRound(room);
});
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => button.closest('dialog').close());

function renderHistory() {
  const content = $('history-content');
  if (!history.length) {
    content.innerHTML = `<div class="history-empty"><div class="empty-icon">${icon('history')}</div><h2>No rounds yet</h2>
      <p>Your completed rounds will appear here.</p><a class="secondary-button" href="#quiz">Go to World Quiz ${icon('arrow-right')}</a></div>`;
    return;
  }

  const rounds = history.filter(round =>
    roundQuiz(round) === historyQuiz && (historyMode === 'all' || round.mode === historyMode));
  const stats = summarize(rounds, historyQuiz);
  const recent = rounds.slice(0, 12).reverse();
  const misses = showAllMisses ? stats.missed : stats.missed.slice(0, 8);
  const maxScore = stats.maxScore;
  const showCapitalsColumn = historyQuiz === 'capitals' || historyQuiz === 'both';

  content.innerHTML = `<div class="history-filters">
    <div class="history-filter"><label for="history-quiz">Quiz mode</label>
      <select id="history-quiz">
        <option value="countries">Countries</option>
        <option value="capitals">Capitals</option>
        <option value="both">Countries &amp; Capitals</option>
      </select>
    </div>
    <div class="history-filter"><label for="history-mode">Timer</label>
      <select id="history-mode">
        <option value="all">All rounds</option>
        <option value="timed">Timed rounds</option>
        <option value="practice">Untimed practice</option>
      </select>
    </div>
  </div>
    ${!rounds.length ? '<div class="history-empty"><h2>No rounds in this mode</h2><p>Choose another quiz mode or timer filter to see your results.</p></div>' : `
    <div class="history-summary">
      <div><span>Rounds played</span><strong>${rounds.length}</strong></div>
      <div><span>Personal best</span><strong>${stats.best}<span> / ${maxScore}</span></strong></div>
      <div><span>Average score</span><strong>${stats.average.toFixed(1)}<span> / ${maxScore}</span></strong></div>
      <div><span>Average pace</span><strong>${stats.pace.toFixed(1)}<span> / min</span></strong></div>
      <div><span>Perfect rounds</span><strong>${stats.completed}</strong></div>
    </div>
    <div class="history-analysis">
      <section class="analysis-section score-trend">
        <div class="analysis-heading"><h2>Score trend</h2><span>Last ${recent.length} ${recent.length === 1 ? 'round' : 'rounds'}</span></div>
        <div class="score-chart">
          <div class="chart-scale" aria-hidden="true"><span>${maxScore}</span><span>${Math.round(maxScore / 2)}</span><span>0</span></div>
          <div class="chart-bars" style="--rounds:${recent.length}">
            ${recent.map((round, index) => {
              const score = roundScore(round);
              return `<button type="button" class="chart-bar" data-review="${history.indexOf(round)}" title="${dateFormat.format(round.ended)} · ${score} of ${maxScore}" aria-label="Review ${dateFormat.format(round.ended)}, ${score} of ${maxScore}">
                <span style="--bar:${score / maxScore}"><b>${score}</b></span>
                <small>${rounds.length - recent.length + index + 1}</small>
              </button>`;
            }).join('')}
          </div>
        </div>
      </section>
      <section class="analysis-section region-stats">
        <div class="analysis-heading"><h2>By continent</h2><span>Average found</span></div>
        ${stats.regionStats.map(region => {
          const percentage = Math.round(region.average / region.max * 100);
          return `<div class="region-stat">
            <span>${region.name}</span><span class="region-stat-meter" aria-hidden="true"><i style="--progress:${percentage / 100}"></i></span>
            <strong aria-label="Average ${region.average.toFixed(1)} out of ${region.max}, personal best ${region.best}" title="Best: ${region.best} of ${region.max}">${region.average.toFixed(1)} <span>/ ${region.max}</span></strong>
          </div>`;
        }).join('')}
      </section>
    </div>
    <section class="history-table misses-table">
      <div class="analysis-heading"><h2>${historyQuiz === 'capitals' ? 'Most missed capitals' : 'Most missed countries'}</h2><span>Out of ${rounds.length} ${rounds.length === 1 ? 'round' : 'rounds'}</span></div>
      ${misses.length ? `<table><thead><tr><th scope="col">${showCapitalsColumn ? 'Country & Capital' : 'Country'}</th><th scope="col">Continent</th><th scope="col">Rounds missed</th><th scope="col"><span class="sr-only">Review</span></th></tr></thead>
        <tbody>${misses.map(({ country, count, latest }) => `<tr>
          <th scope="row"><span>${country.name}</span>${showCapitalsColumn ? `<small>${country.capitalLabel}</small>` : ''}</th><td class="miss-region">${regionById.get(country.region).name}</td>
          <td><strong>${count}</strong><span> / ${rounds.length}</span></td>
          <td><button type="button" class="history-review" data-review="${history.findIndex(round => round.id === latest)}" data-locate="${country.code}" aria-label="Locate ${country.name} in the latest round you missed it"><span>Locate</span>${icon('crosshair')}</button></td>
        </tr>`).join('')}</tbody></table>` : '<p class="history-note">You got every answer right in these rounds.</p>'}
      ${stats.missed.length > 8 ? `<button type="button" id="expand-misses" class="text-button miss-expand" aria-expanded="${showAllMisses}">${showAllMisses ? 'Show fewer' : 'Show all ' + stats.missed.length + ' missed'} ${icon('chevron-down')}</button>` : ''}
    </section>
    <div class="history-table"><h2>Completed rounds</h2>
      <table><thead><tr><th scope="col">Round</th><th scope="col">Score</th><th scope="col">Time played</th><th scope="col"><span class="sr-only">Review</span></th></tr></thead>
      <tbody>${rounds.map((round, i) => `<tr>
        <th scope="row"><span>${dateFormat.format(round.ended)}</span><small>${formatDurationLabel(round)}</small></th>
        <td><strong>${stats.scores[i]}</strong><span> / ${maxScore}</span></td><td>${formatTime(roundElapsed(round))}</td>
        <td><button type="button" class="history-review" data-review="${history.indexOf(round)}" aria-label="Review round from ${dateFormat.format(round.ended)}"><span>Review</span>${icon('arrow-right')}</button></td>
      </tr>`).join('')}</tbody></table>
    </div>` }`;
  $('history-quiz').value = historyQuiz;
  $('history-mode').value = historyMode;
}

$('history-content').addEventListener('change', event => {
  if (event.target.id === 'history-quiz') {
    historyQuiz = event.target.value;
    showAllMisses = false;
    renderHistory();
    $('history-quiz')?.focus({ preventScroll: true });
  } else if (event.target.id === 'history-mode') {
    historyMode = event.target.value;
    showAllMisses = false;
    renderHistory();
    $('history-mode')?.focus({ preventScroll: true });
  }
});

$('history-content').addEventListener('click', event => {
  if (event.target.closest('#expand-misses')) {
    showAllMisses = !showAllMisses;
    renderHistory();
    if (showAllMisses) $('expand-misses')?.focus({ preventScroll: true });
    else $('expand-misses')?.focus();
    return;
  }
  const button = event.target.closest('[data-review]');
  if (!button) return;
  review = history[Number(button.dataset.review)];
  fromHistory = true;
  tab = 'missed';
  locateOnReview = button.dataset.locate ?? null;
  openRegions.clear();
  atlas?.reset();
  location.hash = '#quiz';
});

function cleanRoomCode(value) {
  return value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
}

function renderConnection(connection) {
  $('lobby-status').textContent = connection;
  const room = currentRoom();
  if (room) renderCompetitionBand(room);
}

function renderCompetitionBand(room) {
  const quiz = roundQuiz(room);
  const maxScore = roundMaxScore(quiz);
  $('room-code').textContent = room.code;
  $('room-mode-badge').textContent = `${quizMeta[quiz].name} · ${formatTime(room.durationMs ?? defaultDurationSec * 1000)}`;
  $('your-match-score').textContent = room.score ?? room.guesses.length;
  $('your-match-total').textContent = ` / ${maxScore}`;
  $('opponent-match-score').textContent = room.ready ? room.opponentScore : '—';
  $('opponent-match-total').textContent = ` / ${maxScore}`;
  $('leave-room').textContent = room.host ? 'Close room' : 'Leave room';
  $('room-invite').hidden = room.ready;
  const link = new URL(location.href);
  link.hash = '#competitive/' + room.code;
  if (competition.inviteHost) link.host = competition.inviteHost;
  $('invite-link').value = link.href;
  let detail;
  if (!room.ready) detail = 'Waiting for your opponent to join.';
  else if (room.phase === 'lobby') detail = room.host ? 'Both players are ready. Start when you’re set.' : 'Both players are ready. Waiting for the host to start.';
  else if (room.phase === 'finished') detail = 'Match complete. Compare your final scores.';
  else if (room.done) detail = 'You finished. Waiting for your opponent.';
  else if (room.opponentDone) detail = 'Your opponent finished. You can keep guessing.';
  else detail = 'Match in progress';
  const text = competition.connection || detail;
  if ($('room-status').textContent !== text) $('room-status').textContent = text;
}

function updateCompetition(previous, room) {
  if (!roomView()) return;
  if (!previous || !room || room.phase !== previous.phase) {
    roomTarget = null;
    roomPendingCapital = null;
    tab = room?.phase === 'finished' ? 'missed' : 'found';
    list.scrollTop = 0;
    input.value = '';
    openRegions.clear();
    if (room?.phase === 'lobby' || !room) atlas?.reset();
    $('finish-dialog').close();
    $('reset-dialog').close();
    route();
    return;
  }
  renderCompetitionBand(room);
  const prevScore = previous.score ?? previous.guesses.length;
  const nextScore = room.score ?? room.guesses.length;
  if (previous.done !== room.done) {
    renderRound();
  } else if (prevScore !== nextScore) {
    syncTarget();
    renderPromptBar();
    const recent = room.quiz === 'capitals'
      ? room.capitals?.at(-1)
      : (room.capitals?.length > (previous.capitals?.length ?? 0) ? room.capitals.at(-1) : room.guesses.at(-1));
    updateScore(recent);
  }
  if (room.phase === 'lobby') action.disabled = !room.ready;
}

async function matchAction(kind, fields) {
  try {
    await competition.act(kind, fields);
  } catch (error) {
    if (currentRoom()) message(error.message, 'error');
  }
}

async function submitMatchGuess(room, value, submitted, targetCode) {
  input.value = '';
  guessBusy = true;
  let retryInput = true;
  try {
    const { answer } = await competition.act('guess', { value, entered: submitted, started: room.started, targetCode });
    const updated = currentRoom();
    if (updated?.code !== room.code || updated.started !== room.started || updated.phase !== 'playing') return;
    if (answer) {
      const country = byCode.get(answer.code);
      if (answer.kind === 'capital') {
        if (updated.quiz === 'capitals') roomTarget = findNextUnfoundCapital(country.code, 1);
        else roomPendingCapital = updated.guesses.length === countryCount ? findNextPendingCapital(country.code) : null;
        renderPromptBar();
        updateScore(country.code);
        const nextT = currentTarget();
        input.placeholder = nextT ? `Type the capital of ${byCode.get(nextT).name}…` : quizMeta[roundQuiz(updated)].placeholder;
        message(answer.corrected ? `Spelling corrected to ${country.capitalLabel} (${country.name})` : `${country.capitalLabel} — ${country.name}`, 'success', country);
      } else {
        if (updated.quiz === 'both') {
          roomPendingCapital = country.code;
          renderPromptBar();
          updateScore(country.code);
          input.placeholder = `Type the capital of ${country.name}…`;
          message(answer.corrected ? `Spelling corrected to ${country.name} — now type its capital` : `${country.name} found — now type its capital`, 'success', country);
        } else {
          message(answer.corrected ? `Spelling corrected to ${country.name}` : `${country.name} found`, 'success', country);
        }
      }
    }
  } catch {
    const updated = currentRoom();
    if (updated?.code === room.code && updated.started === room.started) {
      if (!input.value) input.value = value;
      message('Could not send that answer. Press Enter to try again.', 'error');
    }
    retryInput = false;
  } finally {
    guessBusy = false;
    const entered = queuedEnter;
    queuedEnter = false;
    if (retryInput && input.value && currentRoom()?.started === room.started) submitGuess(entered);
  }
}

function resetRound(room) {
  if (room) {
    matchAction('reset');
    return;
  }
  active = null;
  review = null;
  fromHistory = false;
  tab = 'found';
  openRegions.clear();
  list.scrollTop = 0;
  input.value = '';
  atlas?.reset();
  persist();
  renderRound();
}

async function enterRoom(kind, code, options = {}) {
  $('host-match').disabled = true;
  $('join-button').disabled = true;
  $('lobby-status').textContent = kind === 'create' ? 'Creating room…' : 'Joining room…';
  try {
    await competition.enter(kind, code, options);
    location.hash = '#competitive/' + competition.room.code;
  } catch (error) {
    $('lobby-status').textContent = error.message;
  } finally {
    $('host-match').disabled = false;
    $('join-button').disabled = false;
  }
}

$('host-timer').addEventListener('change', () => {
  $('host-custom-wrap').hidden = $('host-timer').value !== 'custom';
  if ($('host-timer').value === 'custom') $('host-custom-min').focus();
});

$('host-match').addEventListener('click', () => {
  const quiz = $('host-quiz').value;
  const timerVal = $('host-timer').value;
  const durationSec = timerVal === 'custom'
    ? clampDurationSec((parseInt($('host-custom-min').value, 10) || 15) * 60)
    : clampDurationSec(Number(timerVal));
  enterRoom('create', undefined, { quiz, durationMs: durationSec * 1000 });
});

$('join-code').addEventListener('input', event => { event.target.value = cleanRoomCode(event.target.value); });
$('join-match').addEventListener('submit', event => {
  event.preventDefault();
  const code = cleanRoomCode($('join-code').value);
  if (code.length !== 6) {
    $('lobby-status').textContent = 'Enter the six-character room code.';
    $('join-code').focus();
    return;
  }
  enterRoom('join', code);
});

$('copy-invite').addEventListener('click', async () => {
  const link = $('invite-link');
  try {
    await navigator.clipboard.writeText(link.value);
    $('room-status').textContent = 'Invite copied. Send it to your opponent.';
  } catch {
    link.focus();
    link.select();
    $('room-status').textContent = 'Invite selected. Copy it and send it to your opponent.';
  }
});

$('leave-room').addEventListener('click', async () => {
  try {
    await competition.leave();
  } catch (error) {
    $('lobby-status').textContent = error.message;
  }
  location.hash = '#competitive';
  $('join-code').value = '';
  route();
});

function route() {
  const showingHistory = location.hash === '#history';
  const competitive = roomView();
  const room = currentRoom();
  $('quiz-view').hidden = showingHistory || (competitive && !room);
  $('competitive-view').hidden = !competitive || Boolean(room);
  $('history-view').hidden = !showingHistory;
  $('nav-quiz').setAttribute('aria-current', competitive || showingHistory ? 'false' : 'page');
  $('nav-competitive').setAttribute('aria-current', competitive ? 'page' : 'false');
  $('nav-history').setAttribute('aria-current', showingHistory ? 'page' : 'false');
  $('competition-band').hidden = !room;
  if (showingHistory) renderHistory();
  else if (competitive && !room) {
    const code = location.hash.split('/')[1];
    if (code) $('join-code').value = cleanRoomCode(code);
    renderConnection(competition.connection);
  } else {
    if (room) renderCompetitionBand(room);
    renderRound();
    if (locateOnReview && atlas) {
      atlas.focusCountry(locateOnReview);
      const row = list.querySelector(`[data-country="${locateOnReview}"]`);
      if (row) list.scrollTop = row.offsetTop - list.offsetTop;
      locateOnReview = null;
    }
  }
}

window.addEventListener('hashchange', () => {
  if (roomView() || !$('nav-competitive').matches('[aria-current="false"]')) {
    tab = showingReview() ? 'missed' : 'found';
    openRegions.clear();
    input.value = '';
    atlas?.reset();
  }
  route();
  window.scrollTo(0, 0);
});

window.addEventListener('storage', event => {
  if (event.key !== storageKey) return;
  ({ active, history, quiz: preferredQuiz, mode: preferredMode, durationSec: preferredDurationSec, customTimer: useCustomTimer } = restore());
  if (!review || !fromHistory) {
    review = null;
    input.value = '';
  }
  if (!checkTimer() && !roomView()) route();
});

setInterval(() => {
  checkTimer();
  updateClock();
}, 250);

route();
checkTimer();
competition.poll();

async function loadMap() {
  const loader = $('map-load');
  loader.textContent = 'Loading the map…';
  try {
    const response = await fetch(import.meta.env.BASE_URL + 'data/atlas.json');
    if (!response.ok) throw new Error('Map request failed');
    atlas = createAtlas(
      $('atlas'),
      { region: $('map-region'), in: $('zoom-in'), out: $('zoom-out'), reset: $('map-reset') },
      await response.json(),
      {
        onSelect: code => {
          if (isPaused()) return false;
          const { quiz, guesses, capitals } = currentState();
          if (!showingReview() && (quiz === 'capitals' || (quiz === 'both' && guesses.has(code) && !capitals.has(code)))) {
            selectTargetCountry(code);
          }
          return true;
        },
      },
    );
    const { quiz, completed, partial } = currentState();
    atlas.update(completed, showingReview(), null, { partial, target: currentTarget(), quiz });
    if (locateOnReview) {
      atlas.focusCountry(locateOnReview);
      locateOnReview = null;
    }
    loader.hidden = true;
  } catch {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'secondary-button';
    retry.textContent = 'Retry loading the map';
    retry.addEventListener('click', loadMap, { once: true });
    loader.replaceChildren(retry);
  }
}
loadMap();
