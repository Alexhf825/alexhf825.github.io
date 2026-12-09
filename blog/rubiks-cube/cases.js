const cubeExamples = (() => {
  const { fromRestore, inverse, moves, sequence, solved } = Cube;
  const stage = (name, notation, explanation) => ({ name, moves: moves(notation), explanation });
  const stagesFor = (setup, turn, close, text) => [
    stage('准备 P', setup, text[0]),
    stage('替换 T', turn, text[1]),
    { name: '撤销 P⁻¹', moves: inverse(moves(setup)), explanation: text[2] },
    ...(close ? [stage('对齐顶层', close, text[3])] : []),
  ];
  const phaseMoves = phase => phase.stages.flatMap(part => part.moves);
  const pieceAt = (state, slot) => state.find(piece => Cube.key(piece.position) === slot).id;
  // Map canonical coordinates into the viewing axes used by the original figures.
  const crossView = [-1, -3, -2];
  const cornerView = [-3, 1, -2];
  const middleView = [3, 2, -1];
  const sideFaces = 'RFLB';
  const rotateMoves = (turns, rotation) => turns.map(move => {
    const side = sideFaces.indexOf(move[0]);
    return side < 0 ? move : sideFaces[(side + rotation) % 4] + move.slice(1);
  });
  const insertions = (setup, replacement, rotations, piece, explanation) => {
    const preparation = moves(setup);
    const insertion = [...preparation, ...moves(replacement), ...inverse(preparation)];
    return rotations.map((rotation, i) => ({
      name: `第 ${i + 1} 个${piece}`,
      moves: rotateMoves(insertion, rotation),
      explanation,
    }));
  };

  const phases = [
    {
      id: 'cross', orientation: crossView,
      stages: [
        stage('准备 P₁', 'L', '先转画面右层，观察 A 和 A′ 分别位于哪条棱。'),
        stage('准备 P₂', "D'", '把已归位的白色棱块 B 移出准备进行替换的那一层。'),
        stage('替换 T', 'B', '转画面顶层，让 A 接替 A′ 的槽位。B 留在侧面。'),
        stage('撤销 P₂⁻¹', 'D', '先撤销第二个准备动作。B 回到原位，A 沿着 A′ 的路线返回。'),
        stage('撤销 P₁⁻¹', "L'", '再撤销第一个准备动作。两步撤销完成后，B 回到原位，A 沿着 A′ 的路线返回。第四个白色棱块归位，底层十字完成。'),
      ],
      labels: start => ({ '-1,-1,0': 'A', [pieceAt(start, '-1,-1,0')]: 'A′', '0,-1,-1': 'B' }),
    },
    {
      id: 'corners-start', orientation: cornerView,
      stages: insertions("R U R'", 'U', [0, 1, 2], '角块', '用同样的准备、替换和撤销，将一个白色角块送回原位。每组结束时，白色十字保持完整。'),
    },
    {
      id: 'corner-twist', orientation: cornerView,
      stages: [
        stage('把角块移开', 'U B', '先转画面后层，将 A 送到左后上角，接着转画面右层，让开旁边的方块。'),
        stage('换一个朝向', "U' U' B'", 'A 回到右后上角，白色贴纸由朝后改为朝上。已复原的白色棱块和角块回到了原位。'),
      ],
      labels: () => ({ '1,-1,-1': 'A' }),
    },
    {
      id: 'corner-insert', orientation: cornerView,
      stages: stagesFor("R'", "U'", '', [
        '把目标槽位带到能与 A 一同转动的那一层。',
        '转动这一层，把 A 换入目标槽位。',
        '撤销准备动作，A 随目标槽位回到底层。现在白色底层及四个侧面的底边都已对齐。',
      ]),
      labels: () => ({ '1,-1,-1': 'A' }),
    },
    {
      id: 'middle-start', orientation: middleView,
      stages: insertions("L' F' D F", 'U', [1, 2, 3], '棱块', '用顶层的黄色角块为底层角块让出位置，再替换、撤销。每组结束时就多复原一个中层棱块。'),
    },
    {
      id: 'middle', orientation: middleView, allowPieceFocus: false,
      stages: [
        stage('把 A 与 B 放在顶层', "L'", 'B 被带到顶层，底层的 C 也一起被带上来。此刻转顶层会碰到 C。'),
        stage('用 D 保护 C', "F' D F", '先把 C 暂时放下去，再把黄色角块 D 送到顶层接替它。现在 C 在 T 的作用范围之外。'),
        stage('替换 T', 'U', 'A 进入 B 在顶层占据的槽位。D 随顶层轮换，C 留在原处。'),
        stage('撤销 P⁻¹', "F' D' F L", '逐步撤销四个准备动作，A 填上中层的空位，C 回到原位。前两层现在都已对齐。'),
      ],
      labels: start => ({ '-1,0,1': 'A', [pieceAt(start, '-1,0,1')]: 'B', '-1,-1,1': 'C', [pieceAt(start, '-1,1,-1')]: 'D' }),
    },
    {
      id: 'top-edges',
      note: '原图将准备步骤记作 P。这里展开一组满足图示棱块顺序和朝向条件的转法。',
      stages: stagesFor("U2 R2 D B2 D' L2 B2 L2 D' B2 R2 U' L' R' F' L' R U'", 'U', 'U2', [
        '先用 P 让顶层棱块按 R → O → G → B → R 的顺序排列。R 接替 O 时，R 的黄色贴纸也要接到 O 的黄色贴纸所在的位置。',
        '顶层顺转一格，四条带标记的棱块沿图示顺序轮换。',
        '撤销 P。前两层恢复，顶层棱块的朝向和相对顺序都已正确。',
        '将顶层转半圈，四条棱块和四个侧面的中心颜色对齐。',
      ]),
      labels: () => ({ '0,1,-1': 'R', '0,1,1': 'O', '-1,1,0': 'G', '1,1,0': 'B' }),
    },
    {
      id: 'top-corners', allowPieceFocus: false,
      note: '原图将准备步骤记作 P。这里展开一组满足图示角块轮换条件的转法。',
      stages: stagesFor("D' L2 U L2 F2 D2 B2 U B2 D' R2 U R2 U L' U L F2 R U R' U'", "U'", 'U', [
        '按 A → B → D → C 的轮换顺序摆放四个角块，同时为它们对齐贴纸的朝向。顶层棱块在 P 前后仍处在原来的位置。',
        '顶层逆转一次。A 接替 B，B 接替 D，D 接替 C，C 接替 A；棱块也跟着整齐地转了一格。',
        '倒着执行 P。角块的黄色贴纸朝上，其他颜色也已经对齐，只差整层的最后一转。',
        '把顶层顺转一格，刚刚随 T 移动的棱块和角块一起归位。',
      ]),
      labels: () => ({ '1,1,1': 'A', '-1,1,-1': 'B', '-1,1,1': 'C', '1,1,-1': 'D' }),
    },
  ];

  // Reverse the remaining moves to reconstruct the state just before the last white edge.
  let state = sequence(solved(), inverse(phases.flatMap(phaseMoves)));
  const history = phases.map(phase => {
    const start = state;
    state = sequence(start, phaseMoves(phase));
    return { ...phase, start, palette: Cube.palette, labels: phase.labels?.(start) ?? {} };
  });
  return [
    {
      id: 'turn',
      ...fromRestore({}, '', [
        stage('', 'U', '从上方看，将顶层顺时针转四分之一圈。棱块 A 移到 B 原来的槽位。'),
        stage('', "U'", '反向转回同一层，方块各自回到起点。'),
      ], { '1,1,0': 'A', '0,1,1': 'B' }),
    },
    ...history,
  ];
})();
