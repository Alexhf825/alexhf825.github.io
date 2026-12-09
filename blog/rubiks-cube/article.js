(() => {
  const examples = Object.fromEntries(cubeExamples.map(example => [example.id, example]));
  const actions = example => example.stages.flatMap(stage => stage.moves);
  const stateAt = (example, offset) => Cube.sequence(example.start, actions(example).slice(0, offset));

  function replay(id, first = 0, last = actions(examples[id]).length, options = {}) {
    const example = examples[id];
    let cursor = 0;
    const stages = [];
    for (const stage of example.stages) {
      const end = cursor + stage.moves.length;
      const from = Math.max(first, cursor);
      const to = Math.min(last, end);
      if (to > from) stages.push({ ...stage, moves: stage.moves.slice(from - cursor, to - cursor) });
      cursor = end;
    }
    return { ...example, start: stateAt(example, first), stages,
      highlightYellowCorners: id === 'middle', note: '', ...options };
  }

  const still = (id, at = 0, options) => replay(id, at, at, options);
  const fromPreset = data => ({ palette: Cube.palette, labels: {}, stages: [], ...data });
  const cross = examples.cross;
  const corner = examples['corner-insert'];
  const top = { yaw: 0, pitch: 1.52 };
  const edgeCycle = ['0,1,-1', '0,1,1', '-1,1,0', '1,1,0'];
  const cornerCycle = ['1,1,1', '-1,1,-1', '1,1,-1', '-1,1,1'];
  const topEdgeFocusPieces = examples['top-edges'].start
    .filter(piece => !cornerCycle.includes(piece.id)).map(piece => piece.id);
  const whiteCenter = '0,-1,0';
  const yellowCenter = '0,1,0';
  const whiteCross = [whiteCenter, '-1,-1,0', '0,-1,-1', '1,-1,0', '0,-1,1'];
  const whitePieces = corner.start.filter(piece => piece.stickers.some(sticker => sticker.face === 'D'))
    .map(piece => piece.id);
  const shownTogether = ['-1,0,-1', '0,-1,-1', '1,0,-1', '0,1,-1'].map(position =>
    stateAt(cross, 2).find(piece => Cube.key(piece.position) === position).id);
  const sideInsertion = Cube.moves("B U B'");
  const sideInsertionStart = Cube.sequence(stateAt(corner, actions(corner).length), Cube.inverse(sideInsertion));
  const firstCornerTurn = examples['top-corners'].stages[0].moves.length;
  const beforeLastTurn = actions(examples['top-corners']).length - 1;

  const figures = {
    0: [fromPreset({ id: 'start', title: '从打乱到复原', ...Cube.fromRestore({}, '', [{
      name: '从打乱到复原', moves: Cube.moves("R U' F2 D L' B"), explanation: '观察固定的中心颜色，以及棱块和角块怎样回到各自的位置。',
    }], {}) })],
    1: [replay('turn')],
    3: [replay('cross', 0, undefined, { focusPieces: whiteCross })],
    4: [replay('cross', 2, 3, { focusPieces: whiteCross, note: '回看图 3 的替换步骤。' })],
    5: [replay('cross', 0, 2, { trace: shownTogether, followTrace: true,
      note: '箭头按轮换顺序连接四个棱块，随准备动作一起移动。',
      labels: Object.fromEntries(shownTogether.map((id, i) => [id, String(i + 1)])) })],
    'corner-insert-side': [fromPreset({
      orientation: corner.orientation, labels: corner.labels, focusPieces: whitePieces,
      start: sideInsertionStart,
      stages: corner.stages.map((stage, i) => ({ ...stage, moves: [sideInsertion[i]] })),
    })],
    'corner-insert': [replay('corner-insert', 0, undefined, { focusPieces: whitePieces })],
    7: [replay('corner-twist', 0, undefined, { focusPieces: whitePieces })],
    8: [still('middle')],
    9: [replay('middle', 0, 1)],
    10: [replay('middle', 1, 4)],
    11: [
      replay('middle', 4, undefined, { id: 'continue', title: '接着图 11' }),
      replay('middle', 0, undefined, { id: 'full', title: '回看全过程' }),
    ],
    12: [
      replay('cross', 0, 5, { id: 'white', title: 'i. 白色朝前', focusPieces: whiteCross,
        note: '回看图 3 的底层十字。' }),
      fromPreset({ id: 'green', title: 'ii. 绿色朝前', start: cross.start, orientation: cross.orientation, labels: cross.labels,
        focusPieces: whiteCross,
        note: '对照图 3 的另一种转法。从同一状态出发，让 A 的绿色贴纸到达白色中心所在的面。', stages: [
          { name: '转动黄色面', moves: Cube.moves("U'"), explanation: '将黄色中心所在的面转四分之一圈，把 A 移到黄绿棱槽。' },
          { name: '转动绿色面', moves: Cube.moves('L2'), explanation: '将绿色中心所在的面转 180°。A 进入白绿棱槽，绿色贴纸与白色中心同面。' },
        ] }),
    ],
    13: [still('top-edges', 0, { focusPieces: [yellowCenter] })],
    14: [
      still('top-edges', 0, { id: 'before', title: 'i. 当前棱块相对位置', view: top, trace: edgeCycle, focusPieces: topEdgeFocusPieces }),
      still('top-edges', actions(examples['top-edges']).length, { id: 'after', title: 'ii. 复原态棱块相对位置', view: top,
        focusPieces: topEdgeFocusPieces, note: '对照图 16 完成后的顶层棱块。' }),
    ],
    15: [replay('top-edges', 0, undefined, { focusPieces: topEdgeFocusPieces, note: examples['top-edges'].note })],
    16: [
      still('top-corners', 0, { id: 'start', title: '起始状态' }),
      still('top-corners', beforeLastTurn, {
        id: 'goal', title: '目标 iii',
        start: Cube.sequence(Cube.solved(), Cube.inverse(examples['top-corners'].stages.at(-1).moves)),
      }),
    ],
    17: [replay('top-corners', 0, beforeLastTurn, { note: examples['top-corners'].note })],
    'corner-turn': [replay('top-corners', firstCornerTurn, firstCornerTurn + 1, {
      view: top, trace: cornerCycle, note: '从准备完成的状态 ii 出发，沿箭头转动一次顶层。',
    })],
    18: [replay('top-corners', beforeLastTurn)],
  };

  function mountCornerComparison(figure, [before, after], [inspectBefore, inspectAfter]) {
    const colorNames = { F: '橙', R: '蓝', U: '黄', B: '红', L: '绿' };
    const steps = cornerCycle.map(id => {
      const arriving = after.start.find(piece => piece.id === id);
      const departing = before.start.find(piece => Cube.key(piece.position) === Cube.key(arriving.position));
      const matches = new Map(arriving.stickers.map(sticker => {
        const previous = departing.stickers.find(mark => Cube.key(mark.normal) === Cube.key(sticker.normal));
        return [sticker.face, previous.face];
      }));
      return { arriving, departing, matches };
    });

    const table = figure.querySelector('.corner-color-cycle');
    const rows = ['F', 'R', 'U'].map(initial => {
      const colors = [initial];
      for (const step of steps) colors.push(step.matches.get(colors.at(-1)));
      return colors;
    });
    const headers = [...steps.map(step => before.labels[step.arriving.id]), before.labels[steps[0].arriving.id]];
    const header = table.createTHead().insertRow();
    for (const label of headers) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      header.append(th);
    }
    const body = table.createTBody();
    for (const colors of rows) {
      const row = body.insertRow();
      for (const color of colors) {
        const cell = row.insertCell();
        cell.style.setProperty('--sticker', before.palette[color]);
        cell.textContent = colorNames[color];
      }
    }

    const navigation = figure.querySelector('[data-corner-steps]');
    const explanation = figure.querySelector('[data-corner-match]');
    const buttons = steps.map(({ arriving, departing }, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = before.labels[arriving.id] + ' → ' + before.labels[departing.id];
      button.addEventListener('click', () => select(index));
      navigation.append(button);
      return button;
    });

    function select(index) {
      const { arriving, departing, matches } = steps[index];
      inspectBefore(departing.id);
      inspectAfter(arriving.id);
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      for (const row of table.rows) {
        [...row.cells].forEach((cell, i) => cell.classList.toggle('current-color-match', i === index || i === index + 1));
      }
      const pairs = rows.map(colors => colorNames[colors[index]] + '接' + colorNames[matches.get(colors[index])]);
      explanation.textContent = before.labels[arriving.id] + ' 接替 ' + before.labels[departing.id] + '。'
        + pairs.join('，') + '。';
    }

    select(0);
  }

  function mount(figure) {
    const mountPoint = figure.querySelector('.figure-mount');
    if (mountPoint.dataset.mounted) return;
    const available = figures[figure.dataset.figure];
    const sideBySide = figure.hasAttribute('data-side-by-side');
    const panels = sideBySide ? available.map(example => [example]) : [available];
    const defaultFocus = figure.hasAttribute('data-focus-by-default');

    const viewers = [];
    for (const examples of panels) {
      const template = document.querySelector('#cube-player').content.cloneNode(true);
      const player = template.firstElementChild;
      const example = sideBySide ? examples[0] : null;
      const panelId = example ? `${figure.id}-${example.id}` : figure.id;

      if (example) {
        const title = document.createElement('h3');
        title.className = 'comparison-title';
        title.textContent = example.title;
        player.prepend(title);
      }

      player.querySelector('[data-control="focus"]').checked = defaultFocus;
      const hint = player.querySelector('.cube-hint');
      hint.id = `${panelId}-hint`;
      const canvas = player.querySelector('canvas');
      const figureLabel = figure.getAttribute('aria-label');
      canvas.setAttribute('aria-describedby', hint.id);
      canvas.setAttribute('aria-label', example ? `${figureLabel} ${example.title}` : `${figureLabel}的可旋转魔方`);
      mountPoint.append(template);
      viewers.push(mountCubePlayer(player, examples, figure.dataset.initialExample));
    }

    const sharedFocus = figure.querySelector('[data-comparison-focus]');
    if (sharedFocus) {
      sharedFocus.checked = defaultFocus;
      sharedFocus.closest('label').hidden = false;
      const controls = mountPoint.querySelectorAll('[data-control="focus"]');
      sharedFocus.addEventListener('change', () => {
        for (const control of controls) {
          control.checked = sharedFocus.checked;
          control.dispatchEvent(new Event('change'));
        }
      });
    }

    if (figure.hasAttribute('data-corner-comparison')) mountCornerComparison(figure, available, viewers);
    mountPoint.dataset.mounted = 'true';
  }

  const observers = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      mount(entry.target);
      observers.unobserve(entry.target);
    }
  }, { rootMargin: '400px 0px' });
  document.querySelectorAll('.cube-figure').forEach(figure => observers.observe(figure));

  function openFigureReference() {
    const reference = document.getElementById(location.hash.slice(1));
    const figure = reference?.closest('.cube-figure');
    if (!figure) return;
    mount(figure);
    if (reference.dataset.variant) figure.querySelector(`[data-example="${reference.dataset.variant}"]`)?.click();
  }
  window.addEventListener('hashchange', openFigureReference);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#fig-"]');
    if (link && link.hash === location.hash) openFigureReference();
  });
  openFigureReference();
})();
