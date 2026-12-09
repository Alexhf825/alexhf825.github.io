const Cube = (() => {
  const faces = {
    R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1],
  };
  const palette = { U: '#ffd84d', D: '#fafaf7', F: '#ef8d3e', R: '#388fdb', B: '#df5250', L: '#45a565' };
  const key = vector => vector.join(',');
  const normal = (axis, side) => [0, 1, 2].map(i => i === axis ? side : 0);

  function solved() {
    const pieces = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      const position = [x, y, z];
      if (!position.some(Boolean)) continue;
      const stickers = Object.entries(faces).filter(([, [axis, side]]) => position[axis] === side)
        .map(([face, [axis, side]]) => ({ face, normal: normal(axis, side) }));
      pieces.push({ id: key(position), position, stickers });
    }
    return pieces;
  }

  function rotate(v, axis, angle) {
    const a = (axis + 1) % 3;
    const b = (axis + 2) % 3;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const out = [...v];
    out[a] = v[a] * c - v[b] * s;
    out[b] = v[a] * s + v[b] * c;
    return out;
  }

  function turn(move) {
    const [axis, side] = faces[move[0]];
    const amount = move.endsWith('2') ? 2 : move.endsWith("'") ? -1 : 1;
    return { axis, side, angle: -side * amount * Math.PI / 2 };
  }

  function apply(pieces, move) {
    const { axis, side, angle } = turn(move);
    const snap = v => rotate(v, axis, angle).map(Math.round);
    return pieces.map(piece => piece.position[axis] !== side ? piece : {
      ...piece,
      position: snap(piece.position),
      stickers: piece.stickers.map(sticker => ({ ...sticker, normal: snap(sticker.normal) })),
    });
  }

  function inverse(moves) {
    return [...moves].reverse().map(move => move.endsWith('2') ? move : move.endsWith("'") ? move[0] : `${move}'`);
  }

  const sequence = (pieces, moves) => moves.reduce(apply, pieces);
  const moves = notation => notation.trim().split(/\s+/).filter(Boolean);

  function fromRestore(paletteOverride, setup, stages, labels, extraScramble = []) {
    const target = sequence(solved(), extraScramble);
    const allMoves = stages.flatMap(stage => stage.moves);
    return { palette: { ...palette, ...paletteOverride }, start: sequence(target, inverse(allMoves)), setup, stages, labels };
  }

  return { faces, palette, key, normal, solved, rotate, turn, apply, inverse, sequence, moves, fromRestore };
})();
