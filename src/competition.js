const sessionKey = 'meridian.competition.v1';

function restoreSession() {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey));
  } catch {
    return null;
  }
}

async function send(data) {
  const response = await fetch('/api/competition', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('Competitive mode needs the Meridian server. Start it with npm run host.');
  }
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error);
    error.status = response.status;
    throw error;
  }
  return result;
}

export function createCompetition({ onUpdate, onConnection }) {
  let session = restoreSession();
  let room = null;
  let clockOffset = 0;
  let polling = false;
  let connection = '';

  function setConnection(message) {
    if (connection === message) return;
    connection = message;
    onConnection(message);
  }

  function saveSession(next) {
    session = next;
    try {
      if (next) sessionStorage.setItem(sessionKey, JSON.stringify(next));
      else sessionStorage.removeItem(sessionKey);
    } catch {
      // The current tab can still play if browser storage is unavailable.
    }
  }

  function update(next, requested) {
    if (!next || (room && next.revision < room.revision)) return;
    const previous = room;
    if (!previous || next.serverTime >= previous.serverTime) {
      clockOffset = next.serverTime - (requested + Date.now()) / 2;
      room = next;
    }
    if (!previous || room.revision !== previous.revision) onUpdate(previous, room);
  }

  function clear() {
    const previous = room;
    room = null;
    saveSession(null);
    if (previous) onUpdate(previous, room);
  }

  async function enter(action, code, options = {}) {
    const requested = Date.now();
    const data = await send({ action, code, ...options });
    room = null;
    saveSession({ code: data.room.code, token: data.token, inviteHost: data.inviteHost });
    setConnection('');
    update(data.room, requested);
  }

  async function act(action, fields = {}) {
    const current = session;
    if (!current) return {};
    const requested = Date.now();
    try {
      const data = await send({ action, code: current.code, token: current.token, ...fields });
      if (current !== session) return {};
      setConnection('');
      update(data.room, requested);
      return data;
    } catch (error) {
      if (current === session && (error.status === 403 || error.status === 404)) {
        clear();
        setConnection(error.message);
      }
      throw error;
    }
  }

  async function poll() {
    if ((!session && !room) || polling) return;
    polling = true;
    try {
      await act('poll');
    } catch (error) {
      if (session) setConnection('Reconnecting to the host’s Mac…');
    } finally {
      polling = false;
    }
  }

  async function leave() {
    try {
      await act('leave');
    } finally {
      clear();
      setConnection('');
    }
  }

  setInterval(poll, 850);
  return {
    enter, act, leave, poll,
    get room() { return room; },
    get inviteHost() { return session?.inviteHost; },
    get connection() { return connection; },
    timeLeft: () => room?.deadline ? Math.max(0, room.deadline - (Date.now() + clockOffset)) : (room?.durationMs ?? 15 * 60 * 1000),
  };
}
