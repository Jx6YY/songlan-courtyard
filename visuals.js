window.SonglanVisuals = (() => {
  'use strict';

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatStamp(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
  }

  /* Preload ALL cohesive photographic assets */
  const PHOTO_SRCS = {
    heroDay: 'assets/hero-day.jpg',
    roomCorridor: 'assets/room-corridor.jpg',
    room304: 'assets/room-304.jpg',
    camDockIr: 'assets/cam-dock-ir.jpg',
    cctvFace: 'assets/cctv-face.jpg',
    slotEyes: 'assets/slot-eyes.jpg',
    doorHorror: 'assets/door-horror.jpg',
    doorDark: 'assets/door-horror-dark.jpg',
    closetHorror: 'assets/closet-horror.jpg',
    thermalWall: 'assets/photo-thermal.jpg',
    windowRain: 'assets/photo-window-rain.jpg',
    polaroid: 'assets/photo-polaroid-scratched.jpg',
    climaxDoor: 'assets/climax-door-base.jpg',
    climaxPeephole: 'assets/climax-peephole.jpg',
    climaxSurge: 'assets/climax-hallucination-surge.jpg',
    climaxBehind: 'assets/climax-behind-door.jpg',
  };

  const IMGS = {};
  const loadListeners = [];

  Object.entries(PHOTO_SRCS).forEach(([key, src]) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => loadListeners.forEach((fn) => fn(key));
    img.src = src;
    IMGS[key] = img;
  });

  function imgReady(key) {
    const img = IMGS[key];
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = 160;
  noiseCanvas.height = 160;
  const noiseCtx = noiseCanvas.getContext('2d');
  const noiseImg = noiseCtx.createImageData(160, 160);

  function refreshNoise(alpha = 28) {
    const d = noiseImg.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = alpha;
    }
    noiseCtx.putImageData(noiseImg, 0, 0);
  }
  refreshNoise(26);

  function drawGrain(ctx, w, h, alpha = 0.14) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const ox = -((Math.random() * 80) | 0);
    const oy = -((Math.random() * 80) | 0);
    for (let y = oy; y < h; y += 160) {
      for (let x = ox; x < w; x += 160) {
        ctx.drawImage(noiseCanvas, x, y);
      }
    }
    ctx.restore();
  }

  function drawVignette(ctx, w, h, strength = 0.65) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function drawCover(ctx, img, w, h, zoom = 1, focusX = 0.5, focusY = 0.5) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const baseScale = Math.max(w / iw, h / ih) * zoom;
    const dw = iw * baseScale;
    const dh = ih * baseScale;
    const dx = w * 0.5 - dw * focusX;
    const dy = h * 0.5 - dh * focusY;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  /* =========================================================
     0. CHAOTIC TANGLED LINES & FRACTURE OVERLAY ENGINE ("线条错乱")
     ========================================================= */
  function createChaosLinesEngine(canvas) {
    if (!canvas) return { setDecay() {}, burst() {} };
    const ctx = canvas.getContext('2d');
    let decay = 0;
    let burstEnergy = 0;
    let pointerX = -200, pointerY = -200;
    let tick = 0;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    }, { passive: true });

    function drawJaggedLine(x1, y1, x2, y2, segs, jitter, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter;
        const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    function frame() {
      tick += 1;
      const w = canvas.width;
      const h = canvas.height;

      if (decay >= 3 || burstEnergy > 0.05) {
        // Draw at ~12fps erratic shutter cadence for genuinely unsettling analog rot!
        if (tick % 4 === 0 || burstEnergy > 0.2) {
          ctx.clearRect(0, 0, w, h);
          const level = Math.max(0, decay - 2) + burstEnergy * 3.5;

          // 1. Misaligned broken wireframe / architectural dimension lines shooting across margins
          const wireCount = Math.min(24, Math.floor(level * 2.8));
          for (let i = 0; i < wireCount; i++) {
            const horiz = Math.random() > 0.38;
            const red = Math.random() < (0.35 + decay * 0.07);
            const col = red
              ? `rgba(210, 62, 54, ${(0.12 + Math.random() * 0.34).toFixed(2)})`
              : `rgba(216, 224, 218, ${(0.08 + Math.random() * 0.22).toFixed(2)})`;
            if (horiz) {
              const y = Math.random() * h;
              const xStart = Math.random() * w * 0.45;
              const xEnd = xStart + 110 + Math.random() * w * 0.65;
              drawJaggedLine(xStart, y, xEnd, y + (Math.random() - 0.5) * (level * 12), 5, level * 4.5, col, Math.random() > 0.75 ? 1.8 : 0.9);
            } else {
              const x = Math.random() < 0.5 ? Math.random() * w * 0.16 : w - Math.random() * w * 0.16;
              drawJaggedLine(x, Math.random() * h * 0.4, x + (Math.random() - 0.5) * 45, h * (0.55 + Math.random() * 0.45), 6, level * 5, col, 1);
            }
          }

          // 2. Frantic tangled charcoal/wire scribble nests in corners & near pointer at decay >= 5
          if (decay >= 5 || burstEnergy > 0.4) {
            const nests = decay >= 6 ? 3 : 1;
            for (let n = 0; n < nests; n++) {
              const cx = n === 0 && pointerX > 0 ? pointerX + (Math.random() - 0.5) * 80 : (Math.random() < 0.5 ? 55 + Math.random() * 110 : w - 55 - Math.random() * 110);
              const cy = n === 0 && pointerY > 0 ? pointerY + (Math.random() - 0.5) * 80 : Math.random() * h;
              ctx.strokeStyle = n % 2 === 0 ? 'rgba(198, 54, 46, 0.34)' : 'rgba(220, 226, 220, 0.22)';
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              for (let s = 0; s < 14; s++) {
                ctx.lineTo(cx + (Math.random() - 0.5) * 140, cy + (Math.random() - 0.5) * 95);
              }
              ctx.stroke();
            }
          }

          // 3. Displaced broken slice bars & stray corrupted coordinate ticks at decay >= 6
          if (decay >= 6 || burstEnergy > 0.5) {
            const slices = Math.min(7, 2 + Math.floor(burstEnergy * 5));
            for (let s = 0; s < slices; s++) {
              const sy = Math.random() * h;
              const sh = 1.5 + Math.random() * 5;
              ctx.fillStyle = Math.random() > 0.45 ? 'rgba(204, 52, 44, 0.22)' : 'rgba(120, 215, 165, 0.16)';
              ctx.fillRect(0, sy, w, sh);
            }
          }
        }
      } else if (tick % 10 === 0) {
        ctx.clearRect(0, 0, w, h);
      }

      if (burstEnergy > 0) burstEnergy = Math.max(0, burstEnergy - 0.035);
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();

    return {
      setDecay(d) { decay = d; },
      burst(power = 1) { burstEnergy = Math.min(1.5, Math.max(burstEnergy, power)); },
    };
  }

  /* =========================================================
     1. HERO ATMOSPHERIC MIST OVERLAY
     ========================================================= */
  function createHeroAtmosphere(canvas) {
    if (!canvas) return { setMutated() {} };
    const ctx = canvas.getContext('2d');
    let mutated = false;
    let t = 0;

    function resize() {
      canvas.width = canvas.clientWidth || 1200;
      canvas.height = canvas.clientHeight || 700;
    }
    resize();
    window.addEventListener('resize', resize);

    function frame() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < 4; i++) {
        const y = h * (0.58 + i * 0.06);
        const shift = ((t * (10 + i * 4)) % (w + 380)) - 190;
        const g = ctx.createRadialGradient(shift, y, 10, shift, y, 220 + i * 45);
        g.addColorStop(0, mutated ? 'rgba(20, 28, 25, 0.34)' : 'rgba(240, 246, 242, 0.16)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, h * 0.48, w, h * 0.42);
      }
      if (!reducedMotion) {
        t += 0.016;
        requestAnimationFrame(frame);
      }
    }
    frame();

    return { setMutated(v) { mutated = v; } };
  }

  /* =========================================================
     2. CHAPTER 3 INTERACTIVE HYDROGRAPHIC LAKEBED SONAR
     ========================================================= */
  function createSonarRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    let probePct = 18;
    let sweep = 0;
    const figures = [];
    for (let i = 0; i < 24; i++) {
      figures.push({ x: 542 + i * 15 + ((i * 7) % 5), h: 28 + ((i * 11) % 9) });
    }

    function depthAt(xNorm) {
      if (xNorm < 0.52) return 1.5 + xNorm * 12.5;
      if (xNorm < 0.55) return 8.0 + ((xNorm - 0.52) / 0.03) * 33.6;
      return 41.6;
    }

    function frame() {
      const w = canvas.width;
      const h = canvas.height;
      sweep = (sweep + 0.018) % 1;

      ctx.fillStyle = '#06110F';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(92, 178, 148, 0.14)';
      ctx.lineWidth = 1;
      for (let m = 0; m <= 40; m += 10) {
        const y = 48 + (m / 45) * (h - 76);
        ctx.beginPath();
        ctx.moveTo(46, y);
        ctx.lineTo(w - 16, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(130, 198, 174, 0.65)';
        ctx.font = '500 12px "Noto Sans SC", monospace';
        ctx.fillText(`-${m}m`, 8, y + 4);
      }

      ctx.strokeStyle = 'rgba(130, 210, 182, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, 48);
      ctx.lineTo(w - 16, 48);
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 232, 226, 0.72)';
      ctx.fillRect(46, 42, 465, 6);
      ctx.font = '500 12px "Noto Sans SC", monospace';
      ctx.fillText('南岸白石栈桥（18 米）', 200, 32);

      ctx.beginPath();
      ctx.moveTo(46, h);
      for (let px = 46; px <= w - 16; px += 4) {
        const xn = (px - 46) / (w - 62);
        const py = 48 + (depthAt(xn) / 45) * (h - 76);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w - 16, h);
      ctx.closePath();
      ctx.fillStyle = '#0D211D';
      ctx.fill();
      ctx.strokeStyle = '#5EB998';
      ctx.lineWidth = 2;
      ctx.stroke();

      const probeX = 46 + (probePct / 100) * (w - 62);
      const inPit = probePct >= 54;
      const beamGrad = ctx.createLinearGradient(probeX, 48, probeX, h - 20);
      beamGrad.addColorStop(0, inPit ? 'rgba(214, 78, 68, 0.35)' : 'rgba(104, 212, 174, 0.28)');
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(probeX, 48);
      ctx.lineTo(probeX - 58, h - 18);
      ctx.lineTo(probeX + 58, h - 18);
      ctx.closePath();
      ctx.fill();

      const floorY = 48 + (41.6 / 45) * (h - 76);
      figures.forEach((f) => {
        const distToBeam = Math.abs(f.x - probeX);
        const revealed = distToBeam < 85 ? (1 - distToBeam / 85) : 0.14;
        const pulse = 0.7 + 0.3 * Math.sin(sweep * Math.PI * 2 + f.x * 0.04);
        ctx.fillStyle = inPit && distToBeam < 85
          ? `rgba(226, 94, 82, ${(revealed * pulse).toFixed(2)})`
          : `rgba(116, 206, 172, ${(revealed * 0.65).toFixed(2)})`;
        ctx.fillRect(f.x - 2, floorY - f.h, 4, f.h);
        ctx.beginPath();
        ctx.arc(f.x, floorY - f.h - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = inPit ? '#E4685E' : '#8AE5C3';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(probeX, 48);
      ctx.lineTo(probeX, h - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      if (inPit) {
        ctx.fillStyle = 'rgba(18, 7, 7, 0.85)';
        ctx.fillRect(540, 88, 345, 30);
        ctx.strokeStyle = 'rgba(224, 92, 82, 0.8)';
        ctx.strokeRect(540, 88, 345, 30);
        ctx.fillStyle = '#F4C1BC';
        ctx.font = '600 13px "Noto Sans SC", monospace';
        ctx.fillText('警告：-41.6m 垂直竖井底部检测到 39 个直立静止回波', 550, 108);
      }

      drawVignette(ctx, w, h, 0.45);
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();

    return {
      setProbe(pct) {
        probePct = pct;
        if (reducedMotion) frame();
      },
    };
  }

  /* =========================================================
     3. CHAPTER 4 DOCUMENTARY FILM GALLERY (6 UNIQUE FRAMES)
     ========================================================= */
  function createGalleryRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    let currentIdx = 0;
    let enhanced = false;

    function drawTimestamp(str) {
      ctx.save();
      ctx.font = '600 18px "Noto Sans SC", monospace';
      ctx.fillStyle = 'rgba(232, 152, 72, 0.86)';
      ctx.textAlign = 'right';
      ctx.fillText(str, canvas.width - 28, canvas.height - 24);
      ctx.restore();
    }

    function drawPhoto0(w, h, enh) {
      if (imgReady('heroDay')) {
        ctx.save();
        ctx.filter = enh ? 'contrast(1.38) brightness(0.68) saturate(0.5)' : 'contrast(1.04) brightness(0.95)';
        drawCover(ctx, IMGS.heroDay, w, h, enh ? 1.55 : 1.12, 0.62, 0.64);
        ctx.restore();
      }
      if (enh) {
        ctx.save();
        ctx.strokeStyle = 'rgba(220, 86, 74, 0.78)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(w * 0.54, h * 0.72, 118, 42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(14, 7, 7, 0.8)';
        ctx.fillRect(w * 0.54 - 110, h * 0.72 - 74, 224, 24);
        ctx.fillStyle = '#F2C0BB';
        ctx.font = '600 12px "Noto Sans SC", monospace';
        ctx.fillText('异常温水区 · 冰期未冻 · 深 41.6m', w * 0.54 - 102, h * 0.72 - 58);
        ctx.restore();
      }
      drawTimestamp('2024 04 12');
    }

    function drawPhoto1(w, h, enh) {
      if (enh && imgReady('thermalWall')) {
        drawCover(ctx, IMGS.thermalWall, w, h, 1.0, 0.5, 0.5);
      } else if (imgReady('room304')) {
        ctx.save();
        ctx.filter = 'brightness(1.22) contrast(0.92)';
        drawCover(ctx, IMGS.room304, w, h, 1.15, 0.45, 0.42);
        ctx.restore();
        ctx.fillStyle = 'rgba(12, 16, 14, 0.72)';
        ctx.fillRect(26, 22, 275, 26);
        ctx.fillStyle = '#CFE0D6';
        ctx.font = '600 13px "Noto Sans SC", monospace';
        ctx.fillText('可见光原片 · 东侧空白隔墙（点击切热成像）', 34, 40);
      }
      drawTimestamp('2024 11 08');
    }

    function drawPhoto2(w, h, enh) {
      ctx.fillStyle = '#050706';
      ctx.fillRect(0, 0, w, h);
      if (enh && imgReady('doorHorror')) {
        drawCover(ctx, IMGS.doorHorror, w, h, 2.05, 0.508, 0.605);
        ctx.save();
        ctx.strokeStyle = 'rgba(218, 76, 66, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(w * 0.34, h * 0.22, w * 0.29, h * 0.36);
        ctx.fillStyle = 'rgba(18, 8, 8, 0.8)';
        ctx.fillRect(w * 0.34, h * 0.22 - 22, 165, 20);
        ctx.fillStyle = '#F2BCB7';
        ctx.font = '600 12px "Noto Sans SC", monospace';
        ctx.fillText('ZOOM 2.1x · 检测到人脸', w * 0.34 + 6, h * 0.22 - 8);
        ctx.restore();
      } else if (imgReady('doorDark')) {
        drawCover(ctx, IMGS.doorDark, w, h, 1.0, 0.5, 0.5);
      }
      drawTimestamp('2025 01 18');
    }

    function drawPhoto3(w, h, enh) {
      if (imgReady('windowRain')) {
        ctx.save();
        ctx.filter = enh ? 'brightness(1.48) contrast(1.26)' : 'brightness(0.45) contrast(1.12)';
        drawCover(ctx, IMGS.windowRain, w, h, enh ? 1.18 : 1.0, 0.5, 0.5);
        ctx.restore();
      }
      drawTimestamp('2025 07 29');
    }

    function drawPhoto4(w, h, enh) {
      if (imgReady('polaroid')) {
        drawCover(ctx, IMGS.polaroid, w, h, enh ? 1.68 : 1.0, 0.5, enh ? 0.38 : 0.5);
      }
      if (enh) {
        ctx.fillStyle = 'rgba(18, 8, 8, 0.82)';
        ctx.fillRect(28, 24, 326, 26);
        ctx.fillStyle = '#F2BCB7';
        ctx.font = '600 13px "Noto Sans SC", monospace';
        ctx.fillText('物证检验：相纸药膜层遭到锐器反复刮毁', 38, 42);
      }
      drawTimestamp('2026 03 11');
    }

    function drawPhoto5(w, h, enh) {
      ctx.fillStyle = '#0D1210';
      ctx.fillRect(0, 0, w, h);
      const metal = ctx.createLinearGradient(0, 0, w, 0);
      metal.addColorStop(0, '#1B2220');
      metal.addColorStop(0.5, '#2E3633');
      metal.addColorStop(1, '#1A201E');
      ctx.fillStyle = metal;
      ctx.fillRect(140, 120, 680, 480);
      ctx.fillStyle = '#090D0C';
      ctx.fillRect(476, 120, 8, 480);
      ctx.fillStyle = enh ? '#29322F' : '#131917';
      ctx.fillRect(410, 185, 140, 290);

      ctx.save();
      ctx.beginPath();
      ctx.rect(410, 185, 140, 290);
      ctx.clip();
      ctx.filter = 'blur(4px)';
      ctx.fillStyle = enh ? 'rgba(6, 9, 8, 0.94)' : 'rgba(7, 10, 9, 0.45)';
      ctx.beginPath();
      ctx.ellipse(480, 255, 34, 48, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(418, 305, 124, 210);
      if (enh) {
        ctx.fillStyle = 'rgba(182, 194, 188, 0.55)';
        ctx.beginPath();
        ctx.ellipse(438, 345, 16, 24, -0.2, 0, Math.PI * 2);
        ctx.ellipse(522, 338, 16, 24, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = '#060807';
      ctx.fillRect(408, 44, 144, 52);
      ctx.strokeStyle = '#36403C';
      ctx.lineWidth = 2;
      ctx.strokeRect(408, 44, 144, 52);
      ctx.fillStyle = '#E04B40';
      ctx.font = '700 30px "Noto Sans SC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(enh ? '▼  B ?' : '▼  B 1', 480, 80);
      ctx.textAlign = 'left';
      drawTimestamp('2026 11 02');
    }

    const drawers = [drawPhoto0, drawPhoto1, drawPhoto2, drawPhoto3, drawPhoto4, drawPhoto5];

    function render(idx = currentIdx, enh = enhanced) {
      currentIdx = idx;
      enhanced = enh;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawers[idx](w, h, enh);
      refreshNoise(enh ? 36 : 22);
      drawGrain(ctx, w, h, enh ? 0.2 : 0.12);
      drawVignette(ctx, w, h, enh ? 0.65 : 0.46);
    }

    loadListeners.push(() => render(currentIdx, enhanced));
    render(0, false);
    return { render };
  }

  /* =========================================================
     4. CHAPTER 5 LIVE AUDIO OSCILLOSCOPE
     ========================================================= */
  function createOscilloscope(canvas, getAnalyser) {
    const ctx = canvas.getContext('2d');
    const buf = new Uint8Array(256);
    let phase = 0;

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#0B100E';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(112, 181, 142, 0.11)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const analyser = getAnalyser ? getAnalyser() : null;
      let peak = 0;
      if (analyser) {
        analyser.getByteTimeDomainData(buf);
        for (let i = 0; i < buf.length; i++) {
          const norm = Math.abs((buf[i] - 128) / 128);
          if (norm > peak) peak = norm;
        }
      }

      ctx.strokeStyle = peak > 0.26 ? '#D4574D' : '#74B892';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const slice = w / buf.length;
      for (let i = 0; i < buf.length; i++) {
        const v = (analyser && peak > 0.008)
          ? (buf[i] - 128) / 128
          : Math.sin(i * 0.09 + phase) * 0.04 + Math.sin(i * 0.27 - phase * 1.4) * 0.02;
        const y = h / 2 + v * (h * 0.44);
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * slice, y);
      }
      ctx.stroke();

      phase += 0.05;
      requestAnimationFrame(draw);
    }
    draw();
  }

  /* =========================================================
     5. CHAPTER 6 LIVE INFRARED CCTV
     ========================================================= */
  function createCCTVEngine(canvas, onEvent) {
    const ctx = canvas.getContext('2d');
    let activeCam = 0;
    const visitCounts = [1, 0, 0, 0];
    let staticBurstFrames = 0;
    let cam2Dead = false;
    let tick = 0;

    function drawMotionBox(x, y, bw, bh, label, danger = false) {
      ctx.save();
      ctx.strokeStyle = danger ? '#E05B51' : '#6BE099';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, bw, bh);
      ctx.fillStyle = danger ? 'rgba(224, 91, 81, 0.88)' : 'rgba(14, 34, 22, 0.84)';
      ctx.fillRect(x, Math.max(4, y - 22), Math.max(150, bw), 20);
      ctx.fillStyle = danger ? '#FFFFFF' : '#7BF0A8';
      ctx.font = '600 12px "Noto Sans SC", monospace';
      ctx.fillText(label, x + 6, Math.max(18, y - 8));
      ctx.restore();
    }

    function drawCam0(w, h) {
      const v = visitCounts[0];
      if (imgReady('camDockIr')) drawCover(ctx, IMGS.camDockIr, w, h, 1.0, 0.5, 0.5);
      else {
        ctx.fillStyle = '#0D1512';
        ctx.fillRect(0, 0, w, h);
      }
      if (v === 2) {
        ctx.save();
        ctx.filter = 'blur(2px)';
        ctx.fillStyle = 'rgba(8, 13, 11, 0.88)';
        ctx.beginPath();
        ctx.ellipse(545, 294, 13, 17, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(528, 312, 34, 88);
        ctx.restore();
        drawMotionBox(512, 268, 68, 140, 'MOTION · DIST 18.2m');
      } else if (v >= 3) {
        drawMotionBox(560, 290, 170, 150, 'SUBJECT LOST · 正在进入主楼', true);
      }
    }

    function drawCam1(w, h) {
      const v = visitCounts[1];
      if (cam2Dead) {
        ctx.fillStyle = '#070A09';
        ctx.fillRect(0, 0, w, h);
        refreshNoise(55);
        drawGrain(ctx, w, h, 0.45);
        ctx.fillStyle = '#D95A50';
        ctx.font = '600 26px "Noto Sans SC", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('NO SIGNAL · 镜头已被近距离遮挡', w / 2, h / 2 - 8);
        ctx.fillStyle = '#9EB0A6';
        ctx.font = '400 15px "Noto Sans SC", monospace';
        ctx.fillText('最后捕捉目标距离：0.3 米（位置：304 室门外）', w / 2, h / 2 + 26);
        ctx.textAlign = 'left';
        return;
      }

      if (v >= 4 && imgReady('cctvFace')) {
        const jitterX = (Math.random() - 0.5) * 9;
        const jitterY = (Math.random() - 0.5) * 7;
        ctx.save();
        ctx.translate(jitterX, jitterY);
        drawCover(ctx, IMGS.cctvFace, w, h, 1.08, 0.58, 0.72);
        ctx.restore();
        drawMotionBox(w * 0.41, h * 0.44, w * 0.34, h * 0.52, (tick % 10 < 5) ? 'SUBJECT: 304' : 'FOUND YOU', true);
        return;
      }

      if (imgReady('roomCorridor')) {
        ctx.save();
        ctx.filter = 'grayscale(1) contrast(1.22) brightness(0.75)';
        drawCover(ctx, IMGS.roomCorridor, w, h, 1.0, 0.5, 0.5);
        ctx.restore();
        ctx.fillStyle = 'rgba(42, 92, 66, 0.16)';
        ctx.fillRect(0, 0, w, h);
      }

      if (v === 2) {
        ctx.save();
        ctx.filter = 'blur(1.5px)';
        ctx.fillStyle = 'rgba(6, 10, 8, 0.92)';
        ctx.beginPath();
        ctx.ellipse(480, 260, 11, 15, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(466, 275, 28, 92);
        ctx.restore();
        drawMotionBox(448, 238, 64, 136, 'MOTION · DIST 16.4m');
      } else if (v === 3) {
        ctx.save();
        ctx.filter = 'blur(3.2px)';
        ctx.fillStyle = 'rgba(5, 8, 7, 0.95)';
        ctx.beginPath();
        ctx.ellipse(480, 200, 32, 42, 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(408, 488);
        ctx.lineTo(436, 238);
        ctx.lineTo(524, 238);
        ctx.lineTo(552, 488);
        ctx.closePath();
        ctx.fill();
        ctx.filter = 'none';
        ctx.fillStyle = 'rgba(220, 245, 230, 0.85)';
        ctx.fillRect(466, 196, 4, 3);
        ctx.fillRect(488, 204, 4, 3);
        ctx.restore();
        drawMotionBox(398, 136, 166, 336, 'WARNING · DIST 5.8m', true);
      }
    }

    function drawCam2(w, h) {
      const v = visitCounts[2];
      if (v >= 3 && imgReady('closetHorror')) {
        ctx.save();
        ctx.filter = 'grayscale(1) contrast(1.25) brightness(0.84)';
        drawCover(ctx, IMGS.closetHorror, w, h, 1.0, 0.5, 0.52);
        ctx.restore();
        ctx.fillStyle = 'rgba(40, 95, 65, 0.16)';
        ctx.fillRect(0, 0, w, h);
        drawMotionBox(w * 0.36, h * 0.24, w * 0.28, h * 0.52, 'MOTION · 衣柜门已从内推开', true);
        return;
      }
      if (imgReady('room304')) {
        ctx.save();
        ctx.filter = 'grayscale(1) contrast(1.18) brightness(0.95)';
        drawCover(ctx, IMGS.room304, w, h, 1.0, 0.5, 0.5);
        ctx.restore();
        ctx.fillStyle = 'rgba(42, 92, 66, 0.16)';
        ctx.fillRect(0, 0, w, h);
      }
      if (v === 2) {
        const dep = ctx.createRadialGradient(465, 405, 8, 465, 405, 76);
        dep.addColorStop(0, 'rgba(4, 7, 6, 0.85)');
        dep.addColorStop(1, 'rgba(4, 7, 6, 0)');
        ctx.fillStyle = dep;
        ctx.beginPath();
        ctx.ellipse(465, 405, 88, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        drawMotionBox(365, 342, 200, 118, 'PRESSURE DETECT · 64.2 kg', true);
      }
    }

    function drawCam3(w, h) {
      ctx.fillStyle = '#050907';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        const px = 48 + ((i * 79) % (w - 96));
        const py = 155 + ((i * 43) % 235);
        const hg = ctx.createRadialGradient(px, py + 24, 4, px, py + 24, 42);
        hg.addColorStop(0, 'rgba(130, 175, 148, 0.18)');
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(px - 44, py - 24, 88, 120);
        if ((tick + i * 3) % 7 < 5) {
          ctx.strokeStyle = 'rgba(107, 224, 153, 0.58)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(px - 24, py - 20, 48, 118);
        }
      }
      drawMotionBox(300, 42, 360, 46, 'THERMAL+IR SUBJECTS: 128 / 128', true);
    }

    function frame() {
      const w = canvas.width;
      const h = canvas.height;
      tick += 1;
      if (activeCam === 0) drawCam0(w, h);
      else if (activeCam === 1) drawCam1(w, h);
      else if (activeCam === 2) drawCam2(w, h);
      else drawCam3(w, h);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
      if (tick % 2 === 0) refreshNoise(staticBurstFrames > 0 ? 75 : 30);
      drawGrain(ctx, w, h, staticBurstFrames > 0 ? 0.55 : 0.16);
      if (staticBurstFrames > 0) staticBurstFrames -= 1;

      ctx.fillStyle = 'rgba(8, 12, 10, 0.68)';
      ctx.fillRect(18, 16, 268, 30);
      ctx.fillStyle = (tick % 36 < 20) ? '#E0554B' : 'rgba(224, 85, 75, 0.25)';
      ctx.beginPath();
      ctx.arc(34, 31, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D5E5DB';
      ctx.font = '600 14px "Noto Sans SC", monospace';
      ctx.fillText(`REC  ${formatStamp(new Date())}`, 48, 36);
      drawVignette(ctx, w, h, 0.58);
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();

    function selectCamera(idx) {
      activeCam = idx;
      visitCounts[idx] += 1;
      staticBurstFrames = 10;
      if (idx === 1 && visitCounts[1] === 4 && !cam2Dead) {
        staticBurstFrames = 26;
        if (onEvent) onEvent('cam2-jumpscare', visitCounts[1]);
        setTimeout(() => {
          cam2Dead = true;
          if (onEvent) onEvent('cam2-dead', visitCounts[1]);
        }, 1450);
      } else if (onEvent) {
        onEvent('cam-switch', { cam: idx, visits: visitCounts[idx], cam2Dead });
      }
      if (reducedMotion) frame();
    }

    return { selectCamera, getStats: () => ({ visitCounts: [...visitCounts], cam2Dead }) };
  }

  /* =========================================================
     6. CHAPTER 8 (NEW) RUNAWAY ELEVATOR CANVAS
     ========================================================= */
  function createElevatorRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const st = { floor: '3F', gap: 0, gapTarget: 0, redAlert: false, flicker: false, shake: 0, behindText: '', tick: 0 };

    function frame() {
      st.tick += 1;
      st.gap += (st.gapTarget - st.gap) * 0.08;
      if (st.shake > 0) st.shake = Math.max(0, st.shake - 0.03);

      const w = canvas.width;
      const h = canvas.height;
      const shx = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 14 : 0;
      const shy = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 10 : 0;

      ctx.save();
      ctx.translate(shx, shy);
      ctx.fillStyle = '#070A09';
      ctx.fillRect(-20, -20, w + 40, h + 40);

      // Behind cracked doors: red-lit terrifying underground void!
      const openW = st.gap * 170;
      if (openW > 2) {
        ctx.fillStyle = st.redAlert ? '#1C0605' : '#0E1513';
        ctx.fillRect(w / 2 - openW / 2, 86, openW, h - 86);
        if (st.redAlert) {
          // Dark crowding silhouettes swaying inside the red underground shaft
          ctx.fillStyle = '#040202';
          for (let i = -2; i <= 2; i++) {
            const sx = w / 2 + i * 32;
            ctx.beginPath();
            ctx.ellipse(sx, 232 + Math.abs(i) * 8, 12, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(sx - 15, 248 + Math.abs(i) * 8, 30, 175);
          }
          // Glowing red emergency glow
          const rg = ctx.createRadialGradient(w / 2, 180, 10, w / 2, 240, 140);
          rg.addColorStop(0, 'rgba(215, 48, 38, 0.35)');
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.fillRect(w / 2 - openW / 2, 86, openW, h - 86);
        }
      }

      // Left & Right brushed steel elevator doors
      const leftDoorRight = w / 2 - openW / 2;
      const rightDoorLeft = w / 2 + openW / 2;
      const metalL = ctx.createLinearGradient(0, 0, leftDoorRight, 0);
      metalL.addColorStop(0, '#181F1D');
      metalL.addColorStop(1, '#2D3532');
      ctx.fillStyle = metalL;
      ctx.fillRect(0, 86, leftDoorRight, h - 86);

      const metalR = ctx.createLinearGradient(rightDoorLeft, 0, w, 0);
      metalR.addColorStop(0, '#2D3532');
      metalR.addColorStop(1, '#181F1D');
      ctx.fillStyle = metalR;
      ctx.fillRect(rightDoorLeft, 86, w - rightDoorLeft, h - 86);

      // Door edge seam shadow
      ctx.strokeStyle = '#090D0C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftDoorRight, 86);
      ctx.lineTo(leftDoorRight, h);
      ctx.moveTo(rightDoorLeft, 86);
      ctx.lineTo(rightDoorLeft, h);
      ctx.stroke();

      // Overhead header bar & glowing red floor LED
      ctx.fillStyle = '#0E1311';
      ctx.fillRect(0, 0, w, 86);
      ctx.fillStyle = '#050706';
      ctx.fillRect(w / 2 - 86, 18, 172, 50);
      ctx.strokeStyle = '#333C39';
      ctx.strokeRect(w / 2 - 86, 18, 172, 50);

      ctx.fillStyle = st.redAlert ? '#EB4A3E' : '#D99D5B';
      ctx.font = '700 28px "Noto Sans SC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(st.floor, w / 2, 53);

      if (st.behindText) {
        ctx.fillStyle = 'rgba(10, 5, 5, 0.78)';
        ctx.fillRect(24, h - 50, w - 48, 32);
        ctx.fillStyle = '#F2C0BA';
        ctx.font = '600 13px "Noto Sans SC", monospace';
        ctx.fillText(st.behindText, w / 2, h - 29);
      }
      ctx.textAlign = 'left';

      // Flickering cabin light blackout pulses
      if (st.flicker && (st.tick % 9 === 0 || st.tick % 17 === 0)) {
        ctx.fillStyle = 'rgba(2, 4, 3, 0.78)';
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
      if (st.tick % 2 === 0) refreshNoise(28);
      drawGrain(ctx, w, h, 0.16);
      drawVignette(ctx, w, h, 0.62);
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();

    return {
      update(patch) { Object.assign(st, patch); if (reducedMotion) frame(); },
    };
  }

  /* =========================================================
     7. CHAPTER 10 (NEW) OPTICAL HALLUCINATION CALIBRATION TEST
     ========================================================= */
  function createOpticalTestRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const st = { mode: 'idle', countdown: 8, angle: 0, subliminal: '', flashInvert: false, tick: 0 };

    function frame() {
      st.tick += 1;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      if (st.mode === 'snap') {
        ctx.fillStyle = st.flashInvert ? '#EAE4E2' : '#030504';
        ctx.fillRect(0, 0, w, h);
        if (imgReady('climaxPeephole')) {
          ctx.save();
          if (st.flashInvert) ctx.filter = 'invert(1) contrast(1.6)';
          else ctx.filter = 'contrast(1.32) brightness(1.05)';
          const jx = (Math.random() - 0.5) * 14;
          const jy = (Math.random() - 0.5) * 12;
          const sz = Math.min(w, h) * 0.94;
          ctx.drawImage(IMGS.climaxPeephole, cx - sz / 2 + jx, cy - sz / 2 + jy, sz, sz);
          ctx.restore();
        }
        refreshNoise(64);
        drawGrain(ctx, w, h, 0.3);
      } else if (st.mode === 'afterimage') {
        ctx.fillStyle = '#060807';
        ctx.fillRect(0, 0, w, h);
        if (imgReady('climaxPeephole')) {
          ctx.save();
          ctx.globalAlpha = 0.22;
          ctx.filter = 'invert(1) blur(1.5px)';
          const sz = Math.min(w, h) * 0.88;
          ctx.drawImage(IMGS.climaxPeephole, cx - sz / 2, cy - sz / 2, sz, sz);
          ctx.restore();
        }
        ctx.fillStyle = '#E8ACA5';
        ctx.font = '600 18px "Noto Sans SC", serif';
        ctx.textAlign = 'center';
        ctx.fillText('校准通过 · 视网膜残留图像已写入（契合度 99.8%）', cx, h - 38);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#070A09';
        ctx.fillRect(0, 0, w, h);
        st.angle += st.mode === 'running' ? 0.045 : 0.008;

        // Hypnotic contracting monochrome optical rings & erratic skewed crosshairs
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 1; i <= 14; i++) {
          const rad = ((i * 28 - (st.angle * 35) % 28) + 28) % 410;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(215, 224, 218, 0.26)' : 'rgba(194, 75, 66, 0.22)';
          ctx.lineWidth = st.mode === 'running' ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.ellipse(0, 0, rad * 1.12, rad * 0.92, st.angle * (i % 2 === 0 ? 0.4 : -0.35), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Central pulsing fixation red dot
        const pulse = 5.5 + Math.sin(st.tick * 0.16) * 1.8;
        ctx.fillStyle = '#E0473C';
        ctx.beginPath();
        ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
        ctx.fill();

        if (st.mode === 'running') {
          ctx.fillStyle = 'rgba(232, 236, 233, 0.72)';
          ctx.font = '600 18px "Noto Sans SC", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`请死死盯住红点不要眨眼 · 0${st.countdown}`, cx, 42);
          if (st.subliminal) {
            ctx.fillStyle = 'rgba(218, 72, 62, 0.55)';
            ctx.font = '600 32px "Noto Serif SC", serif';
            ctx.fillText(st.subliminal, cx + (Math.random() - 0.5) * 260, cy + (Math.random() > 0.5 ? -105 : 125));
          }
          ctx.textAlign = 'left';
        }
      }

      drawVignette(ctx, w, h, 0.62);
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();

    return {
      update(patch) { Object.assign(st, patch); if (reducedMotion) frame(); },
    };
  }

  /* =========================================================
     8. CHAPTER 12 (NEW) FIRST-PERSON CORRIDOR WALK TOWARD 304
     ========================================================= */
  function createCorridorWalkRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const st = { step: 0, lookingBack: false, shake: 0, tick: 0 };

    function frame() {
      st.tick += 1;
      if (st.shake > 0) st.shake = Math.max(0, st.shake - 0.04);
      const w = canvas.width;
      const h = canvas.height;
      const shx = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 16 : 0;
      const shy = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 10 : 0;

      ctx.save();
      ctx.translate(shx, shy);
      ctx.fillStyle = '#050706';
      ctx.fillRect(-20, -20, w + 40, h + 40);

      if (imgReady('roomCorridor')) {
        const zoom = st.lookingBack ? 1.08 : (1.0 + st.step * 0.24);
        const tilt = st.lookingBack ? 0.045 : (st.step >= 3 ? -0.025 * (st.step - 2) : 0);
        const bright = Math.max(0.32, 0.94 - st.step * 0.12);
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(tilt);
        ctx.translate(-w / 2, -h / 2);
        ctx.filter = `brightness(${bright.toFixed(2)}) contrast(${(1.06 + st.step * 0.08).toFixed(2)})`;
        drawCover(ctx, IMGS.roomCorridor, w, h, zoom, 0.5, 0.5);
        ctx.restore();
      }

      if (st.lookingBack && st.step >= 1) {
        // Dark tall frozen silhouette standing closer in the dimming hall behind you!
        const scale = 0.55 + st.step * 0.28;
        ctx.save();
        ctx.filter = 'blur(2.5px)';
        ctx.fillStyle = 'rgba(4, 6, 5, 0.94)';
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.43, 22 * scale, 30 * scale, 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(w / 2 - 34 * scale, h * 0.43 + 26 * scale, 68 * scale, 220 * scale);
        ctx.restore();
      }

      // Chaotic scratch lines slashing across corridor at step >= 3
      if (st.step >= 3) {
        ctx.strokeStyle = 'rgba(210, 62, 54, 0.48)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < st.step * 2; i++) {
          const y = Math.random() * h;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y + (Math.random() - 0.5) * 40);
          ctx.stroke();
        }
      }

      ctx.restore();
      if (st.tick % 2 === 0) refreshNoise(32);
      drawGrain(ctx, w, h, 0.18 + st.step * 0.03);
      drawVignette(ctx, w, h, 0.62 + st.step * 0.05);
      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();

    return {
      update(patch) { Object.assign(st, patch); if (reducedMotion) frame(); },
    };
  }

  /* =========================================================
     9. CHAPTER 15 PHOTOREALISTIC 5-BEAT 02:30 ROOM 304 CLIMAX
     ========================================================= */
  function createClimaxRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const st = {
      active: false,
      mode: 'door', // 'door' | 'peephole' | 'jumpscare' | 'closet' | 'survived' | 'blackout'
      peepStage: 0, // 0=empty, 1=far shadow, 2=PRESSED FACE!
      shoesBlocking: false,
      wallPulse: 0,
      slotOpen: 0,
      slotTarget: 0,
      eyesAlpha: 0,
      eyesTarget: 0,
      closetOpen: 0,
      closetTarget: 0,
      invertFlash: false,
      shake: 0,
      mouseX: 0,
      mouseY: 0,
      t: 0,
    };

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    window.addEventListener('pointermove', (e) => {
      st.mouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      st.mouseY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    });

    function renderDoorScene(w, h) {
      const swayX = reducedMotion ? 0 : Math.sin(st.t * 0.72) * 5;
      const swayY = reducedMotion ? 0 : Math.cos(st.t * 0.55) * 3.5;
      const shX = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 28 : 0;
      const shY = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 18 : 0;

      ctx.save();
      ctx.translate(swayX + shX, swayY + shY);
      ctx.fillStyle = '#050706';
      ctx.fillRect(-30, -30, w + 60, h + 60);

      // Photorealistic textured dark wood Room 304 door photograph!
      if (imgReady('climaxDoor')) {
        drawCover(ctx, IMGS.climaxDoor, w, h, 1.04, 0.5, 0.5);
      }

      // Right-side 2.8m East wall warm crimson-orange pulse during Beat 3
      if (st.wallPulse > 0.02) {
        const wg = ctx.createRadialGradient(w * 0.90, h * 0.48, 20, w * 0.90, h * 0.48, w * 0.4);
        wg.addColorStop(0, `rgba(196, 62, 44, ${(st.wallPulse * 0.48).toFixed(2)})`);
        wg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, w, h);
      }

      // Shoe shadows blocking the amber floor gap beneath the door!
      if (st.shoesBlocking) {
        ctx.save();
        ctx.filter = 'blur(4px)';
        ctx.fillStyle = 'rgba(3, 4, 4, 0.92)';
        const floorY = h * 0.84;
        ctx.fillRect(w * 0.42, floorY - 8, w * 0.055, h * 0.16);
        ctx.fillRect(w * 0.525, floorY - 8, w * 0.055, h * 0.16);
        ctx.restore();
      }

      // 28x18cm Recessed Steel Meal Slot centered on the real wooden door
      const sw = Math.min(220, w * 0.24);
      const sh = sw * 0.46;
      const sx = (w - sw) / 2;
      const sy = h * 0.37;

      ctx.fillStyle = '#030504';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#565F5B';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, sy, sw, sh);

      if (st.eyesAlpha > 0.02 && imgReady('slotEyes')) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx + 2, sy + 2, sw - 4, sh - 4);
        ctx.clip();
        ctx.globalAlpha = st.eyesAlpha;
        const shiftX = st.mouseX * 11;
        const shiftY = st.mouseY * 6;
        ctx.drawImage(IMGS.slotEyes, sx - 16 + shiftX, sy - 8 + shiftY, sw + 32, sh + 16);
        ctx.fillStyle = 'rgba(235, 245, 240, 0.46)';
        ctx.beginPath();
        ctx.arc(sx + sw * 0.36 + shiftX * 0.85, sy + sh * 0.5 + shiftY * 0.85, 2.3, 0, Math.PI * 2);
        ctx.arc(sx + sw * 0.64 + shiftX * 0.85, sy + sh * 0.5 + shiftY * 0.85, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const flapH = sh * (1 - st.slotOpen);
      if (flapH > 1) {
        ctx.fillStyle = '#212725';
        ctx.fillRect(sx + 2, sy + 2, sw - 4, flapH - 2);
        ctx.strokeStyle = '#5B6561';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx + 2, sy + 2, sw - 4, flapH - 2);
      }

      ctx.restore();
    }

    function renderPeepholeScene(w, h) {
      // Circular brass door peephole! Stage 0 empty -> Stage 1 blurred far shadow -> Stage 2 FISHEYE FACE PRESSED ON GLASS!
      ctx.fillStyle = '#020303';
      ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.38;
      const cx = w / 2;
      const cy = h * 0.46;
      const shX = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 22 : 0;
      const shY = st.shake > 0 ? (Math.random() - 0.5) * st.shake * 16 : 0;

      ctx.save();
      ctx.translate(shX, shY);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      if (st.peepStage >= 2 && imgReady('climaxPeephole')) {
        ctx.drawImage(IMGS.climaxPeephole, cx - r * 1.06, cy - r * 1.06, r * 2.12, r * 2.12);
      } else if (imgReady('roomCorridor')) {
        ctx.save();
        ctx.filter = 'brightness(0.65) contrast(1.25)';
        drawCover(ctx, IMGS.roomCorridor, w, h, 1.35, 0.5, 0.5);
        ctx.restore();
        if (st.peepStage === 1) {
          ctx.save();
          ctx.filter = 'blur(4px)';
          ctx.fillStyle = 'rgba(4, 6, 5, 0.95)';
          ctx.beginPath();
          ctx.ellipse(cx, cy - r * 0.14, r * 0.16, r * 0.22, 0.12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(cx - r * 0.25, cy + r * 0.06, r * 0.5, r * 0.9);
          ctx.restore();
        }
      }
      ctx.restore();

      // Dusty brass circular aperture bezel
      ctx.strokeStyle = 'rgba(135, 108, 72, 0.55)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx + shX, cy + shY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    function renderJumpscare(w, h) {
      // Brand-new radial-zoom solarized dark-flash shock lunge!
      ctx.fillStyle = st.invertFlash ? '#EAE2DF' : '#030404';
      ctx.fillRect(0, 0, w, h);
      const jx = (Math.random() - 0.5) * 24;
      const jy = (Math.random() - 0.5) * 18;
      ctx.save();
      ctx.translate(jx, jy);
      if (imgReady('climaxSurge')) {
        ctx.filter = st.invertFlash ? 'invert(1) contrast(1.6)' : 'contrast(1.26) brightness(1.02)';
        drawCover(ctx, IMGS.climaxSurge, w, h, 1.15, 0.5, 0.48);
      }
      ctx.restore();
      refreshNoise(76);
      drawGrain(ctx, w, h, 0.36);
    }

    function renderClosetTwist(w, h) {
      // Brand-new pitch-dark 3 AM phone-flashlight spotlight on real clutching fingers & shadowed face!
      ctx.fillStyle = '#020303';
      ctx.fillRect(0, 0, w, h);
      if (imgReady('climaxBehind')) {
        const zoom = 1.0 + st.closetOpen * 0.26;
        const bright = 0.24 + st.closetOpen * 0.92;
        ctx.save();
        ctx.filter = `brightness(${bright.toFixed(2)}) contrast(1.2)`;
        drawCover(ctx, IMGS.climaxBehind, w, h, zoom, 0.49, 0.54);
        ctx.restore();
      }
    }

    function renderSurvived(w, h) {
      ctx.fillStyle = '#050706';
      ctx.fillRect(0, 0, w, h);
      if (imgReady('room304')) {
        ctx.save();
        ctx.filter = 'brightness(0.42) contrast(1.25)';
        drawCover(ctx, IMGS.room304, w, h, 1.04, 0.5, 0.5);
        ctx.restore();
      }
      // Faint red glowing bedroom LED clock permanently stuck at 02:30
      ctx.save();
      ctx.fillStyle = 'rgba(218, 66, 56, 0.82)';
      ctx.shadowColor = 'rgba(218, 66, 56, 0.7)';
      ctx.shadowBlur = 16;
      ctx.font = '700 42px "Noto Sans SC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('02:30', w / 2, h * 0.38);
      ctx.restore();
    }

    function frame() {
      if (!st.active) return;
      const w = canvas.width;
      const h = canvas.height;
      st.t += 0.02;
      st.slotOpen += (st.slotTarget - st.slotOpen) * 0.06;
      st.eyesAlpha += (st.eyesTarget - st.eyesAlpha) * 0.055;
      st.closetOpen += (st.closetTarget - st.closetOpen) * 0.032;
      if (st.wallPulse > 0) st.wallPulse = Math.max(0, st.wallPulse - 0.008);
      if (st.shake > 0) st.shake = Math.max(0, st.shake - 0.03);

      if (st.mode === 'door') renderDoorScene(w, h);
      else if (st.mode === 'peephole') renderPeepholeScene(w, h);
      else if (st.mode === 'jumpscare') renderJumpscare(w, h);
      else if (st.mode === 'closet') renderClosetTwist(w, h);
      else if (st.mode === 'survived') renderSurvived(w, h);
      else {
        ctx.fillStyle = '#030504';
        ctx.fillRect(0, 0, w, h);
      }

      if (st.mode !== 'blackout') {
        if (((st.t * 50) | 0) % 2 === 0) refreshNoise(28);
        drawGrain(ctx, w, h, 0.16);
        drawVignette(ctx, w, h, 0.64);
      }
      requestAnimationFrame(frame);
    }

    return {
      start() {
        resize();
        st.active = true;
        st.mode = 'door';
        st.peepStage = 0;
        st.shoesBlocking = false;
        st.wallPulse = 0;
        st.slotOpen = 0;
        st.slotTarget = 0;
        st.eyesAlpha = 0;
        st.eyesTarget = 0;
        st.closetOpen = 0;
        st.closetTarget = 0;
        st.invertFlash = false;
        st.shake = 0;
        frame();
      },
      stop() { st.active = false; },
      update(patch) { Object.assign(st, patch); },
    };
  }

  return {
    createChaosLinesEngine,
    createHeroAtmosphere,
    createSonarRenderer,
    createGalleryRenderer,
    createOscilloscope,
    createCCTVEngine,
    createElevatorRenderer,
    createOpticalTestRenderer,
    createCorridorWalkRenderer,
    createClimaxRenderer,
  };
})();
