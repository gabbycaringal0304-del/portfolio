import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SpecularButton from './SpecularButton';
import './ProjectsHall.css';

gsap.registerPlugin(ScrollTrigger);

// A ring-shaped gallery corridor. Units are metres; the ring's centre is the origin.
const R = 18;
const RIN = 12.2;
const H = 6.2;
const PY = 1.95; // centre height of every screenshot
const OUTER = 30; // slots on the outer (right) wall
const INNER = 20; // slots on the inner (left) wall
const STEP = (Math.PI * 2) / OUTER;
const GLIDE = 950;
const SCROLL_SCREENS = 3.5; // how many screen heights of scrolling it takes to walk the hall
const SMALL =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

const quart = t => 1 - (1 - t) ** 4;
const quad = t => 1 - (1 - t) ** 2;
const cubic = t => 1 - (1 - t) ** 3;
const expo = t => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

function canvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Small seeded random, so the textures look the same on every visit
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function repeating(texture, x, y) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(x, y);
  return texture;
}

// Dark oak planks with grain, staggered joints and thin gaps. Tiles seamlessly.
function floorTexture() {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d');
  const rand = seeded(7);
  const rows = 22;
  const rowH = S / rows;
  const plank = S / 2;
  const tones = ['#211913', '#1c1511', '#261d16', '#1f1712', '#2a2018', '#1a1410'];

  for (let row = 0; row < rows; row += 1) {
    const y = row * rowH;
    const offset = rand() * plank;
    for (let k = -1; k < 3; k += 1) {
      const x = offset + k * plank;
      const pr = seeded(row * 31 + (((k % 2) + 2) % 2) * 7 + 3); // same plank on both sides of the seam
      ctx.fillStyle = tones[Math.floor(pr() * tones.length)];
      ctx.fillRect(x, y, plank, rowH);
      // Grain: long wavy hairlines, lighter and darker
      for (let g = 0; g < 14; g += 1) {
        const gy = y + 2 + pr() * (rowH - 4);
        const amp = 0.6 + pr() * 2.2;
        const freq = 0.004 + pr() * 0.012;
        const phase = pr() * 6.28;
        ctx.strokeStyle = pr() < 0.5 ? `rgba(255,225,190,${0.025 + pr() * 0.04})` : `rgba(0,0,0,${0.12 + pr() * 0.16})`;
        ctx.lineWidth = 0.6 + pr() * 1.2;
        ctx.beginPath();
        for (let px = 0; px <= plank; px += 8) {
          const py = gy + Math.sin(px * freq + phase) * amp;
          if (px === 0) ctx.moveTo(x + px, py);
          else ctx.lineTo(x + px, py);
        }
        ctx.stroke();
      }
      // A knot now and then
      if (pr() < 0.35) {
        const kx = x + 40 + pr() * (plank - 80);
        const ky = y + rowH * (0.3 + pr() * 0.4);
        const knot = ctx.createRadialGradient(kx, ky, 0, kx, ky, 9);
        knot.addColorStop(0, 'rgba(0,0,0,0.45)');
        knot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = knot;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Plank end joint
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(x, y, 2, rowH);
      ctx.fillStyle = 'rgba(255,220,180,0.05)';
      ctx.fillRect(x + 2, y, 1, rowH);
    }
    // Gap between rows, with a faint lit edge
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, y, S, 2);
    ctx.fillStyle = 'rgba(255,220,180,0.06)';
    ctx.fillRect(0, y + 2, S, 1);
  }
  return canvasTexture(canvas);
}

// Smooth plaster: a vertical light gradient, soft mottling, fine speckle,
// and a dark baseboard with a lit top edge. Tiles left to right.
function plasterTexture(stops, seed, height) {
  const W = 1024;
  const Hpx = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = Hpx;
  const ctx = canvas.getContext('2d');
  const rand = seeded(seed);
  const gradient = ctx.createLinearGradient(0, 0, 0, Hpx);
  stops.forEach(([at, colour]) => gradient.addColorStop(at, colour));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, Hpx);

  // Mottling: big soft blotches, drawn on both sides of the seam
  for (let i = 0; i < 220; i += 1) {
    const x = rand() * W;
    const y = rand() * Hpx;
    const r = 20 + rand() * 70;
    const light = rand() < 0.5;
    const a = 0.01 + rand() * 0.018;
    for (const dx of [-W, 0, W]) {
      const blot = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      blot.addColorStop(0, light ? `rgba(255,240,225,${a})` : `rgba(0,0,0,${a * 2})`);
      blot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = blot;
      ctx.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  }
  // Fine speckle
  const image = ctx.getImageData(0, 0, W, Hpx);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (rand() - 0.5) * 9;
    image.data[i] += n;
    image.data[i + 1] += n;
    image.data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);

  // Baseboard 14 cm tall, and a thin picture rail line high up
  const px = Hpx / height;
  const base = 0.14 * px;
  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, Hpx - base, W, base);
  ctx.fillStyle = 'rgba(255,225,190,0.1)';
  ctx.fillRect(0, Hpx - base, W, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, Hpx - base - 3, W, 3);
  const rail = (height - 4.55) * px;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, rail, W, 3);
  ctx.fillStyle = 'rgba(255,225,190,0.05)';
  ctx.fillRect(0, rail + 3, W, 1);
  return canvasTexture(canvas);
}

