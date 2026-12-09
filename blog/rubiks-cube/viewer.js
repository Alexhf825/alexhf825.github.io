function mountCubePlayer(root, examples, initialExample) {
  const get = name => root.querySelector(`[data-control="${name}"]`);
  const canvas = get('cube');
  const context = canvas.getContext('2d');
  const focusControl = get('focus');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const dot = (a, b) => a.reduce((total, value, i) => total + value * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const quads = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const defaults = { yaw: .76, pitch: .53 };
  let view = { ...defaults };
  let selected;
  let timeline;
  let frames;
  let focusPieces;
  let markedCorner;
  let position = 0;
  let revision = 0;
  let turning = false;
  let drag;

  function draw() {
    if (!frames || !context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const camera = [Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)];
    const right = [Math.cos(view.yaw), 0, -Math.sin(view.yaw)];
    const up = cross(camera, right);
    const scale = Math.min(width, height) * .178;
    const project = point => {
      const zoom = scale * 8.5 / (8.5 - dot(point, camera));
      return [width * .5 + dot(point, right) * zoom, height * .47 - dot(point, up) * zoom];
    };
    const surfaces = [];
    const tags = new Map();
    const orient = vector => selected.orientation
      ? selected.orientation.map(axis => Math.sign(axis) * vector[Math.abs(axis) - 1])
      : vector;
    const frameIndex = Math.floor(position);
    const fraction = position - frameIndex;
    const turn = fraction ? Cube.turn(timeline[frameIndex].move) : null;
    const trace = position === 0 || selected.followTrace ? selected.trace : null;
    const tracePoints = new Map();
    const focusEnabled = focusControl.checked && focusPieces.size > 0;
    for (const piece of frames[frameIndex]) {
      const spinning = turn && piece.position[turn.axis] === turn.side;
      const dimmed = focusEnabled && !focusPieces.has(piece.id);
      const yellowCorner = selected.highlightYellowCorners && piece.stickers.length === 3 && piece.stickers.some(mark => mark.face === 'U');
      const positionOf = vector => orient(spinning ? Cube.rotate(vector, turn.axis, turn.angle * fraction) : vector);
      if (trace?.includes(piece.id)) {
        tracePoints.set(piece.id, project(positionOf(piece.position).map(value => value * 1.46)));
      }
      for (const [axis, side] of Object.values(Cube.faces)) {
        const outward = Cube.normal(axis, side);
        const facing = dot(positionOf(outward), camera);
        if (facing <= .015) continue;
        const center = [...piece.position];
        center[axis] += .476 * side;
        const centerInView = positionOf(center);
        const corners = radius => quads.map(([u, v]) => {
          const point = [...center];
          point[(axis + 1) % 3] += radius * u;
          point[(axis + 2) % 3] += radius * v;
          return project(positionOf(point));
        });
        const sticker = piece.stickers.find(mark => mark.normal[axis] === side);
        const surface = { depth: dot(centerInView, camera), base: corners(.476), piece, facing, center: project(centerInView) };
        if (sticker) {
          surface.sticker = corners(.414);
          surface.color = dimmed ? '#bfc2c5' : selected.palette[yellowCorner ? 'U' : sticker.face];
          const label = selected.labels[piece.id];
          if (label && (tags.get(piece.id)?.facing ?? 0) < facing) tags.set(piece.id, surface);
        }
        surfaces.push(surface);
      }
    }
    function polygon(points, color) {
      context.beginPath();
      points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
      context.closePath();
      context.fillStyle = color;
      context.fill();
    }
    for (const surface of surfaces.sort((a, b) => a.depth - b.depth)) {
      polygon(surface.base, '#26292c');
      if (surface.sticker) {
        polygon(surface.sticker, surface.color);
        if (surface.facing < .6) polygon(surface.sticker, '#17222b12');
        if (surface.piece.id === markedCorner) {
          context.strokeStyle = '#26292c';
          context.lineWidth = 5;
          context.stroke();
          context.strokeStyle = '#fff';
          context.lineWidth = 2;
          context.stroke();
        }
      }
      if (tags.get(surface.piece.id) === surface) {
        const tracePoint = selected.followTrace && tracePoints.get(surface.piece.id);
        const [x, y] = tracePoint || surface.center;
        const radius = Math.max(9, Math.min(13, scale * .15));
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = '#282a2e';
        context.fill();
        context.lineWidth = 1.4;
        context.strokeStyle = '#fff';
        context.stroke();
        context.fillStyle = '#fff';
        context.font = `700 ${radius}px system-ui`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(selected.labels[surface.piece.id], x, y + .2);
      }
    }
    if (trace) {
      const points = trace.map(id => {
        if (selected.followTrace) return tracePoints.get(id);
        return tags.get(id)?.center ?? tracePoints.get(id);
      });
      context.strokeStyle = '#fff';
      context.lineJoin = 'round';
      context.lineCap = 'round';
      points.forEach(([x, y], index) => {
        const [nextX, nextY] = points[(index + 1) % points.length];
        const dx = nextX - x, dy = nextY - y;
        if (Math.hypot(dx, dy) < 20) return;
        const endX = x + dx * .76, endY = y + dy * .76;
        const angle = Math.atan2(dy, dx);
        context.beginPath();
        context.moveTo(x + dx * .24, y + dy * .24);
        context.lineTo(endX, endY);
        context.lineTo(endX - 8 * Math.cos(angle - .52), endY - 8 * Math.sin(angle - .52));
        context.moveTo(endX, endY);
        context.lineTo(endX - 8 * Math.cos(angle + .52), endY - 8 * Math.sin(angle + .52));
        context.strokeStyle = '#fff';
        context.lineWidth = 4;
        context.stroke();
        context.strokeStyle = '#24583e';
        context.lineWidth = 2;
        context.stroke();
      });
    }
  }

  function updateControls() {
    if (!timeline.length) return;
    const completed = Math.floor(position);
    const stage = timeline[completed]?.stage ?? selected.stages.at(-1);
    const done = position === timeline.length;
    get('step-title').hidden = !stage.name;
    get('step-title').textContent = done ? '完成' : stage.name;
    get('step-explanation').textContent = stage.explanation;
    get('progress').value = position;
    get('position').textContent = `${completed} / ${timeline.length}`;
    get('previous').disabled = turning || position === 0;
    get('next').disabled = turning || done;
  }

  function seek(next) {
    revision += 1;
    turning = false;
    position = next;
    updateControls();
    draw();
  }

  function choose(example) {
    selected = example;
    focusPieces = new Set(example.allowPieceFocus === false
      ? []
      : [...Object.keys(example.labels), ...(example.trace ?? []), ...(example.focusPieces ?? [])]);
    get('focus-option').hidden = focusPieces.size === 0;
    timeline = [];
    frames = [example.start];
    for (const stage of example.stages) {
      for (const move of stage.moves) {
        timeline.push({ move, stage });
        frames.push(Cube.apply(frames.at(-1), move));
      }
    }
    get('player').hidden = !timeline.length;
    root.classList.toggle('snapshot-player', !timeline.length);
    get('figure-note').hidden = !example.note;
    get('figure-note').textContent = example.note ?? '';
    get('progress').max = timeline.length;
    for (const button of get('examples').querySelectorAll('button')) {
      if (button.dataset.example === example.id) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    view = { ...defaults, ...selected.view };
    seek(0);
  }

  async function step(direction) {
    const next = direction > 0 ? Math.floor(position) + 1 : Math.ceil(position) - 1;
    if (turning || next < 0 || next > timeline.length) return;
    const currentRevision = revision;
    if (!reducedMotion.matches) {
      const from = position;
      const distance = next - from;
      const duration = 290 * Math.abs(distance);
      turning = true;
      updateControls();
      await new Promise(resolve => {
        const start = performance.now();
        function tick(now) {
          if (revision !== currentRevision) return resolve();
          const time = Math.min(1, (now - start) / duration);
          const eased = time * time * (3 - 2 * time);
          position = from + distance * eased;
          get('progress').value = position;
          draw();
          if (time < 1) requestAnimationFrame(tick);
          else resolve();
        }
        requestAnimationFrame(tick);
      });
    }
    if (revision !== currentRevision) return;
    position = next;
    turning = false;
    updateControls();
    draw();
  }

  get('previous').addEventListener('click', () => step(-1));
  get('next').addEventListener('click', () => step(1));
  focusControl.addEventListener('change', draw);
  get('reset-view').addEventListener('click', () => { view = { ...defaults, ...selected.view }; draw(); });
  get('progress').addEventListener('input', event => seek(Number(event.target.value)));
  get('progress').addEventListener('keydown', event => {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    step(direction);
  });

  function orbit(x, y) {
    view.yaw += x;
    view.pitch = Math.max(-1.52, Math.min(1.52, view.pitch + y));
    draw();
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    orbit((drag.x - event.clientX) * .009, (event.clientY - drag.y) * .009);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('lostpointercapture', event => { if (drag?.id === event.pointerId) drag = null; });
  canvas.addEventListener('keydown', event => {
    const turn = { ArrowUp: [0, .12], ArrowDown: [0, -.12], ArrowLeft: [.12, 0], ArrowRight: [-.12, 0] }[event.key];
    if (!turn) return;
    event.preventDefault();
    orbit(...turn);
  });

  get('examples').hidden = examples.length < 2;
  for (const example of examples) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.example = example.id;
    button.textContent = example.title;
    button.addEventListener('click', () => choose(example));
    get('examples').append(button);
  }
  new ResizeObserver(draw).observe(canvas);
  choose(examples.find(example => example.id === initialExample) ?? examples[0]);

  return function inspectCorner(id) {
    markedCorner = id;
    draw();
  };
}
