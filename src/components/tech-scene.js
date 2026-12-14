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
const introDuration = 1750;
const clamp = n => Math.min(1, Math.max(0, n));

// Pack the mesh into three beveled strokes of the K, with a little depth.
function monogram(i) {
  const t = (i * .61803399) % 1;
  const w = ((i * .41421356) % 1 - .5) * .32;
  const branch = i % 7;
  const sign = branch < 5 ? -1 : 1;
  const y = branch < 3 ? (t - .5) * 1.42 : sign * (.71 * t + w * .88);
  const x = branch < 3 ? -.5 + w : -.48 + t * 1.14 - w * .62;
  return [x - y * .12, y, .08 * Math.sin(i * 73)];
}

function drawOrbit(ctx, width, height, radius, phase, color, intensity) {
  if (intensity <= 0) return;
  const rx = radius * 1.23;
  const ry = radius * .36;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-.41);
  ctx.globalAlpha = .39 * intensity;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, tau);
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 1; i <= 42; i++) {
    const t = i / 42, a = phase - (1 - t) * .79;
    ctx.globalAlpha = t * t * intensity;
    ctx.beginPath();
    ctx.arc(rx * Math.cos(a), ry * Math.sin(a), .45 + t * 1.15, 0, tau);
    ctx.fill();
  }
  const x = rx * Math.cos(phase), y = ry * Math.sin(phase);
  ctx.shadowBlur = 10;
  ctx.shadowColor = color;
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, tau);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(x, y, 2, 0, tau);
  ctx.fill();
  ctx.restore();
}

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
      vertices.push({ forms, origin: monogram(i), symbol: i % 5 === 0 ? code[i % code.length] : "" });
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
  let introduction = !motion.matches && (!location.hash || location.hash === "#top") ? 0 : 1;
  let satellite = -1;
  let start;

  function finishOpening() {
    introduction = 1;
    delete stage.dataset.opening;
  }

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
    const unfolding = introduction < 1;
    const reveal = clamp((introduction - .44) * 2.2);
    function project(positions, vertex) {
      let a = 0, b = 0, c = 0;
      for (let i = 0; i < 3; i++) {
        a += positions[i][0] * weights[i];
        b += positions[i][1] * weights[i];
        c += positions[i][2] * weights[i];
      }
      if (unfolding && vertex) {
        // Release the strokes from left to right, rotating each point into
        // its actual 3D location. The last frame matches the draggable scene.
        const [u, v, w] = vertex.origin;
        const t = clamp((introduction - .13 - (u + .8) * .11) / .66);
        const mix = t * t * (3 - 2 * t);
        const wave = Math.sin(mix * Math.PI);
        const spin = wave * (1.45 + v);
        const dx = u + (a - u) * mix;
        const dz = w + (c - w) * mix + wave * .34;
        a = dx * Math.cos(spin) + dz * Math.sin(spin);
        c = dz * Math.cos(spin) - dx * Math.sin(spin);
        b = v + (b - v) * mix + wave * w * 2;
      }
      const x = a * cy + c * sy, z = c * cy - a * sy;
      const y = b * cx - z * sx, depth = b * sx + z * cx;
      const perspective = radius / (1 - depth * 0.15);
      let px = width / 2 + (x * cr - y * sr) * perspective;
      let py = height / 2 + (y * cr + x * sr) * perspective;
      if (vertex && cursor && !unfolding && !drag && !motion.matches && !paused) {
        const dx = px - cursor.x, dy = py - cursor.y;
        const push = Math.max(0, 1 - Math.hypot(dx, dy) / 94) ** 2 * 2.4;
        px += dx * push;
        py += dy * push;
      }
      return { x: px, y: py, depth };
    }

    ctx.clearRect(0, 0, width, height);
    drawOrbit(ctx, width, height, radius, satellite + (1 - introduction) ** 2 * 6.1, cyan, weights[0]);
    ctx.font = `${Math.max(9, 13 * size)}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const points = vertices.map(point => project(point.forms, point));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.75;
    ctx.globalAlpha = .14 * reveal;
    ctx.beginPath();
    for (const [a, b] of edges) {
      const p = points[a], q = points[b];
      if (p.depth < -0.3 || Math.hypot(p.x - q.x, p.y - q.y) > radius * 0.31) continue;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();
    points.forEach(({ x, y, depth }, i) => {
      ctx.globalAlpha = clamp(.46 + depth * .33 + (1 - reveal) * .46);
      ctx.fillStyle = i % 3 ? ink : cyan;
      if (vertices[i].symbol && reveal > .3) ctx.fillText(vertices[i].symbol, x, y);
      else {
        const r = ((i % 7 ? 1.05 : 2.4) + (1 - reveal) * .85) * (1 + depth * 0.34) * size;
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
      const arrival = clamp((reveal - (depth + 1) * .18) * 1.6);
      const scale = (0.87 + 0.26 * depth) * Math.max(size, 0.69) * (.7 + .3 * arrival);
      const half = Number(tag.dataset.width) * scale / 2;
      x = Math.max(half + 3, Math.min(width - half - 3, x));
      y = Math.max(22, Math.min(height - 22, y));
      const overlap = placed.some(p => Math.abs(p.x - x) < p.half + half + 4 &&
        Math.abs(p.y - y) < (p.scale + scale) * 21);
      if (!overlap) placed.push({ x, y, half, scale });
      const opacity = overlap ? 0 : arrival * Math.min(1, Math.max(0.21, 0.66 + depth * 0.68 + weights[2] * 0.28));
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
    if (introduction < 1) {
      start ??= now;
      introduction = clamp((now - start) / introDuration);
      if (introduction === 1 || motion.matches || paused) finishOpening();
    }
    const running = !paused && !motion.matches && !hovered && !drag;
    let changing = false;
    weights.forEach((weight, i) => {
      const target = Number(i === mode);
      changing ||= Math.abs(weight - target) > 0.001;
      weights[i] = motion.matches || Math.abs(weight - target) < 0.001
        ? target : target + (weight - target) * Math.exp(-dt * 6);
    });
    if (running) {
      satellite -= dt * .46;
      yaw += (0.13 + speed) * dt;
      speed *= Math.exp(-dt * 3);
      pitch += (tilt - pitch) * (1 - Math.exp(-dt * 2.8));
    }
    render();
    if (running || changing || introduction < 1) request();
  }

  function request() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function down(event) {
    if (!event.isPrimary || event.button !== 0) return;
    if (introduction < 1) { finishOpening(); request(); }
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
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    stage.toggleAttribute("data-visible", visible);
    request();
  });
  const sizing = new ResizeObserver(resize);
  const theme = new MutationObserver(resize);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  sizing.observe(stage);
  visibility.observe(stage);
  document.addEventListener("visibilitychange", request);
  motion.addEventListener("change", request);
  stage.dataset.ready = "true";
  stage.toggleAttribute("data-opening", introduction < 1);
  resize();
  document.fonts.addEventListener("loadingdone", resize);
  return {
    update(nextMode, stopped) {
      if (nextMode !== mode || stopped) finishOpening();
      mode = nextMode;
      paused = stopped;
      request();
    },
    replay() {
      if (motion.matches) return;
      mode = 0;
      weights.splice(0, 3, 1, 0, 0);
      start = undefined;
      yaw = -.06;
      pitch = .06;
      satellite = -1;
      speed = tilt = introduction = 0;
      hovered = cursor = null;
      stage.dataset.opening = "";
      request();
    },
    destroy() {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      sizing.disconnect();
      theme.disconnect();
      document.fonts.removeEventListener("loadingdone", resize);
      document.removeEventListener("visibilitychange", request);
      motion.removeEventListener("change", request);
      stage.removeEventListener("click", preventDragClick, true);
      Object.entries(events).forEach(([name, fn]) => stage.removeEventListener(name, fn));
    },
  };
}