// Red carpet runner: deep red cut pile with fibre speckle, soft pile shading,
// a darker band and a thin gold-ish stripe near each edge, and a dark bound edge.
// u runs along the runner (tiles), v runs across it.
function carpetTexture() {
  const W = 512;
  const Hpx = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = Hpx;
  const ctx = canvas.getContext('2d');
  const rand = seeded(41);

  ctx.fillStyle = '#8e0c22';
  ctx.fillRect(0, 0, W, Hpx);

  // Pile shading: soft lighter and darker patches where the pile lies differently
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * W;
    const y = rand() * Hpx;
    const r = 25 + rand() * 80;
    const light = rand() < 0.5;
    const a = 0.05 + rand() * 0.07;
    for (const dx of [-W, 0, W]) {
      const blot = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      blot.addColorStop(0, light ? `rgba(255,90,110,${a})` : `rgba(40,0,8,${a * 1.4})`);
      blot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = blot;
      ctx.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  }

  // Fibres: thousands of tiny short strokes in random directions
  for (let i = 0; i < 26000; i += 1) {
    const x = rand() * W;
    const y = rand() * Hpx;
    const angle = rand() * Math.PI * 2;
    const len = 1 + rand() * 2.5;
    const light = rand() < 0.45;
    ctx.strokeStyle = light ? `rgba(255,${80 + rand() * 60},${90 + rand() * 40},${0.12 + rand() * 0.2})` : `rgba(30,0,6,${0.2 + rand() * 0.3})`;
    ctx.lineWidth = 0.7 + rand() * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Woven rows along the runner: very faint lines across
  for (let x = 0; x < W; x += 4) {
    ctx.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.05})`;
    ctx.fillRect(x, 0, 1, Hpx);
  }

  // Per-pixel speckle for the cut pile
  const image = ctx.getImageData(0, 0, W, Hpx);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (rand() - 0.5) * 26;
    image.data[i] += n;
    image.data[i + 1] += n * 0.35;
    image.data[i + 2] += n * 0.4;
  }
  ctx.putImageData(image, 0, 0);

  // Borders, mirrored on both edges (v = across)
  const band = (from, to, style) => {
    ctx.fillStyle = style;
    ctx.fillRect(0, from * Hpx, W, (to - from) * Hpx);
    ctx.fillRect(0, (1 - to) * Hpx, W, (to - from) * Hpx);
  };
  band(0, 0.025, 'rgba(25,0,5,0.85)'); // bound edge
  band(0.025, 0.035, 'rgba(255,120,120,0.12)');
  band(0.07, 0.13, 'rgba(45,0,10,0.38)'); // darker border band
  band(0.095, 0.105, 'rgba(214,160,80,0.45)'); // thin gold stripe
  // Gentle darkening toward the edges, a touch of sheen down the middle
  const across = ctx.createLinearGradient(0, 0, 0, Hpx);
  across.addColorStop(0, 'rgba(0,0,0,0.25)');
  across.addColorStop(0.2, 'rgba(0,0,0,0)');
  across.addColorStop(0.5, 'rgba(255,80,100,0.05)');
  across.addColorStop(0.8, 'rgba(0,0,0,0)');
  across.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, W, Hpx);
  return canvasTexture(canvas);
}

// A flat ring strip whose UVs follow the curve: u along the ring, v across it
function ringStrip(inner, outer, segments, uRepeat) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const a = t * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    positions.push(inner * c, 0, inner * s, outer * c, 0, outer * s);
    uvs.push(t * uRepeat, 0, t * uRepeat, 1);
    if (i < segments) {
      const k = i * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

// Soft shadow just outside the carpet edges, so it sits on the floor
function carpetShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(0.06, 'rgba(0,0,0,0.6)');
  gradient.addColorStop(0.94, 'rgba(0,0,0,0.6)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 256);
  return canvasTexture(canvas);
}

// Brushed dark bronze for the lamp cans and brackets
function metalTexture() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d');
  const rand = seeded(11);
  const gradient = ctx.createLinearGradient(0, 0, S, 0);
  gradient.addColorStop(0, '#211d19');
  gradient.addColorStop(0.35, '#3a322a');
  gradient.addColorStop(0.5, '#4a4036');
  gradient.addColorStop(0.65, '#352e27');
  gradient.addColorStop(1, '#1d1a17');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, S, S);
  // Brushing: many fine horizontal scratches
  for (let i = 0; i < 900; i += 1) {
    const y = rand() * S;
    const x = rand() * S;
    ctx.fillStyle = rand() < 0.5 ? `rgba(255,230,200,${0.03 + rand() * 0.06})` : `rgba(0,0,0,${0.08 + rand() * 0.12})`;
    ctx.fillRect(x, y, 20 + rand() * 120, 1);
  }
  // Lit rim at the bottom edge, round the bulb opening
  ctx.fillStyle = 'rgba(255,214,160,0.35)';
  ctx.fillRect(0, S - 10, S, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, S, 6);
  return canvasTexture(canvas);
}

// Red lacquered moulding: grain running along the bar and a rounded bevel across it
function mouldingTexture() {
  const W = 1024;
  const Hpx = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = Hpx;
  const ctx = canvas.getContext('2d');
  const rand = seeded(23);
  // Across the bar: outer lip (top), raised rounded middle, inner step down to the picture (bottom)
  const bevel = ctx.createLinearGradient(0, 0, 0, Hpx);
  bevel.addColorStop(0, '#4a0611');
  bevel.addColorStop(0.1, '#b3112f');
  bevel.addColorStop(0.35, '#e3173e');
  bevel.addColorStop(0.5, '#f0284d');
  bevel.addColorStop(0.68, '#c9133a');
  bevel.addColorStop(0.86, '#8a0c25');
  bevel.addColorStop(1, '#2e030b');
  ctx.fillStyle = bevel;
  ctx.fillRect(0, 0, W, Hpx);
  // Wood grain under the lacquer
  for (let g = 0; g < 60; g += 1) {
    const gy = rand() * Hpx;
    const amp = 0.5 + rand() * 2;
    const freq = 0.003 + rand() * 0.01;
    const phase = rand() * 6.28;
    ctx.strokeStyle = rand() < 0.6 ? `rgba(60,0,10,${0.08 + rand() * 0.12})` : `rgba(255,190,200,${0.04 + rand() * 0.06})`;
    ctx.lineWidth = 0.5 + rand();
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y = gy + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Gloss streak along the top of the round
  const gloss = ctx.createLinearGradient(0, Hpx * 0.42, 0, Hpx * 0.56);
  gloss.addColorStop(0, 'rgba(255,255,255,0)');
  gloss.addColorStop(0.5, 'rgba(255,235,240,0.1)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, Hpx * 0.42, W, Hpx * 0.14);
  return canvasTexture(canvas);
}

// Dark side of the moulding (what you see at an angle)
function mouldingSideTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 32);
  gradient.addColorStop(0, '#8c0b24');
  gradient.addColorStop(1, '#3d040f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 32);
  return canvasTexture(canvas);
}

// Picture-light halo that pours down from above the frame
function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.translate(128, 186);
  ctx.scale(1, 1.3);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  gradient.addColorStop(0, 'rgba(255,206,150,0.8)');
  gradient.addColorStop(0.32, 'rgba(255,178,110,0.46)');
  gradient.addColorStop(0.66, 'rgba(230,120,70,0.14)');
  gradient.addColorStop(1, 'rgba(200,80,50,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(-128, -186 / 1.3, 256, 512 / 1.3);
  ctx.restore();
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 0, 0, 512);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.4, 'rgba(0,0,0,1)');
  mask.addColorStop(0.7, 'rgba(0,0,0,0.16)');
  mask.addColorStop(0.9, 'rgba(0,0,0,0)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 512);
  return canvasTexture(canvas);
}

// Warm downlight washing the wall: a narrow hot spot at the lamp that widens
// into a soft cone and ends in a curved (scalloped) edge below the frame
function washTexture() {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(W, H);
  const smoothstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < H; y += 1) {
    const v = y / (H - 1);
    // Cone widens smoothly from the lamp; falloff across it is soft (no hard sides)
    const width = 0.5 + 0.4 * smoothstep(0, 0.6, v);
    // Light fades the further it travels, and dies out softly below the frame
    const travel = ((1 - v) ** 1.1 * 0.8 + 0.2) * smoothstep(0, 0.3, v);
    const tail = 1 - smoothstep(0.62, 0.98, v + 0.05 * Math.random());
    for (let x = 0; x < W; x += 1) {
      const u = (x - (W - 1) / 2) / ((W - 1) / 2);
      const across = Math.exp(-((u / width) ** 2) * 1.6);
      const spot = 0;
      const strength = travel * across * tail + spot;
      const alpha = Math.min(1, strength) * 0.92;
      const i = (y * W + x) * 4;
      image.data[i] = 255;
      image.data[i + 1] = 182 + 40 * (1 - v);
      image.data[i + 2] = 105 + 45 * (1 - v);
      image.data[i + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvasTexture(canvas);
}

// Light that falls onto the frame and the top of the screenshot
function spillTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y += 1) {
    const v = y / 255;
    const down = Math.exp(-((v / 0.42) ** 2));
    for (let x = 0; x < 256; x += 1) {
      const u = (x - 127.5) / 127.5;
      const across = Math.exp(-((u / (0.55 + 0.35 * v)) ** 2));
      const i = (y * 256 + x) * 4;
      image.data[i] = 255;
      image.data[i + 1] = 196;
      image.data[i + 2] = 130;
      image.data[i + 3] = Math.min(1, down * across) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvasTexture(canvas);
}

// Warm pool of light on the floor under each lamp
function poolTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255,190,120,0.55)');
  gradient.addColorStop(0.4, 'rgba(255,170,100,0.22)');
  gradient.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return canvasTexture(canvas);
}

function haloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,226,170,0.9)');
  gradient.addColorStop(0.25, 'rgba(255,200,130,0.35)');
  gradient.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvasTexture(canvas);
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(0,0,0,0.5)');
  gradient.addColorStop(0.25, 'rgba(0,0,0,0.5)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return canvasTexture(canvas);
}

function labelTexture(print) {
  const canvas = document.createElement('canvas');
  // Drawn at twice the size it is shown, so the text stays sharp up close
  canvas.width = 1280;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = "400 54px Anton, Impact, sans-serif";
  ctx.fillText(print.projectTitle.toUpperCase(), 30, 82, 590);
  ctx.font = "italic 500 44px Inter, system-ui, sans-serif";
  ctx.fillText(print.title, 30, 150, 590);
  ctx.fillStyle = '#fb1a43';
  ctx.font = "600 28px Inter, system-ui, sans-serif";
  ctx.fillText(print.tags.join(' · ').toUpperCase(), 30, 215, 590);
  const texture = canvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

export default function ProjectsHall({ projects, prints, onOpen }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const pillRef = useRef(null);
  const api = useRef({});
  const [entered, setEntered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [current, setCurrent] = useState(projects[0].key);
  const [view, setView] = useState('gallery');
  const openRef = useRef(onOpen);
  openRef.current = onOpen;

  const currentProject = projects.find(project => project.key === current) ?? projects[0];

  // Pin the section while the visitor walks the hall with the page scroll
  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: () => `+=${window.innerHeight * SCROLL_SCREENS}`,
      pin: true,
      onUpdate: self => {
        api.current.progress = self.progress;
      }
    });
    return () => trigger.kill();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const section = sectionRef.current;
    const small = window.matchMedia(SMALL);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const N = prints.length;
    let disposed = false;
    let raf = 0;
    let running = false;
    let last = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    // At least 1.5x, even on 1x screens: smoother frame edges and sharper screenshot text
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0e0e11');
    scene.fog = new THREE.Fog('#0e0e11', 10, 46);
    const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);

    const disposables = [];
    const keep = thing => {
      disposables.push(thing);
      return thing;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const sharp = texture => {
      texture.anisotropy = maxAniso;
      return texture;
    };

    // Room: plaster walls, oak floor
    const outerWall = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(R, R, H, 160, 1, true)),
      keep(
        new THREE.MeshBasicMaterial({
          side: THREE.BackSide,
          map: keep(
            sharp(
              repeating(
                plasterTexture(
                  [
                    [0, '#0b0b0d'],
                    [0.2, '#1a191d'],
                    [0.6, '#1a191d'],
                    [0.86, '#151417'],
                    [1, '#0d0c0e']
                  ],
                  3,
                  H
                ),
                26,
                1
              )
            )
          )
        })
      )
    );
    outerWall.position.y = H / 2;
    const innerWall = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true)),
      keep(
        new THREE.MeshBasicMaterial({
          map: keep(
            sharp(
              repeating(
                plasterTexture(
                  [
                    [0, '#0c0c0e'],
                    [0.3, '#1d1c21'],
                    [0.8, '#1a191d'],
                    [1, '#0d0c0e']
                  ],
                  5,
                  H
                ),
                18,
                1
              )
            )
          )
        })
      )
    );
    innerWall.position.y = H / 2;
    const floor = new THREE.Mesh(
      keep(new THREE.CircleGeometry(R, 160)),
      keep(new THREE.MeshBasicMaterial({ map: keep(sharp(repeating(floorTexture(), 9, 9))) }))
    );
    floor.rotation.x = -Math.PI / 2;
    const ceiling = new THREE.Mesh(
      keep(new THREE.CircleGeometry(R, 160)),
      keep(new THREE.MeshBasicMaterial({ color: '#0c0c0e', side: THREE.BackSide }))
    );
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    // Red carpet runner down the middle of the corridor, following the curve
    const carpetMid = 15.1;
    const carpetWidth = 2.4;
    const carpetMap = keep(sharp(carpetTexture()));
    carpetMap.wrapS = THREE.RepeatWrapping;
    const carpetLength = Math.PI * 2 * carpetMid;
    const carpet = new THREE.Mesh(
      keep(ringStrip(carpetMid - carpetWidth / 2, carpetMid + carpetWidth / 2, 480, Math.round(carpetLength / 1.6))),
      keep(new THREE.MeshBasicMaterial({ map: carpetMap, side: THREE.DoubleSide }))
    );
    carpet.position.y = 0.014;
    const carpetShadow = new THREE.Mesh(
      keep(ringStrip(carpetMid - carpetWidth / 2 - 0.08, carpetMid + carpetWidth / 2 + 0.08, 480, 1)),
      keep(
        new THREE.MeshBasicMaterial({
          map: keep(carpetShadowTexture()),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      )
    );
    carpetShadow.position.y = 0.004;
    scene.add(outerWall, innerWall, floor, ceiling, carpetShadow, carpet);

    const glowMap = keep(washTexture());
    const shadowMap = keep(shadowTexture());
    const mouldingMap = keep(sharp(mouldingTexture()));
    const mouldingFace = keep(new THREE.MeshBasicMaterial({ map: mouldingMap }));
    const mouldingSide = keep(new THREE.MeshBasicMaterial({ map: keep(mouldingSideTexture()) }));
    // Box faces: +x, -x, +y (outer edge), -y (inner edge), +z (front), -z (back)
    const mouldingMaterials = [mouldingSide, mouldingSide, mouldingSide, mouldingSide, mouldingFace, mouldingSide];
    const linerMaterial = keep(new THREE.MeshBasicMaterial({ color: '#0d0d0f' }));
    const shadowMaterial = keep(
      new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
    );
    const glowMaterial = keep(
      new THREE.MeshBasicMaterial({
        map: glowMap,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    const haloMap = keep(haloTexture());
    // Volumetric beam: brightest at the bulb, fading down its length and soft at its sides
    const beamMaterial = keep(
      new THREE.ShaderMaterial({
        uniforms: { opacity: { value: 0.5 }, colour: { value: new THREE.Color('#ffc98a') } },
        vertexShader: `
          varying vec2 vUv;
          varying float vFacing;
          void main() {
            vUv = uv;
            vec4 view = modelViewMatrix * vec4(position, 1.0);
            vec3 normal = normalize(normalMatrix * normal);
            vFacing = abs(dot(normal, normalize(-view.xyz)));
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: `
          uniform float opacity;
          uniform vec3 colour;
          varying vec2 vUv;
          varying float vFacing;
          void main() {
            float along = pow(vUv.y, 1.8);
            float soft = pow(vFacing, 2.2);
            float start = smoothstep(0.0, 0.08, 1.0 - vUv.y) * 0.6 + 0.4;
            gl_FragColor = vec4(colour * along * soft * start * opacity, 1.0);
          }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      })
    );
    const spillMaterial = keep(
      new THREE.MeshBasicMaterial({
        map: keep(spillTexture()),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    const poolMaterial = keep(
      new THREE.MeshBasicMaterial({
        map: keep(poolTexture()),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    const lampMaterial = keep(new THREE.MeshBasicMaterial({ map: keep(metalTexture()) }));
    const printMeshes = [];
    const entries = []; // one per hung screenshot, for hover and light animation

    // State shared with the frame loop and the handlers
    const state = {
      progress: 0,
      manual: 0,
      lastScroll: null,
      mode: 'idle', // idle → intro → walk | glide → focus
      pose: { th: 0, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
      glide: null,
      focus: null,
      project: null,
      drag: null,
      hover: null,
      look: { x: 0, y: 0, tx: 0, ty: 0 }, // mouse look-around, in radians
      prevTh: null,
      vel: 0, // smoothed walking speed along the ring, rad/s
      stride: 0, // metres walked, drives the footstep bob
      kick: 0, // extra field of view when walking fast
      roll: 0,
      baseFov: 56
    };
    api.current = state;

    const walkPose = () =>
      small.matches
        ? { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
        : { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
    const offsetD = () => (small.matches ? 0.14 + 0.9 * STEP : 0.14);
    const scrollTh = () => offsetD() - state.progress * N * STEP;
    const target = () => scrollTh() + state.manual;

    const applyPose = (p, extra = { yaw: 0, pitch: 0, y: 0, roll: 0 }) => {
      const nx = Math.cos(p.th);
      const nz = Math.sin(p.th);
      const tx = Math.sin(p.th);
      const tz = -Math.cos(p.th);
      const yaw = p.yaw + extra.yaw;
      const y = p.y + extra.y;
      camera.position.set(p.r * nx, y, p.r * nz);
      const dx = Math.cos(yaw) * tx + Math.sin(yaw) * nx;
      const dz = Math.cos(yaw) * tz + Math.sin(yaw) * nz;
      camera.lookAt(camera.position.x + dx, y + p.pitch + extra.pitch, camera.position.z + dz);
      if (extra.roll) camera.rotateZ(extra.roll);
    };

    const startGlide = (to, then, ease = 'focus', duration = GLIDE) => {
      state.glide = {
        from: { ...state.pose },
        to,
        then,
        ease,
        t0: performance.now(),
        duration: reduce.matches ? 0 : duration
      };
      state.mode = 'glide';
    };

    const focusOn = mesh => {
      const { angle, wall } = mesh.userData;
      // Close enough that the screenshot fills most of the screen
      const near = small.matches ? 3.9 : 2.35;
      const th = angle + Math.PI * 2 * Math.round((state.pose.th - angle) / (Math.PI * 2));
      state.focus = mesh;
      setFocused(true);
      startGlide(
        {
          th,
          r: wall === 'outer' ? R - near : RIN + near,
          yaw: wall === 'outer' ? Math.PI / 2 : -Math.PI / 2,
          y: PY - (small.matches ? 0.95 : 0.34),
          pitch: 0
        },
        'focus'
      );
    };

    const stepBack = () => {
      if (!state.focus) return;
      const th = state.pose.th + offsetD();
      state.manual = th - scrollTh();
      state.focus = null;
      setFocused(false);
      hidePill();
      startGlide({ th, ...walkPose() }, 'walk');
    };

    const walkBy = direction => {
      if (state.focus) {
        stepBack();
        return;
      }
      const D = offsetD();
      const next = (Math.round((target() - D) / STEP) - direction) * STEP + D;
      state.manual = next - scrollTh();
    };

    const showPill = (x, y) => {
      const pill = pillRef.current;
      if (!pill) return;
      pill.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      pill.dataset.on = '';
    };
    const hidePill = () => {
      if (pillRef.current) delete pillRef.current.dataset.on;
    };

    state.walkBy = walkBy;
    state.stepBack = stepBack;
    // Tapping the pill (shown by itself on small screens) opens the focused project
    state.openFocused = () => {
      const key = state.focus?.userData.project;
      const project = projects.find(item => item.key === key);
      if (project) openRef.current(project);
    };

    // Screenshots on both walls
    const makePrint = (index, angle, wall, texture, label) => {
      const print = prints[index];
      const aspect = texture.image.width / texture.image.height;
      const PH = Math.min(1.6, 2.4 / aspect);
      const PW = PH * aspect;
      const group = new THREE.Group();

      // Downlight sits high on the wall above the frame; its wash runs down past the label
      const top = PY + PH / 2 + 0.035;
      const lampY = top + 0.85;
      const washBottom = PY - PH / 2 - 0.8;
      const washTop = PY + PH / 2 + 0.5;
      const washHeight = washTop - washBottom;
      const glowGeometry = keep(new THREE.PlaneGeometry(PW * 1.7, washHeight, 32, 1));
      const radius = wall === 'outer' ? 17.98 : 12.22;
      const sign = wall === 'outer' ? 1 : -1;
      const positions = glowGeometry.attributes.position;
      for (let i = 0; i < positions.count; i += 1) {
        const x = positions.getX(i);
        positions.setZ(i, sign * (radius - Math.sqrt(radius * radius - x * x)));
      }
      const glowMat = keep(glowMaterial.clone());
      const glow = new THREE.Mesh(glowGeometry, glowMat);
      glow.position.set(0, washBottom + washHeight / 2, 0.005);

      const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(PW * 1.25, PH * 1.18)), shadowMaterial);
      shadow.position.set(0.05, PY - 0.06, 0.01);

      // Moulded frame: four lacquered bars around a dark liner; the screenshot sits recessed inside
      const frame = new THREE.Group();
      const FW = 0.07; // bar width
      const FD = 0.08; // bar depth
      const gap = 0.012; // liner showing between picture and bar
      const across = PW + 2 * (gap + FW);
      const down = PH + 2 * gap;
      const bars = [
        { length: across, x: 0, y: PH / 2 + gap + FW / 2, rot: 0 },
        { length: across, x: 0, y: -(PH / 2 + gap + FW / 2), rot: Math.PI },
        { length: down, x: -(PW / 2 + gap + FW / 2), y: 0, rot: Math.PI / 2 },
        { length: down, x: PW / 2 + gap + FW / 2, y: 0, rot: -Math.PI / 2 }
      ];
      bars.forEach(bar => {
        const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(bar.length, FW, FD)), mouldingMaterials);
        mesh.position.set(bar.x, PY + bar.y, 0.05);
        mesh.rotation.z = bar.rot;
        frame.add(mesh);
      });
      const liner = new THREE.Mesh(keep(new THREE.PlaneGeometry(PW + 2 * gap + 0.01, PH + 2 * gap + 0.01)), linerMaterial);
      liner.position.set(0, PY, 0.07);
      frame.add(liner);

      const picture = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(PW, PH)),
        keep(new THREE.MeshBasicMaterial({ map: texture }))
      );
      picture.position.set(0, PY, 0.077);
      picture.userData = { index, angle, wall, project: print.project };
      printMeshes.push(picture);

      const labelWidth = 1.1;
      const labelMesh = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(labelWidth, (labelWidth * 260) / 640)),
        keep(new THREE.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false }))
      );
      labelMesh.position.set(-PW / 2 + labelWidth / 2, PY - PH / 2 - 0.42, 0.02);

      // Picture light: an arm out from the wall, a can tilted at the frame, and a beam
      // of light coming out of the bulb and spreading down onto the frame
      const reach = 0.4;
      const armY = lampY + 0.1;
      const plate = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 24)), lampMaterial);
      plate.rotation.x = Math.PI / 2;
      plate.position.set(0, armY, 0.01);
      const bracket = new THREE.Mesh(keep(new THREE.BoxGeometry(0.035, 0.035, reach)), lampMaterial);
      bracket.position.set(0, armY, reach / 2);

      const target = new THREE.Vector3(0, PY + PH * 0.12, 0.02);
      const pivot = new THREE.Vector3(0, armY - 0.02, reach);
      const aim = pivot.clone().sub(target).normalize(); // points from the frame back up to the lamp
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim);
      const canLength = 0.2;
      const can = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.09, 0.075, canLength, 24)), lampMaterial);
      can.quaternion.copy(turn);
      can.position.copy(pivot).addScaledVector(aim, -canLength / 2 + 0.03);
      const mouth = pivot.clone().addScaledVector(aim, -canLength + 0.03 - 0.002);

      const bulbMat = keep(new THREE.MeshBasicMaterial({ color: '#ffdca0', transparent: true }));
      const bulb = new THREE.Mesh(keep(new THREE.CircleGeometry(0.068, 24)), bulbMat);
      bulb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), aim.clone().negate());
      bulb.position.copy(mouth);

      const beamLength = mouth.distanceTo(target) + 0.25;
      const beamMat = keep(beamMaterial.clone());
      const beam = new THREE.Mesh(
        keep(new THREE.CylinderGeometry(0.07, Math.max(0.5, PW * 0.42), beamLength, 40, 1, true)),
        beamMat
      );
      beam.quaternion.copy(turn);
      beam.position.copy(mouth).addScaledVector(aim, -beamLength / 2);

      const haloMat = keep(
        new THREE.MeshBasicMaterial({
          map: haloMap,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      const halo = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.5, 0.5)), haloMat);
      halo.position.copy(mouth).addScaledVector(aim, -0.03);
      halo.position.z += 0.02;

      // The light carries on over the frame and the top of the screenshot
      const spillMat = keep(spillMaterial.clone());
      const spillH = PH * 0.9;
      const spill = new THREE.Mesh(keep(new THREE.PlaneGeometry(PW + 0.4, spillH)), spillMat);
      spill.position.set(0, PY + PH / 2 + 0.12 - spillH / 2, 0.1);
      // and lands as a soft pool on the floor in front of the wall
      const poolMat = keep(poolMaterial.clone());
      const pool = new THREE.Mesh(keep(new THREE.PlaneGeometry(PW * 1.5, 1.5)), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.006, 0.55);

      group.add(glow, shadow, frame, picture, spill, labelMesh, plate, bracket, can, bulb, beam, halo, pool);
      const r = wall === 'outer' ? 17.98 : 12.22;
      group.position.set(r * Math.cos(angle), 0, r * Math.sin(angle));
      if (wall === 'outer') group.lookAt(0, 0, 0);
      else group.lookAt(group.position.x * 2, 0, group.position.z * 2);
      scene.add(group);

      // Hover pushes the screenshot off the wall, into the corridor
      const inward = group.position.clone().setY(0).normalize().multiplyScalar(wall === 'outer' ? -1 : 1);
      const entry = {
        group,
        picture,
        glowMat,
        haloMat,
        bulbMat,
        spillMat,
        poolMat,
        beamMat,
        base: group.position.clone(),
        inward,
        hover: 0,
        dim: 1,
        seed: Math.random() * 20
      };
      picture.userData.entry = entry;
      entries.push(entry);
    };

    // Size and resize
    const resize = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      state.baseFov = width >= height ? 56 : 70;
      camera.fov = state.baseFov + state.kick;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    resize();

    // Frame loop
    const frame = now => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      state.progress = api.current.progress ?? state.progress;

      const scroll = scrollTh();
      if (state.lastScroll !== null && Math.abs(scroll - state.lastScroll) > 1e-5 && state.focus) stepBack();
      state.lastScroll = scroll;

      if (state.mode === 'walk') {
        const follow = reduce.matches ? 1 : 1 - Math.exp(-dt / 0.36);
        state.pose = { ...walkPose(), th: state.pose.th + (target() - state.pose.th) * follow };
      } else if (state.mode === 'glide') {
        const g = state.glide;
        const t = g.duration ? Math.min(1, (now - g.t0) / g.duration) : 1;
        const lerp = (key, ease) => g.from[key] + (g.to[key] - g.from[key]) * ease(t);
        const e = g.ease === 'intro' ? [expo, expo, expo] : [quart, quad, cubic];
        // Focus glides rise in a soft arc on the way, like leaning in to look
        const arc = g.ease === 'intro' ? 0 : Math.sin(Math.PI * t) * 0.14;
        state.pose = {
          th: lerp('th', e[0]),
          yaw: lerp('yaw', e[1]),
          r: lerp('r', e[2]),
          y: lerp('y', e[2]) + arc,
          pitch: lerp('pitch', e[2]) - arc * 0.4
        };
        if (t >= 1) state.mode = g.then;
      }
      // Walking feel: speed, footstep bob, a lean into the curve and a wider view when fast
      const calm = reduce.matches;
      const smooth = tau => 1 - Math.exp(-dt / tau);
      if (state.prevTh === null) state.prevTh = state.pose.th;
      const dTh = state.pose.th - state.prevTh;
      state.prevTh = state.pose.th;
      const walking = state.mode === 'walk';
      state.vel += ((walking ? dTh / dt : 0) - state.vel) * smooth(0.12);
      const speed = Math.abs(state.vel) * state.pose.r; // metres per second
      state.stride += Math.abs(dTh) * state.pose.r;
      const bob = calm ? 0 : Math.sin(state.stride * 2.4) * 0.025 * Math.min(1, speed / 1.2);
      state.roll += ((calm ? 0 : Math.max(-0.03, Math.min(0.03, state.vel * 0.1))) - state.roll) * smooth(0.25);
      state.kick += ((calm ? 0 : Math.min(6, speed * 1.6)) - state.kick) * smooth(0.3);
      camera.fov = state.baseFov + state.kick;
      camera.updateProjectionMatrix();

      // Mouse look-around, softer while focused
      const look = state.look;
      const lookScale = state.focus ? 0.35 : 1;
      look.x += (look.tx * lookScale - look.x) * smooth(0.35);
      look.y += (look.ty * lookScale - look.y) * smooth(0.35);

      applyPose(state.pose, { yaw: look.x, pitch: look.y, y: bob, roll: state.roll });

      // Screenshots: hover lift, flickering picture lights, others dim while one is focused
      const seconds = now / 1000;
      for (const entry of entries) {
        entry.hover += ((entry.picture === state.hover ? 1 : 0) - entry.hover) * smooth(0.14);
        entry.dim += ((state.focus && state.focus !== entry.picture ? 0.3 : 1) - entry.dim) * smooth(0.4);
        entry.group.position.copy(entry.base).addScaledVector(entry.inward, entry.hover * 0.1);
        const flicker = calm
          ? 1
          : 0.93 + 0.07 * (Math.sin(seconds * 1.7 + entry.seed) * 0.6 + Math.sin(seconds * 4.3 + entry.seed * 2.1) * 0.4);
        // Dimmed warm wash; brighter on hover, dimmer while another screenshot is focused
        entry.glowMat.opacity = Math.min(1, (0.62 * flicker + 0.25 * entry.hover) * entry.dim);
        entry.haloMat.opacity = Math.min(1, (0.6 * flicker + 0.3 * entry.hover) * entry.dim);
        entry.spillMat.opacity = Math.min(1, (0.22 * flicker + 0.08 * entry.hover) * entry.dim);
        entry.poolMat.opacity = Math.min(1, (0.5 * flicker + 0.15 * entry.hover) * entry.dim);
        entry.beamMat.uniforms.opacity.value = (0.3 * flicker + 0.12 * entry.hover) * entry.dim;
        entry.bulbMat.opacity = 0.55 + 0.45 * entry.dim * flicker;
      }

      // Which project is just ahead on the right wall
      const k = Math.round(-(state.pose.th - offsetD()) / STEP);
      const index = (((k % OUTER) + OUTER) % OUTER) % N;
      const project = state.focus ? state.focus.userData.project : prints[index].project;
      if (project !== state.project) {
        state.project = project;
        setCurrent(project);
      }

      if (state.focus && state.mode === 'focus' && small.matches) {
        showPill(stage.clientWidth / 2, stage.clientHeight * 0.55);
      }

      renderer.render(scene, camera);
    };

    const start = () => {
      if (running || disposed) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    visibility.observe(section);

    // Load the screenshots, then hang them and play the entrance
    const loader = new THREE.TextureLoader();
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    let introDone = false;
    const intro = () => {
      if (introDone || disposed) return;
      introDone = true;
      const walk = { ...walkPose(), th: target() };
      // Start further back and higher, looking down, then settle into the walk
      state.pose = { ...walk, th: walk.th + 0.3, r: walk.r - 0.6, y: walk.y + 0.9, pitch: walk.pitch - 0.35 };
      startGlide(walk, 'walk', 'intro', 2200);
      setEntered(true);
    };
    const failsafe = setTimeout(intro, 4000);

    Promise.all([
      Promise.all(
        prints.map(print =>
          loader.loadAsync(print.src).then(texture => {
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = anisotropy;
            texture.minFilter = THREE.LinearMipmapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.generateMipmaps = true;
            return keep(texture);
          })
        )
      ),
      document.fonts?.ready
    ]).then(([textures]) => {
      if (disposed) return;
      const labels = prints.map(print => keep(labelTexture(print)));
      for (let k = 0; k < OUTER; k += 1) {
        const index = k % N;
        makePrint(index, -k * STEP, 'outer', textures[index], labels[index]);
      }
      for (let k = 0; k < INNER; k += 1) {
        const index = (k + 4) % N;
        makePrint(index, (-(k + 0.5) * Math.PI * 2) / INNER, 'inner', textures[index], labels[index]);
      }
      // Wait for the section to be on screen before stepping in
      const seen = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          seen.disconnect();
          clearTimeout(failsafe);
          intro();
        }
      }, { threshold: 0.35 });
      seen.observe(section);
      state.seen = seen;
    });

    // Pointer: drag to walk, click to look closer
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hit = event => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(printMeshes, false)[0]?.object ?? null;
    };

    const onDown = event => {
      if (event.button !== 0) return;
      state.drag = { x: event.clientX, y: event.clientY, manual: state.manual, moving: false, id: event.pointerId };
    };
    const onMove = event => {
      const drag = state.drag;
      if (drag && drag.id === event.pointerId) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moving && Math.hypot(dx, dy) > 6) {
          drag.moving = true;
          stage.dataset.dragging = '';
          if (state.focus) stepBack();
          drag.manual = state.manual;
          drag.x = event.clientX;
          drag.y = event.clientY;
          try {
            stage.setPointerCapture(event.pointerId);
          } catch {
            /* pointer already gone */
          }
        }
        if (drag.moving) {
          const ddx = event.clientX - drag.x;
          const ddy = event.clientY - drag.y;
          const along = event.pointerType === 'touch' || Math.abs(ddx) > Math.abs(ddy) ? ddx : ddy;
          state.manual = drag.manual + along * (small.matches ? 0.0042 : 0.0022);
          return;
        }
      }
      if (event.pointerType === 'touch') return;
      const box = stage.getBoundingClientRect();
      state.look.tx = -(((event.clientX - box.left) / box.width) * 2 - 1) * 0.07;
      state.look.ty = -(((event.clientY - box.top) / box.height) * 2 - 1) * 0.045;
      const over = hit(event);
      state.hover = over;
      stage.style.cursor = over ? 'pointer' : '';
      if (over && over === state.focus && state.mode === 'focus') {
        const rect = section.getBoundingClientRect();
        showPill(event.clientX - rect.left, event.clientY - rect.top);
      } else if (!small.matches) hidePill();
    };
    const onUp = event => {
      const drag = state.drag;
      state.drag = null;
      delete stage.dataset.dragging;
      if (!drag || drag.moving || event.type === 'pointercancel') return;
      const mesh = hit(event);
      if (!mesh) {
        stepBack();
        return;
      }
      if (mesh === state.focus && state.mode === 'focus') {
        const project = projects.find(item => item.key === mesh.userData.project);
        if (project) openRef.current(project);
        return;
      }
      focusOn(mesh);
    };
    const onLeave = () => {
      state.hover = null;
      state.look.tx = 0;
      state.look.ty = 0;
      if (!small.matches) hidePill();
    };
    const onKey = event => {
      const rect = section.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.5 && rect.bottom > window.innerHeight * 0.5;
      if (!inView || document.querySelector('.showcase')) return;
      if (event.key === 'Escape' && state.focus) stepBack();
    };

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('pointerleave', onLeave);
    window.addEventListener('keydown', onKey);

    return () => {
      disposed = true;
      stop();
      clearTimeout(failsafe);
      state.seen?.disconnect();
      visibility.disconnect();
      resizeObserver.disconnect();
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('keydown', onKey);
      disposables.forEach(thing => thing.dispose?.());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [prints, projects]);

  const hint = focused
    ? ['Click the screenshot to open the project', 'Esc or click away to step back']
    : ['Scroll or drag to walk round', 'Click a screenshot to look closer'];

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="hall"
      data-entered={entered ? '' : undefined}
      data-view={view}
    >
      <div ref={stageRef} className="hall-stage" />
      <div className="hall-veil" />

      <div className="hall-gui">
        <div className="hall-arrows">
          <button type="button" className="hall-arrow" aria-label="Walk back" onClick={() => api.current.walkBy?.(-1)}>
            ←
          </button>
          <button type="button" className="hall-arrow" aria-label="Walk on" onClick={() => api.current.walkBy?.(1)}>
            →
          </button>
        </div>

        <p className="hall-hint">
          {hint.map((line, i) => (
            <span key={line} className="hall-mask">
              <span className="hall-rise" style={{ '--i': i }}>
                {line}
              </span>
            </span>
          ))}
        </p>

        <div className="hall-caption">
          <span className="hall-mask">
            <span className="hall-rise hall-kicker" style={{ '--i': 2 }}>
              Projects · you are walking past
            </span>
          </span>
          <div className="hall-headline-row">
            <span className="hall-mask">
              <h2 key={currentProject.key} className="hall-rise hall-headline" style={{ '--i': 3 }}>
                {currentProject.short}
              </h2>
            </span>
            <span className="hall-mask">
              <button
                type="button"
                className="hall-rise hall-link"
                style={{ '--i': 4 }}
                onClick={() => onOpen(currentProject)}
              >
                View highlight →
              </button>
            </span>
          </div>
        </div>
      </div>

      <button
        ref={pillRef}
        type="button"
        className="hall-pill"
        tabIndex={focused ? 0 : -1}
        onClick={() => api.current.openFocused?.()}
      >
        Open the project
      </button>

      <div className="hall-list" aria-hidden={view !== 'list'}>
        <h2 className="hall-list-title">Projects — all of them</h2>
        <div className="hall-list-grid">
          {projects.map(project => (
            <article key={project.key} className="hall-card">
              <button type="button" className="hall-card-shot" onClick={() => onOpen(project)}>
                <img src={project.showcase.image} alt={project.showcase.alt} loading="lazy" />
              </button>
              <span className="hall-card-number">{project.number}</span>
              <h3 className="hall-card-title">{project.title}</h3>
              <span className="hall-card-client">{project.client}</span>
              <p className="hall-card-text">{project.description}</p>
              <span className="hall-card-tags">
                {project.tags.map(tag => (
                  <span key={tag}>{tag}</span>
                ))}
              </span>
              <SpecularButton
                className="hall-card-button"
                size="sm"
                radius={999}
                tint="#fb1a43"
                tintOpacity={1}
                textColor="#ffffff"
                lineColor="#ffffff"
                baseColor="#5a5a5a"
                idleIntensity={0.5}
                proximity={200}
                onClick={() => onOpen(project)}
              >
                View highlight →
              </SpecularButton>
            </article>
          ))}
        </div>
      </div>

      {/* Outside the overlay UI so it stays on top of the list view */}
      <div className="hall-toggle" role="group" aria-label="View">
        <button type="button" data-on={view === 'gallery' ? '' : undefined} onClick={() => setView('gallery')}>
          Gallery
        </button>
        <button type="button" data-on={view === 'list' ? '' : undefined} onClick={() => setView('list')}>
          List
        </button>
      </div>
    </section>
  );
}
