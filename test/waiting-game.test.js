import test from "node:test";
import assert from "node:assert/strict";
import { getProgress, playWaitingGame } from "../waiting-game.js";

test("Only waiting players compete, with separate scores for each phase", () => {
  const players = { a: { id: "a", name: "Anna" }, b: { id: "b", name: "Ben" }, c: { id: "c", name: "Cleo" } };
  const game = { players, miniGames: new Map() };
  for (const [phase, flag] of [["word", "finished"], ["compare", "finishedCompare"], ["next", "nextRound"]]) {
    const play = move => playWaitingGame(game, phase, "b", move);
    assert.equal(play(), null);
    players.a[flag] = players.b[flag] = true;
    let turn = play();
    assert.equal(turn.score, 0);
    for (let i = 0; i <= 12; i++) {
      const { id, tiles, size } = turn.board;
      assert.equal(tiles.length, size ** 2);
      const unique = tiles.filter(tile => tiles.filter(t => t.letter === tile.letter).length === 1);
      assert.equal(unique.length, 1);
      const target = tiles.indexOf(unique[0]);
      const move = { id, index: i === 12 ? (target + 1) % tiles.length : target };
      turn = play(move);
      assert.equal(turn.score, i === 12 ? 0 : i + 1);
      assert.equal(turn.streak, turn.score);
      if (i === 11) assert.equal(getProgress(game, phase).scores[0].score, 12);
      assert.equal(play(move).board.id, turn.board.id);
    }
    const progress = getProgress(game, phase);
    assert.deepEqual(progress.scores.map(row => [row.name, row.score]), [["Anna", 0], ["Ben", 0]]);
    assert.deepEqual(progress.pendingNames, ["Cleo"]);
    players.c[flag] = true;
    assert.equal(play(), null);
    assert.equal(getProgress(game, phase).ready, true);
  }
});
