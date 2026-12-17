import { randomUUID } from "node:crypto";

const phases = new Map([
  ["word", player => player.finished],
  ["compare", player => player.finishedCompare],
  ["next", player => player.nextRound],
]);

export function getProgress(game, phase) {
  const players = Object.values(game.players);
  const waiting = players.filter(phases.get(phase));
  const pendingNames = players.filter(player => !phases.get(phase)(player)).map(player => player.name);
  const scores = waiting.map(player => ({
    name: player.name,
    seat: players.indexOf(player),
    score: game.miniGames.get(phase + player.id)?.score ?? 0,
  })).sort((a, b) => b.score - a.score);
  return {
    phase, scores, pendingNames,
    numPlayers: players.length,
    numFinished: waiting.length,
    ready: pendingNames.length === 0,
  };
}

function puzzle(score) {
  const size = score < 3 ? 3 : score < 7 ? 4 : 5;
  const pairs = score < 3 ? ["AX", "KT", "LF", "HV"] : ["EF", "PR", "OQ", "CG", "HN", "BD"];
  const pair = pairs[Math.floor(Math.random() * pairs.length)];
  const target = Math.floor(Math.random() * size * size);
  const common = Math.floor(Math.random() * 2);
  const tiles = Array.from({ length: size * size }, (_, i) => ({
    letter: pair[i === target ? 1 - common : common],
    angle: score < 10 ? 0 : (Math.floor(Math.random() * 3) - 1) * 25,
  }));
  return { target, board: { id: randomUUID(), tiles, size } };
}

export function playWaitingGame(game, phase, playerId, move) {
  const eligible = phases.get(phase);
  const players = Object.values(game.players);
  const seat = players.findIndex(player => player.id === playerId);
  if (!eligible || seat < 0 || !eligible(players[seat]) || players.every(eligible)) return null;

  const key = phase + playerId;
  let state = game.miniGames.get(key);
  if (!state) {
    state = { score: 0, ...puzzle(0) };
    game.miniGames.set(key, state);
  }
  // An empty request resumes a puzzle. Repeated taps on an old board never count twice.
  let correct = null;
  if (move?.id === state.board.id && Number.isInteger(move.index) &&
      move.index >= 0 && move.index < state.board.tiles.length) {
    correct = move.index === state.target;
    state.score = correct ? state.score + 1 : 0;
    Object.assign(state, puzzle(state.score));
  }
  return { seat, correct, score: state.score, streak: state.score, board: state.board };
}
