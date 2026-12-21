// MacBook 屏幕检测：纯色（坏点）、渐变（断层）、暗部/亮部细节、像素格、拖影、文字清晰度
// 所有画面都画在按 devicePixelRatio 放大的 canvas 上，1 个格子 = 1 个渲染像素。

const solid = (name, color, tip) => ({
  name, tip, swatch: color,
  draw(ctx, w, h) { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); },
});

const TESTS = [
  solid('纯白', '#fff', '找暗点、黄斑、压痕'),
  solid('纯黑', '#000', '关灯看四边漏光，找亮点'),
  solid('纯红', '#f00', '找不亮或常亮的子像素'),
  solid('纯绿', '#0f0', '找不亮或常亮的子像素'),
  solid('纯蓝', '#00f', '找不亮或常亮的子像素'),
  solid('青色', '#0ff', '红色子像素坏点会显示成黑点'),
  solid('品红', '#f0f', '绿色子像素坏点会显示成黑点'),
  solid('黄色', '#ff0', '蓝色子像素坏点会显示成黑点'),
  solid('50% 灰', '#808080', '看亮度是否均匀、有没有色偏或脏屏'),
  solid('20% 灰', '#333', '暗灰最容易看出背光不均和斑块'),
  {
    name: '平滑渐变', tip: '应平滑过渡，不该出现明显色带', swatch: 'linear-gradient(90deg,#000,#fff)',
    draw(ctx, w, h) {
      const rows = [[255, 255, 255], [255, 0, 0], [0, 255, 0], [0, 0, 255]];
      const bh = h / rows.length;
      rows.forEach(([r, g, b], i) => {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, '#000');
        grad.addColorStop(1, `rgb(${r},${g},${b})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, Math.floor(i * bh), w, Math.ceil(bh));
      });
    },
  },
  {
    name: '灰阶 32 级', tip: '每一格都应能和相邻格区分开', swatch: 'linear-gradient(90deg,#000,#555,#aaa,#fff)',
    draw(ctx, w, h) {
      const n = 32;
      for (let i = 0; i < n; i++) {
        const v = Math.round((i / (n - 1)) * 255);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.floor((i * w) / n), 0, Math.ceil(w / n) + 1, h);
      }
    },
  },
  {
    name: '暗部细节', tip: '0–15 级灰：越多格子能看出差别越好', swatch: '#0a0a0a',
    draw(ctx, w, h) { levels(ctx, w, h, 0); },
  },
  {
    name: '亮部细节', tip: '240–255 级灰：越多格子能看出差别越好', swatch: '#f4f4f4',
    draw(ctx, w, h) { levels(ctx, w, h, 240); },
  },
  {
    name: '像素棋盘', tip: '应是均匀的灰，没有闪烁、波纹或色边', swatch: 'repeating-conic-gradient(#000 0 25%,#fff 0 50%) 0 0/6px 6px',
    draw(ctx, w, h) {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const v = (x + y) & 1 ? 255 : 0;
          const p = (y * w + x) * 4;
          d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    },
  },
  {
    name: '网格与边缘', tip: '线条应笔直，四边的 1 像素边框都应完整可见', swatch: '#1a1a1a',
    draw(ctx, w, h, dpr) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const step = Math.round(50 * dpr);
      ctx.fillStyle = '#555';
      for (let x = 0; x < w; x += step) ctx.fillRect(x, 0, 1, h);
      for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, 1); ctx.fillRect(0, h - 1, w, 1);
      ctx.fillRect(0, 0, 1, h); ctx.fillRect(w - 1, 0, 1, h);
      ctx.strokeStyle = '#0a84ff'; ctx.lineWidth = Math.max(1, dpr);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.45, 0, Math.PI * 2);
      ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.moveTo(w, 0); ctx.lineTo(0, h);
      ctx.stroke();
    },
  },
  {
    name: '文字清晰度', tip: '小字应清晰锐利，没有重影和彩边', swatch: '#fff',
    draw(ctx, w, h, dpr) {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      const sample = '敏捷的棕色狐狸跳过了懒狗 The quick brown fox jumps over the lazy dog 0123456789';
      let y = 40 * dpr;
      for (const size of [8, 9, 10, 11, 12, 13, 14, 16, 18, 22, 28]) {
        ctx.font = `${size * dpr}px -apple-system, "PingFang SC", sans-serif`;
        ctx.fillStyle = '#000';
        ctx.fillText(`${size}px  ${sample}`, 30 * dpr, y);
        y += (size + 14) * dpr;
      }
      ctx.fillStyle = '#000'; ctx.fillRect(0, y, w, h - y);
      y += 30 * dpr;
      for (const size of [10, 12, 14, 18]) {
        ctx.font = `${size * dpr}px -apple-system, "PingFang SC", sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.fillText(`${size}px  ${sample}`, 30 * dpr, y);
        y += (size + 14) * dpr;
      }
    },
  },
  {
    name: '拖影 / 刷新率', tip: '方块边缘越清楚越好；绿条应匀速移动、不跳格', swatch: 'linear-gradient(90deg,#666 60%,#fff 60%)',
    animated: true,
    draw(ctx, w, h, dpr, t) {
      ctx.fillStyle = '#666'; ctx.fillRect(0, 0, w, h);
      const lanes = [480, 960, 1920]; // 每秒移动的 CSS 像素
      const lh = h / (lanes.length + 1);
      const size = Math.round(Math.min(80 * dpr, lh * 0.6));
      lanes.forEach((speed, i) => {
        const cy = lh * (i + 0.5);
        const travel = w + size;
        const x = ((t / 1000) * speed * dpr) % travel - size;
        ctx.fillStyle = '#fff';
        ctx.fillRect(Math.round(x), Math.round(cy - size / 2), size, size);
        ctx.fillStyle = '#ddd';
        ctx.font = `${13 * dpr}px -apple-system, sans-serif`;
        ctx.fillText(`${speed} px/s`, 16 * dpr, cy + lh / 2 - 8 * dpr);
      });
      // 帧条纹：每一帧点亮一格，ProMotion 120Hz 下一秒走 120 格
      const cy = lh * lanes.length;
      const cols = 120;
      const cw = w / cols;
      frameIndex = (frameIndex + 1) % cols;
      ctx.fillStyle = '#333'; ctx.fillRect(0, cy, w, lh);
      ctx.fillStyle = '#0f0'; ctx.fillRect(Math.floor(frameIndex * cw), cy + 10 * dpr, Math.max(1, Math.floor(cw)), lh - 20 * dpr);
      ctx.fillStyle = '#fff';
      ctx.font = `${16 * dpr}px -apple-system, sans-serif`;
      ctx.fillText(`实测刷新率 ≈ ${fps ? fps.toFixed(0) : '…'} Hz`, 16 * dpr, cy + 34 * dpr);
    },
  },
];

let frameIndex = 0;

function levels(ctx, w, h, base) {
  ctx.fillStyle = `rgb(${base},${base},${base})`;
  ctx.fillRect(0, 0, w, h);
  const cols = 8, rows = 2;
  const cw = w / (cols + 1), ch = h / (rows + 1);
  for (let i = 0; i < 16; i++) {
    const v = base + i;
    const cx = (i % cols) * cw + cw / 2;
    const cy = Math.floor(i / cols) * ch + ch / 2;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.round(cx + cw * 0.08), Math.round(cy + ch * 0.1), Math.round(cw * 0.84), Math.round(ch * 0.8));
    ctx.fillStyle = base < 128 ? '#444' : '#bbb';
    ctx.font = `${12 * devicePixelRatio}px -apple-system, sans-serif`;
    ctx.fillText(String(v), cx + cw * 0.12, cy + ch * 0.1 + 18 * devicePixelRatio);
  }
}

