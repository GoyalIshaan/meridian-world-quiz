import { randomBytes, randomInt } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { byCode, countries, matchAnswer, matchCapital } from '../src/countries.js';

const defaultDuration = 15 * 60 * 1000;
const minDuration = 30 * 1000;
const maxDuration = 180 * 60 * 1000;
const validQuizzes = new Set(['countries', 'capitals', 'both']);
const idleLimit = 2 * 60 * 60 * 1000;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomPattern = /^[A-HJ-NP-Z2-9]{6}$/;

function shuffleCodes() {
  const list = countries.map(country => country.code);
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function sanitizeDuration(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return defaultDuration;
  return Math.max(minDuration, Math.min(maxDuration, Math.round(num)));
}

function sanitizeQuiz(value) {
  return validQuizzes.has(value) ? value : 'countries';
}

function playerScore(player, quiz) {
  if (quiz === 'capitals') return player.capitals.size;
  if (quiz === 'both') return player.guesses.size + player.capitals.size;
  return player.guesses.size;
}

function maxScoreFor(quiz) {
  return quiz === 'both' ? countries.length * 2 : countries.length;
}

class RoomError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

async function readRequest(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') throw new RoomError('Expected a JSON request.');
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1024) throw new RoomError('Request is too large.', 413);
  }
  try {
    const data = JSON.parse(body);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {
    // Report malformed requests consistently.
  }
  throw new RoomError('Invalid room request.');
}

function makePlayer() {
  return { token: randomBytes(24).toString('hex'), guesses: new Set(), capitals: new Set(), done: false };
}

function inviteHost(request) {
  const address = request.socket.localAddress?.replace(/^::ffff:/, '');
  if (address && !['127.0.0.1', '::1'].includes(address)) return null;
  const interfaces = networkInterfaces();
  const addresses = [...(interfaces.en0 ?? []), ...Object.values(interfaces).flat()];
  const lan = addresses.find(entry => entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.'));
  return lan ? `${lan.address}:${request.socket.localPort}` : null;
}

function reset(room) {
  room.phase = 'lobby';
  room.started = null;
  room.deadline = null;
  room.ended = null;
  room.order = room.quiz === 'capitals' ? shuffleCodes() : [];
  for (const player of room.players) {
    player.guesses.clear();
    player.capitals.clear();
    player.done = false;
  }
}

function finish(room, time) {
  room.phase = 'finished';
  room.ended = time;
}

function snapshot(room, player, now) {
  const opponent = room.players.find(other => other !== player);
  return {
    code: room.code,
    quiz: room.quiz,
    durationMs: room.durationMs,
    order: room.order,
    phase: room.phase,
    revision: room.revision,
    host: room.players[0] === player,
    ready: Boolean(opponent),
    started: room.started,
    deadline: room.deadline,
    ended: room.ended,
    serverTime: now,
    guesses: [...player.guesses],
    capitals: [...player.capitals],
    score: playerScore(player, room.quiz),
    done: player.done,
    opponentScore: opponent ? playerScore(opponent, room.quiz) : 0,
    opponentDone: opponent?.done ?? false,
  };
}

export function competitionMiddleware() {
  const rooms = new Map();

  return async (request, response, next) => {
    if (request.url?.split('?')[0] !== '/api/competition') return next();
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      if (request.method !== 'POST') throw new RoomError('Use POST for room requests.', 405);
      const result = handle(await readRequest(request), request);
      response.end(JSON.stringify(result));
    } catch (error) {
      response.statusCode = error instanceof RoomError ? error.status : 500;
      response.end(JSON.stringify({ error: error instanceof RoomError ? error.message : 'The room server had a problem.' }));
    }
  };

  function handle(data, request) {
    const now = Date.now();
    const { action, code, token } = data;
    for (const [key, room] of rooms) {
      if (now - room.updated > idleLimit) rooms.delete(key);
    }

    if (action === 'create') {
      if (rooms.size >= 64) throw new RoomError('Too many rooms are open. Try again later.', 503);
      let code;
      do {
        code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
      } while (rooms.has(code));
      const player = makePlayer();
      const quiz = sanitizeQuiz(data.quiz);
      const durationMs = sanitizeDuration(data.durationMs);
      const room = { code, quiz, durationMs, order: [], players: [player], updated: now, revision: 0 };
      reset(room);
      rooms.set(code, room);
      return { token: player.token, inviteHost: inviteHost(request), room: snapshot(room, player, now) };
    }

    const room = typeof code === 'string' && roomPattern.test(code) ? rooms.get(code) : null;
    if (!room) throw new RoomError('Room not found. Check the code or create a new room.', 404);

    if (action === 'join') {
      if (room.players.length === 2) throw new RoomError('This room already has two players.', 409);
      const player = makePlayer();
      room.players.push(player);
      room.updated = now;
      room.revision++;
      return { token: player.token, room: snapshot(room, player, now) };
    }

    const player = room.players.find(candidate => candidate.token === token);
    if (!player) throw new RoomError('You’re no longer in this room.', 403);
    room.updated = now;
    if (room.phase === 'playing' && now >= room.deadline) {
      finish(room, room.deadline);
      room.revision++;
    }

    let answer;
    switch (action) {
      case 'poll':
        break;
      case 'start':
        if (room.players[0] !== player || room.players.length !== 2 || room.phase !== 'lobby') {
          throw new RoomError('The host can start once both players have joined.', 409);
        }
        room.phase = 'playing';
        room.started = now;
        room.deadline = now + room.durationMs;
        room.revision++;
        break;
      case 'guess': {
        if (room.phase !== 'playing' || player.done) break;
        const { value, entered, started, targetCode } = data;
        if (started !== room.started || typeof value !== 'string' || value.length > 70) break;
        const isCapitalGuess = room.quiz === 'capitals' || (room.quiz === 'both' && typeof targetCode === 'string' && targetCode);
        if (isCapitalGuess) {
          if (typeof targetCode !== 'string' || !byCode.has(targetCode)) break;
          if (room.quiz === 'both' && !player.guesses.has(targetCode)) break;
          if (player.capitals.has(targetCode)) break;
          const { country, corrected } = matchCapital(value, entered === true, targetCode);
          if (!country) break;
          player.capitals.add(country.code);
          answer = { code: country.code, kind: 'capital', corrected };
        } else {
          const { country, corrected } = matchAnswer(value, entered === true, player.guesses);
          if (!country || player.guesses.has(country.code)) break;
          player.guesses.add(country.code);
          answer = { code: country.code, kind: 'country', corrected };
        }
        if (playerScore(player, room.quiz) === maxScoreFor(room.quiz)) finish(room, now);
        room.revision++;
        break;
      }
      case 'done':
        if (room.phase !== 'playing' || room.started !== data.started || player.done) break;
        player.done = true;
        if (room.players.every(other => other.done)) finish(room, now);
        room.revision++;
        break;
      case 'reset':
        if (room.players[0] !== player) throw new RoomError('Only the host can reset the match.', 403);
        reset(room);
        room.revision++;
        break;
      case 'leave':
        if (room.players[0] === player) rooms.delete(code);
        else {
          room.players.splice(1, 1);
          reset(room);
          room.revision++;
        }
        return {};
      default:
        throw new RoomError('Unknown room action.');
    }
    return { room: snapshot(room, player, now), answer };
  }
}
