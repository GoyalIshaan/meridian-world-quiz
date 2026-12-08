import { byCode, countries, regions } from './countries.js';

export function roundQuiz(round) {
  return round?.quiz === 'capitals' || round?.quiz === 'both' ? round.quiz : 'countries';
}

export function roundMaxScore(quiz) {
  return quiz === 'both' ? countries.length * 2 : countries.length;
}

export function roundElapsed(round, now = Date.now()) {
  if (!round) return 0;
  if (typeof round.elapsed === 'number') return Math.max(0, round.elapsed);
  const end = round.ended ?? round.pausedAt ?? now;
  return Math.max(0, end - round.started - (round.pausedMs ?? 0));
}

export function roundScore(round) {
  const quiz = roundQuiz(round);
  const guesses = new Set((round?.guesses ?? []).filter(code => byCode.has(code)));
  const capitals = new Set((round?.capitals ?? []).filter(code => byCode.has(code)));
  if (quiz === 'capitals') return capitals.size;
  if (quiz === 'both') return guesses.size + capitals.size;
  return guesses.size;
}

export function summarize(rounds, quiz = 'countries') {
  const maxScore = roundMaxScore(quiz);
  const results = rounds.map(round => ({
    round,
    guesses: new Set((round.guesses ?? []).filter(code => byCode.has(code))),
    capitals: new Set((round.capitals ?? []).filter(code => byCode.has(code))),
  }));
  const scores = results.map(({ guesses, capitals }) =>
    quiz === 'capitals' ? capitals.size : quiz === 'both' ? guesses.size + capitals.size : guesses.size);
  const count = scores.length;
  const totalScore = scores.reduce((sum, score) => sum + score, 0);
  const minutes = rounds.reduce((sum, round) => sum + roundElapsed(round) / 60000, 0);

  const regionStats = regions.map(region => {
    const max = quiz === 'both' ? region.codes.length * 2 : region.codes.length;
    const totals = results.map(({ guesses, capitals }) => {
      if (quiz === 'capitals') return region.codes.filter(code => capitals.has(code)).length;
      if (quiz === 'both') {
        return region.codes.reduce((sum, code) => sum + Number(guesses.has(code)) + Number(capitals.has(code)), 0);
      }
      return region.codes.filter(code => guesses.has(code)).length;
    });
    return {
      ...region,
      max,
      average: count ? totals.reduce((sum, value) => sum + value, 0) / count : 0,
      best: Math.max(0, ...totals),
    };
  });
  const missed = countries.map(country => {
    const missing = results.filter(({ guesses, capitals }) => {
      if (quiz === 'capitals') return !capitals.has(country.code);
      if (quiz === 'both') return !guesses.has(country.code) || !capitals.has(country.code);
      return !guesses.has(country.code);
    });
    return { country, count: missing.length, latest: missing[0]?.round.id };
  }).filter(item => item.count).sort((a, b) => b.count - a.count || a.country.name.localeCompare(b.country.name, 'en'));

  return {
    maxScore,
    scores,
    best: Math.max(0, ...scores),
    average: count ? totalScore / count : 0,
    pace: minutes ? totalScore / minutes : 0,
    completed: scores.filter(score => score === maxScore).length,
    regionStats,
    missed,
  };
}