// ---------- 刷新率测量 ----------
let fps = 0;
function measureFps(ms = 1500) {
  return new Promise((resolve) => {
    const stamps = [];
    const tick = (t) => {
      stamps.push(t);
      if (t - stamps[0] < ms) requestAnimationFrame(tick);
      else {
        const deltas = stamps.slice(1).map((v, i) => v - stamps[i]).sort((a, b) => a - b);
        resolve(1000 / deltas[Math.floor(deltas.length / 2)]);
      }
    };
    requestAnimationFrame(tick);
  });
}

// ---------- 屏幕信息 ----------
const MODELS = {
  '2560x1600': '13.3 寸 MacBook Air / Pro（Retina）',
  '2560x1664': '13.6 寸 MacBook Air（M2 及以后）',
  '2880x1864': '15.3 寸 MacBook Air',
  '3024x1964': '14.2 寸 MacBook Pro（Liquid 视网膜 XDR）',
  '3456x2234': '16.2 寸 MacBook Pro（Liquid 视网膜 XDR）',
  '2880x1800': '15.4 寸 MacBook Pro（Retina）',
  '3072x1920': '16 寸 MacBook Pro（2019）',
};

function renderInfo() {
  const dpr = devicePixelRatio;
  const pw = Math.round(screen.width * dpr), ph = Math.round(screen.height * dpr);
  const mq = (q) => matchMedia(q).matches;
  const gamut = mq('(color-gamut: rec2020)') ? 'Rec.2020' : mq('(color-gamut: p3)') ? 'Display P3（广色域）' : 'sRGB';
  const rows = [
    ['看起来像', `${screen.width} × ${screen.height}`],
    ['像素比', `${dpr}x`],
    ['渲染分辨率', `${pw} × ${ph}`],
    ['可能的机型', MODELS[`${pw}x${ph}`] || '无法从当前缩放推断（可在「系统设置 → 显示器」切到默认缩放再看）'],
    ['色域', gamut],
    ['HDR', mq('(dynamic-range: high)') ? '支持' : '不支持 / 未开启'],
    ['刷新率', fps ? `≈ ${fps.toFixed(0)} Hz${fps > 100 ? '（ProMotion）' : ''}` : '测量中…'],
  ];
  document.getElementById('info').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---------- 全屏播放 ----------
const home = document.getElementById('home');
const stage = document.getElementById('stage');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const hud = document.getElementById('hud');
let current = -1;
let raf = 0;
let hudTimer = 0;
let hudHidden = false;

function resize() {
  canvas.width = Math.round(innerWidth * devicePixelRatio);
  canvas.height = Math.round(innerHeight * devicePixelRatio);
  if (current >= 0) show(current);
}

function show(i) {
  current = (i + TESTS.length) % TESTS.length;
  const test = TESTS[current];
  cancelAnimationFrame(raf);
  const { width: w, height: h } = canvas;
  const dpr = devicePixelRatio;
  if (test.animated) {
    let last = 0;
    const loop = (t) => {
      if (last) { const d = t - last; if (d > 0 && d < 100) fps = fps ? fps * 0.95 + (1000 / d) * 0.05 : 1000 / d; }
      last = t;
      test.draw(ctx, w, h, dpr, t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  } else {
    test.draw(ctx, w, h, dpr, 0);
  }
  document.getElementById('hud-name').textContent = test.name;
  document.getElementById('hud-tip').textContent = test.tip;
  document.getElementById('hud-step').textContent = `${current + 1} / ${TESTS.length}`;
  flashHud();
}

// 提示条出现 2.5 秒后自动淡出，免得挡住要检查的区域
function flashHud() {
  clearTimeout(hudTimer);
  if (hudHidden) return;
  hud.classList.remove('hidden');
  hudTimer = setTimeout(() => hud.classList.add('hidden'), 2500);
}

async function start(i = 0) {
  home.hidden = true;
  stage.hidden = false;
  try { await document.documentElement.requestFullscreen?.(); } catch { /* 不支持全屏也能用 */ }
  resize();
  show(i);
}

function stop() {
  cancelAnimationFrame(raf);
  current = -1;
  stage.hidden = true;
  home.hidden = false;
  if (document.fullscreenElement) document.exitFullscreen();
}

document.getElementById('tests').innerHTML = TESTS.map(
  (t, i) => `<button data-i="${i}"><span class="swatch" style="background:${t.swatch}"></span>${t.name}</button>`,
).join('');
document.getElementById('tests').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) start(Number(b.dataset.i));
});
document.getElementById('start').addEventListener('click', () => start(0));

stage.addEventListener('click', () => show(current + 1));
stage.addEventListener('contextmenu', (e) => { e.preventDefault(); show(current - 1); });
let cursorTimer = 0;
stage.addEventListener('mousemove', () => {
  stage.classList.add('show-cursor');
  clearTimeout(cursorTimer);
  cursorTimer = setTimeout(() => stage.classList.remove('show-cursor'), 1500);
});

addEventListener('keydown', (e) => {
  if (current < 0) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); show(current + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(current - 1); }
  else if (e.key === 'Escape') stop();
  else if (e.key.toLowerCase() === 'h') { hudHidden = !hudHidden; hud.classList.toggle('hidden', hudHidden); if (!hudHidden) flashHud(); }
});
// 用户按 Esc 退出系统全屏时，也回到首页
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && current >= 0) stop(); });
addEventListener('resize', resize);

renderInfo();
measureFps().then((v) => { fps = v; renderInfo(); });
