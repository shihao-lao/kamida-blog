const tau = 2 * Math.PI;
const bands = [4, 5, 6, 5, 4];

function globe(u, v) {
  const angle = u * tau, lat = v * 1.46;
  return [Math.sin(angle) * Math.cos(lat), Math.sin(lat), Math.cos(angle) * Math.cos(lat)];
}

function helix(strand, v, spread = 0) {
  const angle = strand * Math.PI + v * 4.5 + spread * 0.28;
  const radius = 0.75 + 0.1 * Math.sin(spread * 5);
  return [radius * Math.sin(angle), v * 0.94, radius * Math.cos(angle)];
}

function ring(u, v) {
  const radius = 0.91 + 0.16 * v;
  return [radius * Math.sin(u * tau), v * 0.08, radius * Math.cos(u * tau)];
}

function labels() {
  return bands.flatMap((count, row) => Array.from({ length: count }, (_, i) => {
    const turn = (i - (row % 2) * 0.5) / count;
    const index = bands.slice(0, row).reduce((a, b) => a + b, 0) + i;
    const v = 2 * index / (bands.reduce((sum, n) => sum + n) - 1) - 1;
    return [
      globe(turn, (row - 2) * 0.326),
      helix(index % 2, v),
      ring(v * 0.48, (index % 2 ? 1 : -1) * 1.25),
    ];
  }));
}

const code = ["0", "1", "{", "}", "#", "<", ">", "+", "λ", "/", "*", "=", "[", "]"];
function mesh() {
  const vertices = [];
  const edges = [];
  const columns = 40;
  for (let row = 0; row <= 23; row++) {
    for (let col = 0; col < columns; col++) {
      const i = vertices.length;
      const u = (col + (row % 2) * 0.5 + 0.24 * Math.sin(i * 47)) / columns;
      const v = (row + 0.21 * Math.sin(i * 63)) / 11.5 - 1;
      const strand = col < columns / 2 ? 0 : 1;
      const spread = u * 4 - 1 - 2 * strand;
      const forms = [globe(u, v), helix(strand, v, spread), ring(u, v)];
      vertices.push({ forms, symbol: i % 5 === 0 ? code[i % code.length] : "" });
      edges.push([i, col === columns - 1 ? i - col : i + 1]);
      if (row) {
        edges.push([i, i - columns]);
        if (col < columns - 1 && row % 2) edges.push([i, i - columns + 1]);
      }
    }
  }
  return { vertices, edges };
}

