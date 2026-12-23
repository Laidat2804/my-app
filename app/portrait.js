const TAU = Math.PI * 2;
const random = Math.random;
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);
const colors = ["#ff7649", "#ffa673", "#ffcd99", "#fff3db", "#d4edff", "#86b7ff", "#918aff", "#ffffff"];
const white = colors.indexOf("#ffffff");

// Outline in girl.jpg coordinates. A brightness key would remove the white
// dress with the wall, or keep parts of the tree around the dark hair.
const outline = `
  M 532 1054 Q 541 1035 588 1046
  C 650 1057 678 1100 704 1161
  Q 713 1208 753 1271 L 763 1285
  C 819 1266 843 1256 875 1350
  C 891 1411 926 1511 934 1561
  Q 943 1594 929 1604 Q 942 1645 925 1662
  L 934 1768 Q 944 1820 961 1847
  C 967 1872 961 1928 972 1973 L 969 2028
  L 932 2061 H 510 L 490 1990 Q 468 1940 488 1844
  L 508 1794 L 495 1788 L 510 1762
  C 486 1769 417 1757 420 1720
  Q 421 1682 437 1639 Q 442 1622 478 1605
  C 464 1533 459 1410 479 1356
  Q 449 1302 460 1222
  C 466 1158 473 1074 532 1054 Z`;

// The crossed arms separate the bodice from the skirt. Include the shaded
// fabric on the right, which has nearly the same hue as the skin.
const dressOutline = `
  M 575 1435 Q 690 1430 776 1402
  Q 829 1434 841 1523 Q 788 1543 746 1546
  L 725 1558 L 596 1583 L 556 1503 Z
  M 542 1697 Q 610 1677 674 1669
  C 797 1663 890 1612 934 1603
  L 1000 2062 H 450 L 450 1764 L 519 1761 Z`;

function samplePortrait(image) {
  const source = document.createElement("canvas");
  const w = source.width = 600;
  const h = source.height = 1040;
  const ctx = source.getContext("2d", { willReadFrequently: true });
  ctx.translate(-400, -1030);
  ctx.clip(new Path2D(outline));
  const dress = new Path2D(dressOutline);
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const stars = [];

  // Jittered sampling at two resolutions keeps the eyes and smile legible.
  for (const step of [1.9, 3.6]) {
    for (let row = 0; row < h; row += step) {
      for (let col = 0; col < w; col += step) {
        const jitter = step < 2 ? 0.46 : 0.78;
        const x = col + (0.5 + (random() - 0.5) * jitter) * step;
        const y = row + (0.5 + (random() - 0.5) * jitter) * step;
        const i = (Math.floor(y) * w + Math.floor(x)) * 4;
        if (!(pixels[i + 3] > 200)) continue;
        const face = ((x - 209) / 108) ** 2 + ((y - 172) / 126) ** 2 < 1;
        if (face !== (step < 2)) continue;

        const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
        const light = (r * 0.3 + g * 0.6 + b * 0.1) / 255;
        const rim = !pixels[i - 16 + 3] || !pixels[i + 16 + 3] ||
          !pixels[i - w * 16 + 3] || !pixels[i + w * 16 + 3];
        // Local contrast brings out fine strands, fabric folds and facial features.
        const stride = face ? 24 : 48;
        const neighbor = (offset) => pixels[i + offset + 3] ? pixels[i + offset + 1] : g;
        const detail = (g - (neighbor(stride) + neighbor(-stride) +
          neighbor(w * stride) + neighbor(-w * stride)) / 4) / 255;
        const tone = clamp(light ** 2.7 + detail * 1.45 + (rim ? 0.6 : 0));
        const warm = r - b > 32 || (y < 370 && r > b);
        const tint = warm ? (g < 145 ? 0 : g < 195 ? 1 : 2) : (b > 210 ? 4 : 5);
        const isDress = y > 370 && ctx.isPointInPath(dress, x, y);
        const color = isDress ? white : random() < 0.18 ? (warm ? 3 : 6) : tint;

        // Let the lower edge dissolve into loose stardust instead of a hard crop.
        const fade = smooth(clamp((y - 720 + 32 * Math.sin(x / 50)) / 310));
        const dust = !face && random() < (rim ? 0.32 : 0.085) + fade * 0.64;
        const spread = dust ? (30 + random() ** 2 * 230) : fade ** 3 * 64;
        const glint = !face && random() < (rim ? 0.028 : 0.005) * (0.4 + tone);
        const size = step * (face ? 1.08 + random() * 0.16 : 0.73 + random() * 0.47);
        stars.push({
          x: x - 290 + (random() - 0.5) * spread * 2,
          y: y + (random() - 0.5) * spread,
          size: glint ? 18 + random() ** 2 * 47 : size,
          opacity: (glint ? 1 : 0.05 + tone * (face ? 0.91 : 0.85)) * (1 - fade),
          drift: dust ? random() * 7 + 2 : face ? 0.18 : 0.63,
          phase: random() * TAU,
          speed: 1.3 + random() * 3,
          color, glint,
          startX: random(), startY: random(), delay: random() * 1.25,
          dx: 0, dy: 0,
        });
      }
    }
  }
  return stars;
}

// A single sprite sheet avoids switching textures between consecutive stars.
function makeSprites() {
  const sprite = document.createElement("canvas");
  sprite.width = 64 * colors.length;
  sprite.height = 128;
  const ctx = sprite.getContext("2d");
  colors.forEach((color, index) => {
    ctx.setTransform(1, 0, 0, 1, index * 64 + 32, 32);
    drawSprite(ctx, color, false);
    ctx.translate(0, 64);
    drawSprite(ctx, color, true);
  });
  return sprite;
}

function drawSprite(ctx, color, glint) {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 32);
  glow.addColorStop(0, glint ? "#fff" : color);
  glow.addColorStop(glint ? 0.08 : 0.28, glint ? color + "bf" : color + "ac");
  glow.addColorStop(glint ? 0.35 : 0.68, color + "25");
  glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(-32, -32, 64, 64);
  if (glint) {
    ctx.fillStyle = "#fff";
    ctx.fill(new Path2D(`M0 -32 C2 -3 2 -2 25 0 C2 2 2 3 0 32
      C-2 3 -2 2 -25 0 C-2 -2 -2 -3 0 -32`));
  }
}

function makeSky() {
  return Array.from({ length: 1250 }, () => {
    const glint = random() < 0.035;
    return {
      x: random(), y: random(), phase: random() * TAU,
      size: glint ? 6 + random() ** 3 * 20 : 0.8 + random() ** 3 * 3,
      color: random() < 0.22 ? 2 : 4 + Math.floor(random() * 3),
      glint,
    };
  });
}

export function createPortrait(canvas, onError) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const sprites = makeSprites();
  const sky = makeSky();
  const image = new Image();
  const pointer = { x: Infinity, y: Infinity };
  let stars = [];
  let width, height, scale, top, halo;
  let paused = false;
  let frame, previous;
  let time = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 5 : 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.min(width / 645, height / 1090);
    top = (height - 1000 * scale) / 2;
    halo = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, 780 * scale);
    halo.addColorStop(0, "#191531");
    halo.addColorStop(0.5, "#0c0e25");
    halo.addColorStop(1, "#050510");
    render(0);
  }

  function drawSky() {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#050510";
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = smooth(clamp(time / 4));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    const count = Math.min(sky.length, width * height / 1100);
    for (let i = 0; i < count; i++) {
      const star = sky[i];
      const pulse = Math.sin(time * 1.4 + star.phase);
      const size = star.size * (1 + pulse * 0.13);
      ctx.globalAlpha = 0.46 + 0.29 * pulse;
      const x = star.x * width + Math.sin(time * 0.25 + star.phase) * 6;
      const y = star.y * height + Math.cos(time * 0.3 + star.phase) * 5;
      ctx.drawImage(sprites, star.color * 64, star.glint ? 64 : 0, 64, 64, x - size / 2, y - size / 2, size, size);
    }
  }

  function render(dt) {
    drawSky();
    const breath = Math.sin(time * 1.65);
    const radius = Math.min(100, Math.max(48, 116 * scale));
    const relaxation = 1 - Math.exp(-dt * 5);
    const push = 1 - Math.exp(-dt * 12);
    const assembling = time < 4.5;
    for (const star of stars) {
      const wave = Math.sin(time * star.speed + star.phase);
      let x = width / 2 + scale * (star.x * (1 + 0.003 * breath) + wave * star.drift);
      let y = top + scale * (star.y + (star.y / 250 - 4) * breath +
        Math.cos(time * 1.1 + star.phase) * star.drift);
      let progress = 1;
      if (assembling) {
        progress = smooth(clamp((time - 0.45 - star.delay) / 2.8));
        const flight = 1 - progress;
        x += (star.startX * width - x + Math.cos(time + star.phase) * 29) * flight;
        y += (star.startY * height - y + Math.sin(time + star.phase) * 29) * flight;
      }

      const vx = x - pointer.x, vy = y - pointer.y;
      const distance2 = vx * vx + vy * vy;
      if (distance2 < radius * radius) {
        const distance = Math.sqrt(distance2);
        const force = (0.11 * star.speed) * (radius - distance) ** 2 / (radius * (distance + 1));
        star.dx += (vx * force - star.dx) * push;
        star.dy += (vy * force - star.dy) * push;
      } else {
        star.dx -= star.dx * relaxation;
        star.dy -= star.dy * relaxation;
      }
      x += star.dx;
      y += star.dy;

      const twinkle = star.glint ? 0.66 + 0.32 * wave : 0.88 + 0.12 * wave;
      const size = star.size * scale * (star.glint ? twinkle : 2.35) * (0.48 + 0.52 * progress);
      ctx.globalAlpha = star.opacity * twinkle * (0.46 + 0.54 * progress);
      ctx.drawImage(sprites, star.color * 64, star.glint ? 64 : 0, 64, 64, x - size / 2, y - size / 2, size, size);
    }
  }

  function tick(now) {
    const dt = previous ? Math.min((now - previous) / 1000, 0.25) : 0;
    previous = now;
    time += dt;
    render(dt);
    frame = requestAnimationFrame(tick);
  }

  function pause(value) {
    paused = value;
    cancelAnimationFrame(frame);
    previous = undefined;
    if (!paused && !document.hidden && stars.length) frame = requestAnimationFrame(tick);
  }

  function move(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function leave() {
    pointer.x = pointer.y = Infinity;
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerdown", move, options);
  canvas.addEventListener("pointerleave", leave, options);
  canvas.addEventListener("pointercancel", leave, options);
  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") leave();
  }, options);
  window.addEventListener("blur", leave, options);
  window.addEventListener("resize", resize, options);
  document.addEventListener("visibilitychange", () => pause(paused), options);
  resize();
  image.onload = () => {
    stars = samplePortrait(image);
    render(0);
    pause(paused);
  };
  image.onerror = onError;
  image.src = "/girl.jpg";

  return {
    pause,
    replay() {
      time = 0;
      for (const star of stars) {
        star.startX = random();
        star.startY = random();
        star.dx = star.dy = 0;
      }
      pause(false);
    },
    destroy() {
      cancelAnimationFrame(frame);
      image.onload = image.onerror = null;
      events.abort();
    },
  };
}