export function createScene(stage) {
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const tags = Array.from(stage.querySelectorAll(".tech-tag"));
  const forms = labels();
  const { vertices, edges } = mesh();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const weights = [1, 0, 0];
  let width, height, radius, size, ink, cyan;
  let yaw = -0.06, pitch = 0.06, speed = 0, tilt = 0;
  let drag, cursor, hovered, dragged = false;
  let mode = 0, paused = false, visible = false, frame, last;

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    size = Math.min(1, width / 575);
    radius = Math.min(width * 0.39, height * 0.446);
    const style = getComputedStyle(stage);
    ink = style.getPropertyValue("--mesh");
    cyan = style.getPropertyValue("--aqua");
    tags.forEach(tag => { tag.dataset.width = tag.offsetWidth; });
    render();
  }

  function render() {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cx = Math.cos(pitch + weights[2] * 0.65), sx = Math.sin(pitch + weights[2] * 0.65);
    const roll = -0.11 - weights[2] * 0.21;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    function project(positions, repel) {
      let a = 0, b = 0, c = 0;
      for (let i = 0; i < 3; i++) {
        a += positions[i][0] * weights[i];
        b += positions[i][1] * weights[i];
        c += positions[i][2] * weights[i];
      }
      const x = a * cy + c * sy, z = c * cy - a * sy;
      const y = b * cx - z * sx, depth = b * sx + z * cx;
      const perspective = radius / (1 - depth * 0.15);
      let px = width / 2 + (x * cr - y * sr) * perspective;
      let py = height / 2 + (y * cr + x * sr) * perspective;
      if (repel && cursor && !drag && !motion.matches && !paused) {
        const dx = px - cursor.x, dy = py - cursor.y;
        const push = Math.max(0, 1 - Math.hypot(dx, dy) / 94) ** 2 * 2.4;
        px += dx * push;
        py += dy * push;
      }
      return { x: px, y: py, depth };
    }

    ctx.clearRect(0, 0, width, height);
    ctx.font = `${Math.max(9, 13 * size)}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const points = vertices.map(point => project(point.forms, true));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.75;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    for (const [a, b] of edges) {
      const p = points[a], q = points[b];
      if (p.depth < -0.3 || Math.hypot(p.x - q.x, p.y - q.y) > radius * 0.31) continue;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();
    points.forEach(({ x, y, depth }, i) => {
      ctx.globalAlpha = 0.46 + depth * 0.33;
      ctx.fillStyle = i % 3 ? ink : cyan;
      if (vertices[i].symbol) ctx.fillText(vertices[i].symbol, x, y);
      else {
        const r = (i % 7 ? 1.05 : 2.4) * (1 + depth * 0.34) * size;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, tau);
        ctx.fill();
      }
    });

    // Prefer front labels during overlap, including when the shape is changing.
    const projected = forms.map((form, i) => ({ ...project(form, false), tag: tags[i] }));
    const placed = [];
    projected.sort((a, b) => b.depth - a.depth);
    projected.forEach(({ x, y, depth, tag }, i) => {
      const scale = (0.87 + 0.26 * depth) * Math.max(size, 0.69);
      const half = Number(tag.dataset.width) * scale / 2;
      x = Math.max(half + 3, Math.min(width - half - 3, x));
      y = Math.max(22, Math.min(height - 22, y));
      const overlap = placed.some(p => Math.abs(p.x - x) < p.half + half + 4 &&
        Math.abs(p.y - y) < (p.scale + scale) * 21);
      if (!overlap) placed.push({ x, y, half, scale });
      const opacity = overlap ? 0 : Math.min(1, Math.max(0.21, 0.66 + depth * 0.68 + weights[2] * 0.28));
      tag.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`;
      tag.style.opacity = opacity;
      tag.style.zIndex = tags.length - i;
      tag.style.pointerEvents = opacity > 0.3 ? "auto" : "none";
    });
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    const running = !paused && !motion.matches && !hovered && !drag;
    let changing = false;
    weights.forEach((weight, i) => {
      const target = Number(i === mode);
      changing ||= Math.abs(weight - target) > 0.001;
      weights[i] = motion.matches || Math.abs(weight - target) < 0.001
        ? target : target + (weight - target) * Math.exp(-dt * 6);
    });
    if (running) {
      yaw += (0.13 + speed) * dt;
      speed *= Math.exp(-dt * 3);
      pitch += (tilt - pitch) * (1 - Math.exp(-dt * 2.8));
    }
    render();
    if (running || changing) request();
  }

  function request() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function down(event) {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    speed = 0;
  }
  function move(event) {
    if (!event.isPrimary) return;
    const rect = stage.getBoundingClientRect();
    cursor = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (drag) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      stage.setPointerCapture(drag.id);
      yaw += dx / radius;
      pitch = Math.max(-1.3, Math.min(1.3, pitch - dy / radius));
      speed = Math.max(-3, Math.min(3, dx * 0.14));
      drag.x = event.clientX;
      drag.y = event.clientY;
    } else {
      hovered = event.pointerType === "mouse" && event.target.closest(".tech-tag");
      tilt = (cursor.y / height - 0.5) * 0.36;
    }
    request();
  }
  function up() { drag = null; hovered = null; request(); }
  function leave() { cursor = null; tilt = 0; hovered = null; request(); }
  function preventDragClick(event) {
    if (dragged && event.detail) { event.stopPropagation(); dragged = false; }
  }

  const events = { pointerdown: down, pointermove: move, pointerleave: leave, pointerup: up, pointercancel: up, lostpointercapture: up };
  Object.entries(events).forEach(([name, fn]) => stage.addEventListener(name, fn));
  stage.addEventListener("click", preventDragClick, true);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; request(); });
  const sizing = new ResizeObserver(resize);
  const theme = new MutationObserver(resize);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  sizing.observe(stage);
  visibility.observe(stage);
  document.addEventListener("visibilitychange", request);
  motion.addEventListener("change", request);
  resize();
  stage.dataset.ready = "true";
  return {
    update(nextMode, stopped) { mode = nextMode; paused = stopped; request(); },
    destroy() {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      sizing.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", request);
      motion.removeEventListener("change", request);
      stage.removeEventListener("click", preventDragClick, true);
      Object.entries(events).forEach(([name, fn]) => stage.removeEventListener(name, fn));
    },
  };
}
