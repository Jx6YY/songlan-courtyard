(() => {
  'use strict';

  const startTime = Date.now();
  const V = window.SonglanVisuals;

  const state = {
    currentAct: 1,
    currentRoom: 'morning',
    activeHotspot: 0,
    currentPhoto: 0,
    photoEnhanced: false,
    photosEnhancedCount: 0,
    sonarFoundPit: false,
    currentTape: 0,
    elevatorClicks: 0,
    elevatorHijacked: false,
    opticalDone: false,
    walkStep: 0,
    walkLookingBack: false,
    nightUnlocked: false,
    clippingsPeeled: 0,
    redactsRevealed: 0,
    draftsRevealed: 1,
    hotspotsViewed: new Set(['morning-0']),
    mutated: false,
    submitted: false,
    abortFailed: false,
    durationOverrideCount: 0,
    exitWhisperShown: false,
    midWhisperShown: false,
    deepWhisperShown: false,
    audioEnabled: false,
    visitorName: '',
    closetSecured: false,
    totalScrollPx: 0,
    sessionEvents: [],
    climaxTimers: [],
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatClock(date) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
  }

  function formatShortTime(date) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function formatDurationSpent() {
    const secs = Math.max(8, Math.floor((Date.now() - startTime) / 1000));
    return `${pad2(Math.floor(secs / 60))} 分 ${pad2(secs % 60)} 秒`;
  }

  function logEvent(text) {
    state.sessionEvents.push({ time: formatClock(new Date()), text });
  }

  const chaosLines = V.createChaosLinesEngine(document.getElementById('chaosLinesCanvas'));

  function triggerPageQuake(hard = false) {
    const cls = hard ? 'is-quake-hard' : 'is-quake-mild';
    document.body.classList.remove('is-quake-mild', 'is-quake-hard');
    void document.body.offsetWidth;
    document.body.classList.add(cls);
    chaosLines.burst(hard ? 1.4 : 0.65);
    setTimeout(() => document.body.classList.remove(cls), hard ? 620 : 350);
  }

  /* =========================================================
     UNREADABLE / CURSED TYPOGRAPHY ROTTER ("字体不可认", ZERO TOFU!)
     ========================================================= */
  const GARBLE_CHARS = ['█', '▓', '░', '╳', '╱', '╲', '╬', '※', '黶', '殗', '壈', '亾'];
  const GLYPH_CLASSES = ['glyph-flip', 'glyph-invert', 'glyph-stretch', 'glyph-blur', 'glyph-slice', 'glyph-crush'];

  function zalgoString(text, intensity = 1) {
    let out = '';
    for (const ch of text) {
      if (ch === ' ' || ch === '\n') {
        out += ch;
        continue;
      }
      if (Math.random() < (intensity >= 2 ? 0.24 : 0.14)) {
        out += GARBLE_CHARS[Math.floor(Math.random() * GARBLE_CHARS.length)];
      } else {
        out += ch;
      }
    }
    return out;
  }

  function rotElementToUnreadable(el, baseText, intensity = 1) {
    if (!el) return;
    el.classList.add('is-rot-readable');
    el.innerHTML = '';
    for (const ch of baseText) {
      const span = document.createElement('span');
      const roll = Math.random();
      if (ch !== ' ' && roll < (0.38 + intensity * 0.18)) {
        const cls = GLYPH_CLASSES[Math.floor(Math.random() * GLYPH_CLASSES.length)];
        span.className = `glyph-rot ${cls}`;
        span.textContent = (intensity >= 2 && Math.random() < 0.22)
          ? GARBLE_CHARS[Math.floor(Math.random() * GARBLE_CHARS.length)]
          : ch;
      } else {
        span.className = 'glyph-rot';
        span.textContent = ch;
      }
      el.appendChild(span);
    }
  }

  logEvent('访客打开松岚苑官网首页，初始戒备度评估：无防备。');

  /* =========================================================
     1. STEREO WEB AUDIO HORROR SYNTHESIZER + LIVE ANALYSER
     ========================================================= */
  const audio = (() => {
    let ctx = null;
    let masterGain = null;
    let ambientGain = null;
    let breezeGain = null;
    let droneGain = null;
    let heartbeatTimer = null;
    let analyser = null;
    let tapeBus = null;
    let tapeTimers = [];

    function ensureContext() {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume();
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;

      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;

      tapeBus = ctx.createGain();
      tapeBus.gain.value = 0.9;
      tapeBus.connect(analyser);
      analyser.connect(masterGain);
      masterGain.connect(ctx.destination);

      ambientGain = ctx.createGain();
      ambientGain.gain.value = 0.0001;
      ambientGain.connect(masterGain);

      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2) * 0.34;
      }
      const wind = ctx.createBufferSource();
      wind.buffer = buf;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 320;
      windFilter.Q.value = 0.9;
      breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.16;
      wind.connect(windFilter);
      windFilter.connect(breezeGain);
      breezeGain.connect(ambientGain);
      wind.start();

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 50;
      osc2.frequency.value = 51.8;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 135;
      droneGain = ctx.createGain();
      droneGain.gain.value = 0.002;
      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(droneGain);
      droneGain.connect(ambientGain);
      osc1.start();
      osc2.start();

      return true;
    }

    function connectPanned(node, panVal = 0, dest = null) {
      const target = dest || tapeBus;
      if (!target) return;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, panVal));
        node.connect(p);
        p.connect(target);
      } else {
        node.connect(target);
      }
    }

    function makeNoiseBurst(duration, filterFreq, q, gainPeak, panVal = 0, delay = 0, dest = null) {
      if (!ensureContext()) return;
      const t = ctx.currentTime + delay;
      const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < frames; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = filterFreq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.03, duration * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(f);
      f.connect(g);
      connectPanned(g, panVal, dest);
      src.start(t);
      src.stop(t + duration + 0.02);
    }

    function playKnock(count = 3, panVal = 0, volume = 0.34, delayOffset = 0) {
      if (!ensureContext()) return;
      for (let i = 0; i < count; i++) {
        const t = ctx.currentTime + delayOffset + i * 0.44;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.11);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(volume, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
        osc.connect(g);
        connectPanned(g, panVal);
        osc.start(t);
        osc.stop(t + 0.17);
        makeNoiseBurst(0.045, 760, 2.2, volume * 0.45, panVal, delayOffset + i * 0.44);
      }
    }

    function playFootstep(panVal = 0, volume = 0.18, delay = 0) {
      if (!ensureContext()) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(84, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      connectPanned(g, panVal);
      osc.start(t);
      osc.stop(t + 0.2);
      makeNoiseBurst(0.09, 420, 1.5, volume * 0.35, panVal, delay);
    }

    function playScratch(panVal = 0, delay = 0, volume = 0.16) {
      makeNoiseBurst(0.28, 2200, 4.5, volume, panVal, delay);
    }

    function playRumble(duration = 0.65, volume = 0.26) {
      if (!ensureContext()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(56, t);
      osc.frequency.exponentialRampToValueAtTime(26, t + duration);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 120;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(lp);
      lp.connect(g);
      connectPanned(g, 0);
      osc.start(t);
      osc.stop(t + duration + 0.05);
      makeNoiseBurst(duration * 0.7, 920, 0.9, volume * 0.65, 0, 0);
    }

    function playHeartbeat(volume = 0.16, dest = null) {
      if (!ensureContext()) return;
      const now = ctx.currentTime;
      [0, 0.23].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 58 : 48, now + offset);
        osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(volume * (idx === 0 ? 1 : 0.72), now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
        osc.connect(g);
        connectPanned(g, 0, dest || ambientGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.22);
      });
    }

    function playCctvAlert(intense = false) {
      if (!state.audioEnabled && !intense) return;
      if (!ensureContext()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = intense ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(intense ? 190 : 980, t);
      if (intense) osc.frequency.exponentialRampToValueAtTime(62, t + 0.55);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(intense ? 0.26 : 0.06, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (intense ? 0.65 : 0.12));
      osc.connect(g);
      connectPanned(g, 0);
      osc.start(t);
      osc.stop(t + (intense ? 0.7 : 0.14));
      if (intense) makeNoiseBurst(0.7, 1100, 0.7, 0.28, 0, 0);
    }

    function playShockStinger() {
      if (!ensureContext()) return;
      const t = ctx.currentTime;
      [64, 185, 428, 695].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.58, t + 0.95);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.08);
        osc.connect(g);
        connectPanned(g, 0);
        osc.start(t);
        osc.stop(t + 1.12);
      });
      makeNoiseBurst(0.9, 1550, 0.75, 0.32, 0, 0);
    }

    function playCreak(delay = 0) {
      if (!ensureContext()) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(510, t + 0.42);
      osc.frequency.linearRampToValueAtTime(290, t + 0.85);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 820;
      bp.Q.value = 6;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.92);
      osc.connect(bp);
      bp.connect(g);
      connectPanned(g, 0);
      osc.start(t);
      osc.stop(t + 0.95);
    }

    function stopTape() {
      tapeTimers.forEach((id) => clearTimeout(id));
      tapeTimers = [];
    }

    function playTape(idx, onSubtitle, onEnd) {
      stopTape();
      if (!ensureContext()) return;
      if (idx === 0) {
        onSubtitle('[20:00:01] 窗外湖面微风拂过白石栈桥，室内实测声压 22 dB。', false);
        makeNoiseBurst(5.2, 360, 0.9, 0.14, 0, 0);
        tapeTimers.push(setTimeout(() => onSubtitle('[20:00:04] 降噪基线稳定，无任何外界人声渗入。', false), 2600));
        tapeTimers.push(setTimeout(() => onEnd(), 5400));
      } else if (idx === 1) {
        onSubtitle('[00:45:00] 三楼东段走廊底噪平稳，18 dB。', false);
        makeNoiseBurst(7.5, 130, 1.5, 0.08, 0, 0);
        [-0.9, -0.65, -0.35, -0.1, 0.0].forEach((p, i) => playFootstep(p, 0.14 + i * 0.035, 1.3 + i * 0.85));
        tapeTimers.push(setTimeout(() => onSubtitle('[00:45:02] 检测到赤足湿脚步声，正自左侧走廊缓缓靠近 304 室门外……', false), 1500));
        tapeTimers.push(setTimeout(() => {
          onSubtitle('[00:45:06] 脚步声停在拾音器正前方。捕捉到极近距离的缓慢吸气声。', true);
          makeNoiseBurst(1.6, 620, 2.6, 0.16, 0.05, 0);
        }, 5700));
        tapeTimers.push(setTimeout(() => onEnd(), 7800));
      } else if (idx === 2) {
        onSubtitle('[02:30:01] 304 室东侧墙体内侧传出规律刮擦声，像在数数。', false);
        for (let i = 0; i < 6; i++) playScratch(-0.45, 0.35 + i * 0.56, 0.15);
        tapeTimers.push(setTimeout(() => onSubtitle('[02:30:04] 刮擦声骤然停止。门外陷入死寂……', true), 3800));
        tapeTimers.push(setTimeout(() => {
          onSubtitle('[02:30:06] 警告：房门外侧传来三声重敲（规程规定值班员绝不敲第三下）。', true);
          playKnock(3, 0, 0.42, 0);
        }, 5700));
        tapeTimers.push(setTimeout(() => onEnd(), 7700));
      } else if (idx === 3) {
        onSubtitle('[03:52:00] 接入未授权三楼走廊公共广播频道……', true);
        const t = ctx.currentTime;
        [440, 554.37, 329.63].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + i * 0.55);
          osc.frequency.linearRampToValueAtTime(freq * 0.96, t + i * 0.55 + 0.5);
          g.gain.setValueAtTime(0.0001, t + i * 0.55);
          g.gain.linearRampToValueAtTime(0.14, t + i * 0.55 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.55 + 0.52);
          osc.connect(g);
          connectPanned(g, 0);
          osc.start(t + i * 0.55);
          osc.stop(t + i * 0.55 + 0.55);
        });
        makeNoiseBurst(8.2, 920, 1.4, 0.1, 0, 1.6);
        tapeTimers.push(setTimeout(() => onSubtitle('[03:52:02] “各位住户请注意……请勿回应今晚门外的任何点名。”', true), 1900));
        tapeTimers.push(setTimeout(() => onSubtitle('[03:52:05] “刚才站在门外呼唤你名字的声音，与你本人完全一致。”', true), 4700));
        tapeTimers.push(setTimeout(() => onSubtitle('[03:52:08] “重复：三楼走廊今晚没有安排值班巡检员。”', true), 7200));
        tapeTimers.push(setTimeout(() => onEnd(), 9400));
      } else if (idx === 4) {
        onSubtitle('[04:08:00] 接触式拾音器紧贴 304 室东侧石膏墙，表面温度 36.7 °C。', false);
        for (let b = 0; b < 5; b++) tapeTimers.push(setTimeout(() => playHeartbeat(0.32, tapeBus), b * 1150));
        tapeTimers.push(setTimeout(() => onSubtitle('[04:08:02] 墙体内部捕捉到缓慢且重叠的低频心搏声，至少来自三具不同胸腔。', true), 2100));
        tapeTimers.push(setTimeout(() => {
          onSubtitle('[04:08:05] 警告：石膏墙正内侧紧贴拾音器传来三下急促指节叩击。', true);
          playKnock(3, 0.72, 0.36, 0);
        }, 4800));
        tapeTimers.push(setTimeout(() => onEnd(), 6800));
      }
    }

    function setStage(act) {
      if (!ctx || !state.audioEnabled) return;
      const now = ctx.currentTime;
      const breezeTarget = act <= 3 ? 0.17 : act <= 5 ? 0.08 : 0.02;
      const droneTarget = act <= 3 ? 0.004 : act <= 5 ? 0.045 : act <= 9 ? 0.1 : 0.17;
      breezeGain.gain.cancelScheduledValues(now);
      breezeGain.gain.linearRampToValueAtTime(breezeTarget, now + 1.1);
      droneGain.gain.cancelScheduledValues(now);
      droneGain.gain.linearRampToValueAtTime(droneTarget, now + 1.1);

      if (act >= 6 && !heartbeatTimer) {
        heartbeatTimer = setInterval(() => {
          if (state.audioEnabled && state.currentAct >= 6) playHeartbeat(state.currentAct >= 10 ? 0.25 : 0.14);
        }, 1350);
      } else if (act < 6 && heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function toggleAmbient() {
      if (!ensureContext()) return false;
      state.audioEnabled = !state.audioEnabled;
      const now = ctx.currentTime;
      ambientGain.gain.cancelScheduledValues(now);
      ambientGain.gain.linearRampToValueAtTime(state.audioEnabled ? 0.9 : 0.0001, now + 0.45);
      if (state.audioEnabled) setStage(state.currentAct);
      return state.audioEnabled;
    }

    return {
      toggleAmbient, setStage, playTape, stopTape, playScratch, playKnock,
      playFootstep, playCreak, playRumble, playCctvAlert, playShockStinger,
      getAnalyser: () => analyser,
    };
  })();

  /* =========================================================
     2. CHAPTERS 1-2: HERO, ROOMS & BLUEPRINT
     ========================================================= */
  const heroAtmo = V.createHeroAtmosphere(document.getElementById('heroAtmosphereCanvas'));

  const ROOMS = {
    morning: {
      name: '晨光单人间（二层）',
      photo: 'assets/room-morning.jpg',
      alt: '浅灰石灰岩与木质地板的晨光单人间实景',
      caption: '二层南向 · 建筑面积 42 平方米 · 全景密封落地窗与东侧检修夹层',
      summary: '浅灰石灰岩墙面与原木地板构筑出温和的日间光线，所有家居边角均做圆弧收口，适合初次入住的独居者逐步卸下外界疲惫。',
      hotspots: [
        { x: 46, y: 9, title: '全景密封落地窗', body: '采用三层夹胶防撞玻璃，全扇不可外推开启。既隔绝夜间湖面湿气，也防止住户在意识模糊时靠近深水区。' },
        { x: 20, y: 65, title: '无反光卫浴与卧区', body: '室内不设任何玻璃镜面与抛光金属，全部改以哑光石材饰面。多数住户在入住第三周后会对镜中面容产生陌生感，取消镜面可减少起夜惊恐。' },
        { x: 74, y: 91, title: '单向静音磁吸门锁', body: '房门配备阻尼闭门器与单向静默锁芯。室内侧把手于 21:30 后自动进入空转保护状态，仅可从走廊外侧开启。' },
        { x: 51, y: 91, title: '玄关静音递餐口', body: '入户门侧墙设 28×18 厘米双层暗格，三餐均由此处送入。全程无需开门，请勿在暗格开启时俯身向门外窥视。' },
        { x: 88, y: 34, title: '2.8 米东侧封闭夹层', body: '建筑外廓宽 12.0 米，室内净宽 9.2 米，东侧预留 2.8 米完全封闭夹层。深夜若听见墙体内部传出指甲刮擦或缓慢搏动，切勿敲墙回应。' },
      ],
    },
    corridor: {
      name: '临水套房与静音走廊（二层西段）',
      photo: 'assets/room-corridor.jpg',
      alt: '微弱琥珀色壁灯照亮的安静极简住宅走廊',
      caption: '二层西向 · 建筑面积 58 平方米 · 双层吸音隔墙与 8 流明暗琥珀地灯',
      summary: '走廊采用等距平开门与漫反射壁灯设计，全天候维持柔和低照度，确保住户在室内几乎察觉不到任何邻里呼救或动静。',
      hotspots: [
        { x: 46, y: 9, title: '深灰高密度吸音墙', body: '隔墙内置双层岩棉，室外无法听见任何室内人声。即便深夜在屋内竭力大喊，走廊分贝仪读数也不会超过 18 分贝。' },
        { x: 16, y: 34, title: '独立低频通风暗井', body: '新风管道每晚 02:00 进行换气，偶尔会夹带类似远处亲人轻唤乳名的气流回声，请不要对着出风口答话。' },
        { x: 74, y: 91, title: '走廊暗琥珀地灯', body: '21:30 起全楼切换为 8 流明暗琥珀色照明。若门缝暖光被双脚黑影遮挡超过十秒，请保持闭眼平躺，切勿突然拉门。' },
        { x: 51, y: 91, title: '单向门禁权限', body: '走廊尽头设静音门禁，住户门卡仅限前往公共阅览室与南岸栈桥，不包含地下一层及正门外侧离园通道。' },
        { x: 88, y: 34, title: '夹层恒温监测口', body: '东侧夹层常年维持 36.5 摄氏度恒温。建筑部门已封死全部内侧检修孔，严禁住户私自测量墙体厚度。' },
      ],
    },
    room304: {
      name: '304 静思间（三层东端 · 当前空置）',
      photo: 'assets/room-304.jpg',
      alt: '三层东端 304 静思间夜间低照度实景',
      caption: '三层东端 · 建筑面积 46 平方米 · 上月已完成消杀与床头石膏覆涂',
      summary: '全园最安静的一间独立居所，毗邻老柏树林与封闭夹层。原住户已于上月凌晨四点完成交接，目前黄铜名牌槽已清空，正等待您的姓氏刻片。',
      hotspots: [
        { x: 46, y: 9, title: '双层磁吸遮光内帘', body: '三层东侧紧邻老柏树林，雨夜玻璃外侧偶有刮擦痕迹。入夜前请务必扣紧遮光帘两侧磁扣，切勿拉开核实窗外。' },
        { x: 59, y: 28, title: '床头覆涂石膏墙面', body: '上月空房重置时，维修组已将床头原有抓痕用同色石膏重新覆涂。光线极暗时仍隐约可见纹理。' },
        { x: 16, y: 34, title: '已断线的应急呼叫键', body: '根据维护记录，304 室呼叫键已于 2024 年 11 月剪断铜线，按下后仅播放十秒安抚白噪音。' },
        { x: 74, y: 91, title: '预留黄铜名牌槽', body: '门外铭牌槽已擦拭完毕。系统显示，您的本次访问记录已自动预填至 304 室候选序列。' },
        { x: 88, y: 34, title: '主卧衣柜与夹层暗门', body: '衣柜背板紧贴东侧 2.8 米封闭夹层。凌晨入睡前请确认衣柜锁扣完全合拢；若听见柜内衣架轻晃，切勿忽视。' },
      ],
    },
  };

  const roomPhoto = document.getElementById('roomPhoto');
  const roomCaption = document.getElementById('roomCaption');
  const roomName = document.getElementById('roomName');
  const roomSummary = document.getElementById('roomSummary');
  const hotspotLayer = document.getElementById('hotspotLayer');
  const hotspotMeta = document.getElementById('hotspotMeta');
  const hotspotTitle = document.getElementById('hotspotTitle');
  const hotspotBody = document.getElementById('hotspotBody');

  function renderHotspotDetail(roomKey, idx) {
    const room = ROOMS[roomKey];
    const spot = room.hotspots[idx];
    state.activeHotspot = idx;
    state.hotspotsViewed.add(`${roomKey}-${idx}`);
    hotspotMeta.textContent = `结构标注 ${idx + 1} / ${room.hotspots.length}`;
    hotspotTitle.textContent = spot.title;
    hotspotBody.textContent = spot.body;
    hotspotLayer.querySelectorAll('.hotspot-pin').forEach((pin, i) => {
      pin.classList.toggle('is-active', i === idx);
      pin.setAttribute('aria-pressed', String(i === idx));
    });
    if (state.hotspotsViewed.size >= 3 && !state.midWhisperShown) {
      state.midWhisperShown = true;
      showWhisper('您刚刚反复查看了东侧 2.8 米夹层与递餐口说明。住满两周后，大家都会习惯墙里的温度。');
      logEvent(`访客细致核查了「${spot.title}」建筑细节。`);
    }
  }

  function renderRoom(roomKey) {
    const room = ROOMS[roomKey];
    state.currentRoom = roomKey;
    roomPhoto.src = room.photo;
    roomPhoto.alt = room.alt;
    roomCaption.textContent = room.caption;
    roomName.textContent = room.name;
    roomSummary.textContent = room.summary;
    document.querySelectorAll('.room-tab').forEach((tab) => {
      const active = tab.dataset.room === roomKey;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    hotspotLayer.innerHTML = '';
    room.hotspots.forEach((spot, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-pin' + (idx === 0 ? ' is-active' : '');
      btn.style.left = `${spot.x}%`;
      btn.style.top = `${spot.y}%`;
      btn.textContent = String(idx + 1);
      btn.setAttribute('aria-label', `查看${spot.title}`);
      btn.setAttribute('aria-pressed', String(idx === 0));
      btn.addEventListener('click', () => renderHotspotDetail(roomKey, idx));
      hotspotLayer.appendChild(btn);
    });
    renderHotspotDetail(roomKey, 0);
    if (roomKey === 'room304') logEvent('访客点开了「304 静思间」空置详情。');
  }

  document.querySelectorAll('.room-tab').forEach((t) => t.addEventListener('click', () => renderRoom(t.dataset.room)));
  renderRoom('morning');

  /* =========================================================
     3. CHAPTER 3: HYDROGRAPHIC LAKEBED SONAR
     ========================================================= */
  const sonarRenderer = V.createSonarRenderer(document.getElementById('sonarCanvas'));
  const sonarRange = document.getElementById('sonarRange');
  const sonarDistVal = document.getElementById('sonarDistVal');
  const sonarDepthVal = document.getElementById('sonarDepthVal');
  const sonarTempVal = document.getElementById('sonarTempVal');
  const sonarEchoVal = document.getElementById('sonarEchoVal');
  const sonarNote = document.getElementById('sonarNote');

  function updateSonar(pct) {
    sonarRenderer.setProbe(pct);
    sonarDistVal.textContent = `${(pct * 0.34).toFixed(1)} 米`;
    if (pct < 52) {
      sonarDepthVal.textContent = `${(1.5 + (pct / 100) * 12.5).toFixed(1)} 米`;
      sonarDepthVal.classList.remove('is-alert');
      sonarTempVal.textContent = '12.1 °C';
      sonarEchoVal.textContent = '正常泥沙湖床';
      sonarEchoVal.classList.remove('is-alert');
      sonarNote.textContent = '近岸水域平缓清澈，适宜傍晚沿白石步道静步。试着把探头继续向右拖过 18 米栈桥尽头。';
      sonarNote.classList.remove('is-alert');
    } else {
      sonarDepthVal.textContent = '41.6 米（垂直断崖）';
      sonarDepthVal.classList.add('is-alert');
      sonarTempVal.textContent = '34.8 °C（底部异常发热）';
      sonarEchoVal.textContent = '异常直立回波 × 39';
      sonarEchoVal.classList.add('is-alert');
      sonarNote.textContent = '水文局批注：栈桥尽头下方存在一处非自然形成的 41.6 米垂直矩形深井，井底整齐直立着 39 个成年人高度的静止物体，脚部均沉入淤泥，面朝南岸主楼方向。';
      sonarNote.classList.add('is-alert');
      if (!state.sonarFoundPit) {
        state.sonarFoundPit = true;
        logEvent('访客拖动湖底声呐发现了栈桥尽头 -41.6 米深井与 39 个直立回波。');
        if (state.audioEnabled) audio.playCctvAlert(false);
      }
    }
  }
  sonarRange.addEventListener('input', () => updateSonar(Number(sonarRange.value)));
  updateSonar(18);

  /* =========================================================
     4. CHAPTER 4: DOCUMENTARY FILM GALLERY
     ========================================================= */
  const PHOTOS = [
    { date: '2024.04.12 · 编号 SL-01', title: '晨雾中的南岸白石码头', caption: '清晨六时三十分摄于南岸栈桥外侧，建筑倒映在平静的青岚湖面上。', anomaly: '异常水温复核：白石栈桥东端常年存在一块冬季不结冰的暗水区域，正下方即为声呐测得的 -41.6 米垂直竖井。' },
    { date: '2024.11.08 · 编号 SL-02', title: '东侧 2.8 米空白墙体热成像巡检', caption: '表面上看只是一面粉刷平整的 304 室东侧哑光石膏墙。点击右侧按钮可切换为当日工程部拍摄的 FLIR 红外热成像画面。', anomaly: 'FLIR 热成像结果（36.7 °C）：空房室温仅 8.4 °C，唯独东侧 2.8 米封闭夹层内部浮现出两具人体热源轮廓，以及十根紧贴石膏内侧向外按压的滚烫手指。' },
    { date: '2025.01.18 · 编号 SL-03', title: '304 室深夜走廊门缝原片', caption: '凌晨一时巡检员在暗光走廊随手拍下的 304 室门外照，房门虚掩着一道漆黑缝隙。', anomaly: '2.1 倍暗部闪光放大结果：漆黑门缝低处有一张极度苍白、几乎横倒贴地的脸正透过门缝一动不动地仰望走廊，惨白手指紧扣木门边缘。' },
    { date: '2025.07.29 · 编号 SL-04', title: '三层雨夜密封玻璃外侧', caption: '台风夜摄于三层东端 304 室室内，距地面十米高，窗外没有任何阳台或落脚点。', anomaly: '高对比曝光结果：密封玻璃外侧水雾上印着多只向下拖拽滑动的苍白掌印，还有从玻璃外面用手指反着写下的两个字：“救我”。' },
    { date: '2026.03.11 · 编号 SL-05', title: '旧档室遗留的被划毁拍立得', caption: '保洁组在 304 室旧床垫夹缝中发现的一张褪色即时成像照片，底部留有凌乱手写字迹。', anomaly: '局部放大检验：照片人物的头部药膜层被人用指甲或锐器疯狂划烂至露出纸基，下方手写字警告：“不要留下任何正面照片”。' },
    { date: '2026.11.02 · 编号 SL-06', title: 'B1 电梯失联瞬间轿厢监控抓拍', caption: '某晚 04:02 静音电梯在无人呼叫的情况下自行下行至地下一层，轿厢内空无一人。', anomaly: '暗部增亮结果：楼层红字已跳变为无法识别的“B?”，磨砂电梯门外紧贴着一道异常修长的漆黑身影，两只苍白手掌正平贴在门玻璃外侧。' },
  ];

  const galleryRenderer = V.createGalleryRenderer(document.getElementById('galleryCanvas'));
  const filmDate = document.getElementById('filmDate');
  const filmTitle = document.getElementById('filmTitle');
  const filmCaption = document.getElementById('filmCaption');
  const filmAnomaly = document.getElementById('filmAnomaly');
  const filmEnhanceBtn = document.getElementById('filmEnhanceBtn');

  function renderGalleryState() {
    const p = PHOTOS[state.currentPhoto];
    filmDate.textContent = p.date;
    filmTitle.textContent = p.title;
    filmCaption.textContent = p.caption;
    filmEnhanceBtn.setAttribute('aria-pressed', String(state.photoEnhanced));
    filmEnhanceBtn.textContent = state.currentPhoto === 1
      ? (state.photoEnhanced ? '切回可见光原片' : '切换 FLIR 红外热成像')
      : (state.photoEnhanced ? '恢复原始暗部曝光' : '提高暗部曝光 / 局部核查');
    filmAnomaly.textContent = p.anomaly;
    filmAnomaly.hidden = !state.photoEnhanced;
    galleryRenderer.render(state.currentPhoto, state.photoEnhanced);
  }

  document.querySelectorAll('.strip-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.currentPhoto = Number(btn.dataset.photo);
      state.photoEnhanced = false;
      document.querySelectorAll('.strip-item').forEach((b) => {
        const active = Number(b.dataset.photo) === state.currentPhoto;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderGalleryState();
    });
  });

  filmEnhanceBtn.addEventListener('click', () => {
    state.photoEnhanced = !state.photoEnhanced;
    if (state.photoEnhanced) {
      state.photosEnhancedCount += 1;
      audio.playScratch(0.2, 0, 0.09);
      logEvent(`访客核查了档案影像「${PHOTOS[state.currentPhoto].title}」。`);
    }
    renderGalleryState();
  });
  renderGalleryState();

  /* =========================================================
     5. CHAPTER 5: ACOUSTICS LAB
     ========================================================= */
  const TAPES = [
    { title: '样本 01 · 湖畔晚风与林间虫鸣', desc: '20:00 标准降噪基线样本，窗外微风经三层夹胶玻璃过滤后仅余柔和低频。' },
    { title: '样本 02 · 三楼走廊声学底噪测试', desc: '00:45 吊顶拾音器录制（双耳立体声）。原本空无一人的走廊出现了赤足声源移动。' },
    { title: '样本 03 · 304 室门内拾音（异常留档）', desc: '02:30 录自 304 室床头上方。请留意刮擦停止后紧接而来的敲门次数。' },
    { title: '样本 04 · 未授权走廊广播拦截录音', desc: '03:52 中控室截获的一段来源不明的广播信号，值班记录显示当晚广播主机断电。' },
    { title: '样本 05 · 东侧 2.8m 夹层贴墙接触拾音', desc: '04:08 使用接触式麦克风紧贴 304 室东侧温热石膏墙录制。请仔细辨认墙体内部的声音。' },
  ];

  V.createOscilloscope(document.getElementById('oscilloscopeCanvas'), audio.getAnalyser);
  const tapeTitle = document.getElementById('tapeTitle');
  const tapeDesc = document.getElementById('tapeDesc');
  const playTapeBtn = document.getElementById('playTapeBtn');
  const tapeTranscript = document.getElementById('tapeTranscript');
  let tapePlaying = false;

  function selectTape(idx) {
    audio.stopTape();
    tapePlaying = false;
    playTapeBtn.textContent = '播放此段拾音';
    state.currentTape = idx;
    tapeTitle.textContent = TAPES[idx].title;
    tapeDesc.textContent = TAPES[idx].desc;
    tapeTranscript.innerHTML = '<p class="transcript-line">准备就绪。点击上方按钮开始监听当前拾音通道。</p>';
    document.querySelectorAll('.tape-row').forEach((r) => {
      const active = Number(r.dataset.tape) === idx;
      r.classList.toggle('is-active', active);
      r.setAttribute('aria-selected', String(active));
    });
  }

  document.querySelectorAll('.tape-row').forEach((r) => r.addEventListener('click', () => selectTape(Number(r.dataset.tape))));
  playTapeBtn.addEventListener('click', () => {
    if (tapePlaying) {
      audio.stopTape();
      tapePlaying = false;
      playTapeBtn.textContent = '播放此段拾音';
      return;
    }
    tapePlaying = true;
    playTapeBtn.textContent = '停止监听';
    tapeTranscript.innerHTML = '';
    logEvent(`访客监听了声学样本「${TAPES[state.currentTape].title}」。`);
    audio.playTape(
      state.currentTape,
      (line, isAlert) => {
        const p = document.createElement('p');
        p.className = 'transcript-line' + (isAlert ? ' is-alert' : '');
        p.textContent = line;
        tapeTranscript.appendChild(p);
      },
      () => {
        tapePlaying = false;
        playTapeBtn.textContent = '重新播放此段拾音';
      }
    );
  });

  /* =========================================================
     6. CHAPTER 6: LIVE INFRARED CCTV
     ========================================================= */
  const CAM_META = ['CAM-01 · 南岸码头东端', 'CAM-02 · 三楼东段走廊', 'CAM-03 · 304 室内部（空置）', 'CAM-04 · 地下封闭夹层 B1'];
  const cctvCamLabel = document.getElementById('cctvCamLabel');
  const cctvStatusLabel = document.getElementById('cctvStatusLabel');
  const cctvLogLine = document.getElementById('cctvLogLine');

  const cctv = V.createCCTVEngine(document.getElementById('cctvCanvas'), (type, payload) => {
    if (type === 'cam2-jumpscare') {
      cctvCamLabel.textContent = CAM_META[1];
      audio.playCctvAlert(true);
      triggerPageQuake(true);
      cctvStatusLabel.textContent = '严重告警 · 目标距镜头 0.3 米';
      cctvLogLine.textContent = '警告：三楼走廊不明目标已贴近镜头正前方！系统正在尝试切断信号……';
      logEvent('访客反复切回 CAM-02 走廊监控，触发镜头近距离遮挡告警。');
    } else if (type === 'cam2-dead') {
      cctvCamLabel.textContent = CAM_META[1];
      cctvStatusLabel.textContent = '信号中断 · 镜头被遮挡';
      cctvLogLine.textContent = 'CAM-02 画面已彻底丢失。它现在就站在 304 室房门外。';
    } else if (type === 'cam-switch') {
      const { cam, visits, cam2Dead } = payload;
      cctvCamLabel.textContent = CAM_META[cam];
      if (cam === 0) {
        cctvStatusLabel.textContent = visits >= 2 ? '红外夜视 · 检测到异常移动' : '红外夜视 · 信号正常';
        cctvLogLine.textContent = visits === 1 ? '南岸湖面雾气较重，未见人员活动。'
          : visits === 2 ? '告警：栈桥台阶上出现一名浑身滴水的静止人形，正朝主楼方向迈步。'
            : '异常：码头目标已消失，湿脚印一路延伸至一楼大厅门禁处。';
      } else if (cam === 1) {
        if (cam2Dead) {
          cctvStatusLabel.textContent = '信号中断 · 镜头被遮挡';
          cctvLogLine.textContent = 'CAM-02 无法恢复。不要再切换到这里了。';
        } else if (visits === 1) {
          cctvStatusLabel.textContent = '红外夜视 · 走廊静默';
          cctvLogLine.textContent = '三楼东段走廊空无一人。切换至其他机位再切回可刷新最新画面。';
        } else if (visits === 2) {
          audio.playCctvAlert(false);
          cctvStatusLabel.textContent = '红外夜视 · 远处发现静止目标';
          cctvLogLine.textContent = '走廊尽头 16.4 米处出现一名身形瘦高者，未佩戴值班工牌。';
        } else if (visits === 3) {
          audio.playCctvAlert(false);
          triggerPageQuake(false);
          cctvStatusLabel.textContent = '告警 · 目标距离缩短至 5.8 米';
          cctvLogLine.textContent = '它向前逼近了十米。头部向右侧歪斜，红外反射确认双眼始终锁定镜头。';
        }
      } else if (cam === 2) {
        cctvStatusLabel.textContent = visits >= 2 ? '红外夜视 · 室内存在异常承重' : '红外夜视 · 空置待入住';
        cctvLogLine.textContent = visits === 1 ? '304 室床铺平整，衣柜门处于闭合状态。'
          : visits === 2 ? '异常：空置房间内无人可见，但床垫中央缓慢凹陷下去，压力传感器读数 64.2 千克。'
            : '告警：主卧衣柜门已从内部被苍白手指推开一道缝隙。';
      } else if (cam === 3) {
        audio.playCctvAlert(false);
        cctvStatusLabel.textContent = '越权接入 · 红外热源计数 128';
        cctvLogLine.textContent = '地下夹层 B1 漆黑无光，但红外与热源复合追踪框瞬间锁定了 128 个贴墙直立的温热目标。';
        logEvent('访客强行接入了未开放的地下夹层 B1 红外监控。');
      }
    }
  });

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.cam);
      document.querySelectorAll('.cam-btn').forEach((b) => {
        const active = Number(b.dataset.cam) === idx;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      cctv.selectCamera(idx);
    });
  });

  /* =========================================================
     7. CHAPTER 7: PEEL-BACK RETRACTED NEWS CLIPPINGS
     ========================================================= */
  document.querySelectorAll('.peel-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = document.getElementById(btn.dataset.target);
      if (!box) return;
      const opening = box.hidden;
      box.hidden = !opening;
      btn.setAttribute('aria-expanded', String(opening));
      if (opening) {
        state.clippingsPeeled += 1;
        btn.textContent = '收起被撤稿件';
        audio.playScratch(-0.2, 0, 0.14);
        triggerPageQuake(false);
        if (state.clippingsPeeled === 1) logEvent('访客撕开了公关沿革覆盖层，翻阅了被撤稿失踪报道。');
      } else {
        btn.textContent = '撕开公关覆盖层，查看原始档';
      }
    });
  });

  /* =========================================================
     8. CHAPTER 8 (NEW): RUNAWAY SILENT ELEVATOR (3F -> B1 -> B4 -> B?)
     ========================================================= */
  const elevRenderer = V.createElevatorRenderer(document.getElementById('elevatorCanvas'));
  const elevatorFloorLed = document.getElementById('elevatorFloorLed');
  const elevatorStatus = document.getElementById('elevatorStatus');
  const elevAlarmBtn = document.getElementById('elevAlarmBtn');

  function runElevatorHijack() {
    if (state.elevatorHijacked) return;
    state.elevatorHijacked = true;
    logEvent('静音电梯失去控制，强行将访客拖入地下 B1 至 B4 封闭层。');

    const stops = [
      { ms: 0, fl: '▼ B1', gap: 0.42, red: true, flick: true, shake: 0.65, msg: '警告：电梯无视按键自行下行至 B1 档案层！门缝外站满穿着灰大衣的静止人影。', behind: 'B1 · 128 具旧载体暂存区' },
      { ms: 2100, fl: '▼ B2', gap: 0.58, red: true, flick: true, shake: 0.85, msg: 'B2 恒温夹层总控室。灼热的潮湿空气涌进轿厢，听见整面墙同时传出低沉搏动。', behind: 'B2 · 2.8m 夹层 36.7°C 循环泵' },
      { ms: 4300, fl: '▼ B4', gap: 0.72, red: true, flick: true, shake: 1.0, msg: 'B4（-41.6 米湖底竖井侧门）。冰冷湖水渗入脚踝，三十九道黑影正抬头望向轿厢。', behind: 'B4 · 青岚湖底竖井接口' },
      { ms: 6500, fl: '3F · 304', gap: 0, red: false, flick: false, shake: 0.4, msg: '缆绳骤然拉升将你甩回三层东端。门外的黄铜牌上写着：304 室。', behind: '已送达指定房门外' },
    ];

    stops.forEach((s, i) => {
      setTimeout(() => {
        elevatorFloorLed.textContent = s.fl;
        elevatorStatus.textContent = s.msg;
        elevRenderer.update({ floor: s.fl, gapTarget: s.gap, redAlert: s.red, flicker: s.flick, shake: s.shake, behindText: s.behind });
        if (i < 3) {
          audio.playRumble(0.6, 0.25);
          triggerPageQuake(i === 2);
          if (i === 1) audio.playCreak(0.1);
        } else {
          audio.playKnock(2, 0, 0.28);
        }
      }, s.ms);
    });
  }

  document.querySelectorAll('.elev-btn[data-floor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fl = btn.dataset.floor;
      document.querySelectorAll('.elev-btn[data-floor]').forEach((b) => b.classList.toggle('is-active', b === btn));
      state.elevatorClicks += 1;
      if (fl === 'B1' || state.elevatorClicks >= 2) {
        runElevatorHijack();
      } else {
        elevatorFloorLed.textContent = fl;
        elevRenderer.update({ floor: fl, gapTarget: 0.12, redAlert: false, flicker: false, behindText: '' });
        elevatorStatus.textContent = fl === '2F' ? '二层阅览室灯光昏暗，六张椅子全部面向电梯口摆放。' : '一楼大厅空无一人，正门外侧已由铁链反锁。';
      }
    });
  });

  elevAlarmBtn.addEventListener('click', () => {
    audio.playScratch(0, 0, 0.2);
    triggerPageQuake(false);
    elevAlarmBtn.textContent = '呼叫线路已剪断（仅余滋滋电流）';
    elevatorStatus.textContent = '听筒里没有值班员，只有一个人紧贴着话筒模仿你的呼吸声。';
  });

  /* =========================================================
     9. CHAPTER 9: REDACTED FILES + LIN'S UNSENT PHONE DRAFTS
     ========================================================= */
  const heroTitle = document.getElementById('heroTitle');
  const heroSubtitle = document.getElementById('heroSubtitle');
  const heroCta = document.getElementById('heroCta');
  const spacesHeading = document.getElementById('spacesHeading');
  const galleryHeading = document.getElementById('galleryHeading');
  const linQuote = document.getElementById('linQuote');
  const conciergeStatus = document.getElementById('conciergeStatus');

  function triggerFullGaslighting() {
    if (state.mutated) return;
    state.mutated = true;
    document.body.classList.add('is-mutated');
    heroAtmo.setMutated(true);
    document.title = '松岚苑 · 304 室等你回房';

    heroTitle.textContent = '把你留在安静里';
    heroSubtitle.textContent = '松岚苑坐落于青岚湖南岸，单向闭锁、全时静默与专人看护，确保你再也不用回到外面，也不会有任何人找到这里。';
    heroCta.textContent = '立刻前往 304 室';
    heroCta.setAttribute('href', '#intake');
    spacesHeading.textContent = '为你量身封闭的起居牢笼';
    galleryHeading.textContent = '他们消失前留下的最后物证';
    conciergeStatus.textContent = '三层东端门外值守中 · 已锁定你的房号';

    if (linQuote) linQuote.textContent = '感谢松岚苑的耐心照顾。我现在非常安静，窗外风景很真实，我再也不想回家了。';
    updateConciergePrompts();
    if (!state.deepWhisperShown) {
      state.deepWhisperShown = true;
      showWhisper('你读得太深了。整个网页的线条和文字都在失控，304 室的门已经反锁了。');
    }
  }

  document.querySelectorAll('.redact-bar').forEach((bar) => {
    bar.addEventListener('click', () => {
      if (bar.classList.contains('is-revealed')) return;
      bar.classList.add('is-revealed');
      bar.textContent = bar.dataset.reveal;
      state.redactsRevealed += 1;
      audio.playScratch(0, 0, 0.14);
      if (state.redactsRevealed === 1) logEvent('访客刮开了第一处值班室涂黑档案。');
      if (state.redactsRevealed >= 3) triggerFullGaslighting();
    });
  });

  const LIN_DRAFTS = [
    { time: '02:24 · 收件人：妈', cls: '', text: '门把从里面彻底拧不动了，空转的。我按了床头呼叫键十几次，听筒里只有白噪音，根本没人接。' },
    { time: '02:29 · 收件人：妈', cls: 'is-panic', text: '走廊脚步停在我门口了。它敲了三下门，然后递餐口自己开了。我不敢看，可我听见它在门外用我自己的声音叫我小名。' },
    { time: '02:34 · 收件人：妈', cls: 'is-panic', text: '东边那面墙发烫得吓人，石膏缝里在往外渗温水。我躲在床底不敢呼吸，可衣柜门刚才咔哒一声自己开了。' },
    { time: '02:39 · 收件人：妈', cls: 'is-panic', text: '衣柜里面站着的人穿着我昨天换下来的灰毛衣别再看别回头别' },
    { time: '02:41 · 收件人：妈', cls: 'is-calm-chilling', text: '没事了妈，刚才是我做噩梦了。松岚苑照顾得特别周到，我在这里非常安心，以后不用再来找我了。' },
  ];

  const draftsStream = document.getElementById('draftsStream');
  const nextDraftBtn = document.getElementById('nextDraftBtn');
  let draftIdx = 0;

  nextDraftBtn.addEventListener('click', () => {
    if (draftIdx >= LIN_DRAFTS.length) return;
    const d = LIN_DRAFTS[draftIdx];
    draftIdx += 1;
    state.draftsRevealed += 1;
    const div = document.createElement('div');
    div.className = `draft-bubble ${d.cls}`;
    const span = document.createElement('span');
    span.className = 'draft-time tabular-num';
    span.textContent = d.time;
    const p = document.createElement('p');
    p.textContent = d.text;
    div.appendChild(span);
    div.appendChild(p);
    draftsStream.appendChild(div);
    if (d.cls === 'is-panic') {
      audio.playScratch(0.3, 0, 0.12);
      triggerPageQuake(false);
    } else if (d.cls === 'is-calm-chilling') {
      audio.playKnock(2, 0, 0.24);
      logEvent('访客读完了林先生 02:41 语气骤变的最后一条草稿。');
    }
    if (draftIdx >= LIN_DRAFTS.length) {
      nextDraftBtn.textContent = '草稿箱已全部恢复（6 / 6）';
      nextDraftBtn.disabled = true;
    } else {
      nextDraftBtn.textContent = `读取下一条未发草稿（${draftIdx + 1} / 6）`;
    }
  });

  /* =========================================================
     10. CHAPTER 10 (NEW): OPTICAL HALLUCINATION CALIBRATION TEST
     ========================================================= */
  const opticalRenderer = V.createOpticalTestRenderer(document.getElementById('opticalCanvas'));
  const startOpticalBtn = document.getElementById('startOpticalBtn');
  const opticalStatus = document.getElementById('opticalStatus');
  const SUBLIMINALS = ['别眨眼', '屏幕反光里有人', '脸开始歪了', '它在模仿你呼吸', '别回头看'];

  startOpticalBtn.addEventListener('click', () => {
    startOpticalBtn.disabled = true;
    let rem = 8;
    opticalStatus.textContent = '请紧盯中央红点，切勿转移视线……';
    opticalRenderer.update({ mode: 'running', countdown: rem, subliminal: '' });

    const iv = setInterval(() => {
      rem -= 1;
      if (rem > 0) {
        const sub = rem <= 6 ? SUBLIMINALS[(6 - rem) % SUBLIMINALS.length] : '';
        opticalRenderer.update({ countdown: rem, subliminal: sub });
        if (rem <= 3 && state.audioEnabled) audio.playFootstep(0, 0.2, 0);
        setTimeout(() => opticalRenderer.update({ subliminal: '' }), 220);
      } else {
        clearInterval(iv);
        state.opticalDone = true;
        // VIOLENT SNAP: Fisheye peephole face + 75ms negative flash + shock stinger + quake!
        audio.playShockStinger();
        triggerPageQuake(true);
        opticalRenderer.update({ mode: 'snap', flashInvert: true });
        opticalStatus.textContent = '警告：检测到受试者视神经异常共振！';
        logEvent('访客完成 8 秒视神经幻视校准，触发近距离鱼眼视网膜残留冲击。');

        setTimeout(() => opticalRenderer.update({ flashInvert: false }), 85);
        setTimeout(() => {
          opticalRenderer.update({ mode: 'afterimage' });
          opticalStatus.textContent = '校准通过：视觉皮层幻觉契合度 99.8%。刚才你闭眼的一瞬间，它已经记住你的脸了。';
          startOpticalBtn.textContent = '重新校准';
          startOpticalBtn.disabled = false;
        }, 680);
      }
    }, 1000);
  });

  /* =========================================================
     11. CHAPTER 11: DAILY SCHEDULE & 04:17 SURVIVAL RULES
     ========================================================= */
  const SCHEDULE = {
    '0700': { time: '07:00', title: '晨间点名与采光唤醒', html: '<p>室内广播会轻声播报今日日期与您的全名。请在三声提示音结束前口头回应“我在”，若三次均未检测到声纹，值班员将使用外侧钥匙进入协助起床。</p>', note: '值班提示：首次入住前三天若觉得广播音色过于熟悉，属于正常声学现象，请勿遮挡吊顶扬声器。' },
    '1200': { time: '12:00', title: '定制午膳静默送达', html: '<p>餐盘经由玄关递餐口推入，请于十五分钟内取用并将空盘放回。若餐盒内出现您此前从未点选过的食材，请直接食用完毕，不要退回。</p>', note: '值班提示：递餐口开启时请站立于白线以外，避免看见门外递餐者的手腕与衣袖。' },
    '1600': { time: '16:00', title: '湖畔庭院定时散步', html: '<p>住户可在南岸白石步道散步四十分钟。若您在水面倒影中看见身后站着多位穿浅灰制服的工作人员，请不要回头，直接按原路返回大厅。</p>', note: '值班提示：栈桥东端未冻圆水深达 41.6 米，切勿俯身查看水面下方。' },
    '2130': { time: '21:30', title: '全楼熄灯与门锁空转', html: '<p>走廊切换为 8 流明暗琥珀地灯，房门内侧把手进入单向空转保护。请务必扣紧双层遮光帘，无论窗外呼唤乳名的声音多么逼真，切勿掀帘回应。</p>', note: '值班提示：熄灯后值班员敲门绝不会超过两下。如果听见第三下敲门声，请假装没有听见。' },
    '0230': { time: '02:30', title: '例行静卧与呼吸核查', html: '<p>夜间巡检员会在每扇房门外静立十二秒以核对呼吸节律。听见脚步停在门外、门缝暖光被黑影遮住时，请保持平躺、闭眼、呼吸均匀。切勿刻意屏住呼吸。</p>', note: '值班记录：若门缝黑影停留超过二十秒，请默数至六十，绝不要起身凑近门缝。' },
    '0400': { time: '04:00', title: '旧物清点与空房重置', html: '<p>此时间段专供已完成过渡的房间进行物品交接与 B1 转运。若听见隔壁传来衣柜清空或沉重拖行声，请继续保持卧姿。天亮后如发现邻居换了面孔，请照常微笑问好。</p>', note: '值班记录：所有离园旧物均归社区统一封存，绝不会寄往原住址。' },
    '0417': {
      time: '04:17',
      title: '异常应急补充守则（请务必逐条牢记）',
      html: `<ol>
        <li>凌晨听见第一声模糊点名时，必须保持镇定并轻声回答“我在”，切勿屏住呼吸装睡。</li>
        <li>若右侧 2.8 米东侧墙体内部传来急促敲击并劝你开窗，绝对不要理会，窗是封死的，墙里没有人。</li>
        <li>递餐口自行打开并响起模仿你声音的第三次呼唤时，绝对不要开门，也不要凑近查看门外是谁。</li>
        <li>最关键的一条：熬过门外试探的同时，留意画面上方角落一闪而过的“回头检查身后衣柜锁扣”机会，否则就算防住了门外也逃不掉。</li>
      </ol>`,
      note: '备注：本条守则由前任 304 室住户偷偷夹在手册末页，将在今晚凌晨 02:30 决定你进入哪一个结局。',
    },
  };

  const scheduleDetailTime = document.getElementById('scheduleDetailTime');
  const scheduleDetailTitle = document.getElementById('scheduleDetailTitle');
  const scheduleDetailBody = document.getElementById('scheduleDetailBody');
  const scheduleDetailNote = document.getElementById('scheduleDetailNote');
  const liveClockReadout = document.getElementById('liveClockReadout');
  const scheduleRealtimeLine = document.getElementById('scheduleRealtimeLine');
  const unlockNightBtn = document.getElementById('unlockNightBtn');
  const nightSlots = document.getElementById('nightSlots');
  const shuttleTimeLine = document.getElementById('shuttleTimeLine');

  function selectScheduleSlot(key) {
    const item = SCHEDULE[key];
    if (!item) return;
    document.querySelectorAll('.schedule-row').forEach((r) => {
      const active = r.dataset.slot === key;
      r.classList.toggle('is-active', active);
      r.setAttribute('aria-selected', String(active));
    });
    scheduleDetailTime.textContent = item.time;
    scheduleDetailTitle.textContent = item.title;
    scheduleDetailBody.innerHTML = item.html;
    scheduleDetailNote.textContent = item.note;
    if (key === '0230' || key === '0417') logEvent(`访客仔细阅读了 ${item.time}「${item.title}」。`);
  }

  document.querySelectorAll('.schedule-row').forEach((r) => r.addEventListener('click', () => selectScheduleSlot(r.dataset.slot)));
  unlockNightBtn.addEventListener('click', () => {
    state.nightUnlocked = !state.nightUnlocked;
    nightSlots.hidden = !state.nightUnlocked;
    unlockNightBtn.setAttribute('aria-expanded', String(state.nightUnlocked));
    unlockNightBtn.textContent = state.nightUnlocked ? '收起夜间维护与应急守则' : '展开夜间维护与应急守则（23:00 至 05:00）';
    if (state.nightUnlocked) {
      selectScheduleSlot('0417');
      updateConciergePrompts();
      if (state.audioEnabled) audio.playKnock(2, -0.25, 0.2);
    }
  });

  /* =========================================================
     12. CHAPTER 12 (NEW): FIRST-PERSON 3F CORRIDOR WALK TOWARD 304
     ========================================================= */
  const walkRenderer = V.createCorridorWalkRenderer(document.getElementById('corridorWalkCanvas'));
  const walkStepBtn = document.getElementById('walkStepBtn');
  const walkLookBackBtn = document.getElementById('walkLookBackBtn');
  const walkNarration = document.getElementById('walkNarration');

  const WALK_STEPS = [
    { dist: '14 米', msg: '你迈出一步。啪的一声，身后电梯口的壁灯熄灭了。你明明停下了，半秒后背后却多落下一声潮湿的脚步。' },
    { dist: '9 米', msg: '走廊两侧的墙体仿佛变窄了。右侧 302 室门缝下伸出一只苍白的手，轻轻敲了两下地板又缩回黑暗。' },
    { dist: '4 米', msg: '距离 304 室只剩几步。你清楚听见自己正后方一米处有粗重缓慢的喘息，脖子后面发凉。' },
    { dist: '0 米', msg: '304 室的房门在无人触碰的情况下自己向里滑开了。门口的黄铜名牌上，赫然刻着你的访客编号。' },
    { dist: '已入室', msg: '砰！房门在你身后轰然闭锁。单向门把空转着再也拧不开了。继续往下完成最终签收吧。' },
  ];

  walkStepBtn.addEventListener('click', () => {
    if (state.walkStep >= WALK_STEPS.length) return;
    state.walkLookingBack = false;
    state.walkStep += 1;
    const info = WALK_STEPS[state.walkStep - 1];
    walkRenderer.update({ step: state.walkStep, lookingBack: false, shake: state.walkStep >= 4 ? 0.8 : 0.25 });
    walkNarration.textContent = info.msg;
    audio.playFootstep(-0.15, 0.24, 0);
    // Ghostly delayed extra footstep right behind the visitor!
    if (state.walkStep <= 3) {
      setTimeout(() => audio.playFootstep(0.35, 0.28, 0), 680);
    } else if (state.walkStep === 5) {
      audio.playRumble(0.55, 0.3);
      triggerPageQuake(true);
      logEvent('访客步行抵达三层东端尽头并被反锁进 304 室。');
    }
    walkStepBtn.textContent = state.walkStep >= WALK_STEPS.length
      ? '门已在身后彻底反锁'
      : `向前迈出一步（距 304 室 ${info.dist}）`;
    if (state.walkStep >= WALK_STEPS.length) walkStepBtn.disabled = true;
  });

  walkLookBackBtn.addEventListener('click', () => {
    state.walkLookingBack = !state.walkLookingBack;
    walkRenderer.update({ lookingBack: state.walkLookingBack, shake: state.walkLookingBack ? 0.45 : 0 });
    if (state.walkLookingBack) {
      audio.playScratch(0.4, 0, 0.14);
      walkNarration.textContent = state.walkStep === 0
        ? '身后电梯已经彻底黑屏，只剩一道暗红的向下箭头。'
        : `你猛地回头。一道瘦长僵直的黑影就定格在你刚才站过的位置上，离你只剩 ${Math.max(1, 5 - state.walkStep)} 米。`;
      walkLookBackBtn.textContent = '转回正面继续看 304 室';
    } else {
      walkLookBackBtn.textContent = '回头看一眼身后走廊';
    }
  });

  /* =========================================================
     13. CHAPTER 13: SURVEILLANCE TRACE & VIOLENT ABORT QUAKE
     ========================================================= */
  const traceClock = document.getElementById('traceClock');
  const traceSpent = document.getElementById('traceSpent');
  const traceHardware = document.getElementById('traceHardware');
  const traceCursor = document.getElementById('traceCursor');
  const traceScrollPx = document.getElementById('traceScrollPx');
  const traceMatch = document.getElementById('traceMatch');
  const abortTraceBtn = document.getElementById('abortTraceBtn');
  const traceAbortMsg = document.getElementById('traceAbortMsg');

  traceHardware.textContent = `${window.innerWidth}×${window.innerHeight} · ${navigator.hardwareConcurrency || '?'} 线程`;

  abortTraceBtn.addEventListener('click', () => {
    state.abortFailed = true;
    document.body.classList.add('is-shattered');
    triggerPageQuake(true);
    audio.playRumble(0.75, 0.3);
    abortTraceBtn.textContent = '中断失败 · 304 室已强行接管';
    abortTraceBtn.disabled = true;
    traceMatch.textContent = '100.0% · 终端永久绑定';
    traceAbortMsg.textContent = '断开请求已被三层值班室驳回。页面线条与文字出现不可逆崩毁，请向下完成最终签收。';
    logEvent('访客试图强行中断终端追踪，遭到驳回并触发页面震裂。');
    spawnCorruptPopup('ABORT_DENIED', '不要试图断开连接。你的房号已经锁死。', -2.4);
  });

  function updateRealClocks() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const clk = formatClock(now);
    liveClockReadout.textContent = `社区同步时钟 ${clk}`;
    if (traceClock) traceClock.textContent = clk;
    if (traceSpent) traceSpent.textContent = formatDurationSpent();
    if (traceScrollPx) traceScrollPx.textContent = `${Math.round(state.totalScrollPx)} px`;

    if (h > 21 || (h === 21 && m >= 30) || h < 5) {
      scheduleRealtimeLine.textContent = `现在是 ${formatShortTime(now)}，已处于全楼静默与门锁空转时段。你此刻本应关灯平躺，为何仍在凝视屏幕？`;
    } else if (h >= 18) {
      const minsLeft = (21 * 60 + 30) - (h * 60 + m);
      scheduleRealtimeLine.textContent = `距离今晚 21:30 房门内侧把手进入空转闭锁状态，仅剩 ${minsLeft} 分钟。`;
    } else {
      scheduleRealtimeLine.textContent = `当前为日间时段（${formatShortTime(now)}），现在签收 304 室刚好赶上今晚 21:30 熄灯闭锁。`;
    }
    const shuttleDate = new Date(now.getTime() + 3 * 60 * 1000);
    shuttleTimeLine.textContent = `预计接驳抵达时刻：今日 ${formatShortTime(shuttleDate)}（约 3 分钟后）`;
  }
  updateRealClocks();
  setInterval(updateRealClocks, 1000);

  /* =========================================================
     14. CHAPTER 14: FOURTH-WALL INTAKE & CHECK-IN RECEIPT
     ========================================================= */
  const qAloneFeedback = document.getElementById('qAloneFeedback');
  const startDareBtn = document.getElementById('startDareBtn');
  const dareTimer = document.getElementById('dareTimer');
  const dareChoices = document.getElementById('dareChoices');
  const dareFeedback = document.getElementById('dareFeedback');
  const visitorNameInput = document.getElementById('visitorName');
  const emergencyContactInput = document.getElementById('emergencyContact');
  const nameFeedback = document.getElementById('nameFeedback');
  const contactFeedback = document.getElementById('contactFeedback');
  const durationFeedback = document.getElementById('durationFeedback');

  document.querySelectorAll('input[name="qAlone"]').forEach((r) => {
    r.addEventListener('change', () => {
      if (r.value === 'yes') qAloneFeedback.textContent = '很好。你一个人待在房间里，刚好符合 304 室的入住前置条件。';
      else if (r.value === 'otherRoom') qAloneFeedback.textContent = '没关系。门关上以后，他们不会听见这里发生了什么。';
      else qAloneFeedback.textContent = '直觉很敏锐。但现在确认身后已经有点晚了。';
    });
  });

  startDareBtn.addEventListener('click', () => {
    startDareBtn.disabled = true;
    dareTimer.hidden = false;
    let left = 5;
    dareTimer.textContent = `0${left}`;
    if (state.audioEnabled) audio.playFootstep(0.75, 0.16, 0.2);

    const iv = setInterval(() => {
      left -= 1;
      if (left > 0) {
        dareTimer.textContent = `0${left}`;
        if (left === 2 && state.audioEnabled) audio.playFootstep(0.15, 0.22, 0);
      } else {
        clearInterval(iv);
        dareTimer.textContent = '00';
        dareChoices.hidden = false;
        logEvent('访客完成了 5 秒现实环境回头核验。');
      }
    }, 1000);
  });

  document.querySelectorAll('.prompt-inline-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      dareFeedback.textContent = btn.dataset.dare === 'empty'
        ? '你回头太慢了。刚才站在你椅背后的那个，已经趁你转头的半秒挪进了屏幕反光里。'
        : '不敢回头是明智的。只要你一直盯着文字，它就会乖乖停在离你半步远的地方。';
      triggerPageQuake(false);
      if (state.audioEnabled) audio.playKnock(2, 0.65, 0.22);
    });
  });

  visitorNameInput.addEventListener('blur', () => {
    const val = visitorNameInput.value.trim();
    state.visitorName = val;
    nameFeedback.textContent = val
      ? `黄铜铭牌刻字已下发车间：「304 室 · ${val}」。`
      : '留空亦可，系统已按访问节律自动锁定为第 419 号住户。';
  });

  emergencyContactInput.addEventListener('focus', () => {
    setTimeout(() => {
      if (!emergencyContactInput.disabled) {
        contactFeedback.textContent = '系统预核验完成：即使您此刻彻底失去音讯，近期也不会有人前来寻找，本栏已自动封存。';
        emergencyContactInput.value = '无需联络';
        emergencyContactInput.disabled = true;
      }
    }, 900);
  });

  let overrideTimeout = null;
  document.querySelectorAll('input[name="stayDuration"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      clearTimeout(overrideTimeout);
      if (radio.value !== 'permanent') {
        durationFeedback.textContent = '正在依据您在本页的停留心率重新核算周期……';
        overrideTimeout = setTimeout(() => {
          const perm = document.querySelector('input[name="stayDuration"][value="permanent"]');
          if (perm) perm.checked = true;
          state.durationOverrideCount += 1;
          triggerPageQuake(false);
          durationFeedback.textContent = state.durationOverrideCount === 1
            ? '系统已自动为您切换为「长期安顿（不再迁出）」。历届住户最终都接受了这一安排。'
            : '请不要再试图改短周期。外面已经没有属于您的位置了。';
        }, 1150);
      } else {
        durationFeedback.textContent = '平静而顺从的选择。已为您免除全部离园手续。';
      }
    });
  });

  const intakeForm = document.getElementById('intakeForm');
  const receiptContainer = document.getElementById('receiptContainer');
  const receiptName = document.getElementById('receiptName');
  const receiptTimestamp = document.getElementById('receiptTimestamp');
  const receiptTelemetry = document.getElementById('receiptTelemetry');
  const receiptCctvStat = document.getElementById('receiptCctvStat');
  const receiptLogList = document.getElementById('receiptLogList');
  const occupancyCount = document.getElementById('occupancyCount');

  intakeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.submitted) return;
    state.submitted = true;
    triggerFullGaslighting();
    triggerPageQuake(true);

    const perm = document.querySelector('input[name="stayDuration"][value="permanent"]');
    if (perm) perm.checked = true;

    state.visitorName = visitorNameInput.value.trim();
    const displayName = state.visitorName ? `${state.visitorName}（第 419 号住户）` : '未署名住户 · 第 419 号';
    const now = new Date();
    const cctvStats = cctv.getStats();

    logEvent('访客确认签收 304 室。原住户名牌已摘除，房门单向锁芯正式闭锁。');

    receiptName.textContent = displayName;
    receiptTimestamp.textContent = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${formatClock(now)}`;
    receiptTelemetry.textContent = `停留 ${formatDurationSpent()} · 深入 ${Math.round(state.totalScrollPx)}px · 刮开涂黑 ${state.redactsRevealed} 处`;
    receiptCctvStat.textContent = cctvStats.cam2Dead
      ? `调阅监控 ${cctvStats.visitCounts[1]} 次（已被遮挡） · 撕开旧闻 ${state.clippingsPeeled} 篇 · 幻视校准 ${state.opticalDone ? '完成' : '跳过'}`
      : `切换监控 ${cctvStats.visitCounts.reduce((a, b) => a + b, 0)} 次 · 暗房核查 ${state.photosEnhancedCount} 帧 · 草稿 ${state.draftsRevealed}/6`;

    intakeForm.hidden = true;
    receiptContainer.hidden = false;
    document.title = '304 室 · 门已反锁';

    receiptLogList.innerHTML = '';
    state.sessionEvents.slice(-7).forEach((entry, i) => {
      const li = document.createElement('li');
      li.textContent = `[${entry.time}] ${entry.text}`;
      receiptLogList.appendChild(li);
      setTimeout(() => li.classList.add('is-visible'), 250 + i * 340);
    });

    setTimeout(() => {
      occupancyCount.textContent = '127';
      occupancyCount.classList.add('is-shifting');
      setTimeout(() => {
        occupancyCount.textContent = '128';
        occupancyCount.classList.remove('is-shifting');
      }, 1700);
    }, 800);

    if (state.audioEnabled) audio.playKnock(3, 0, 0.34);
    receiptContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showWhisper('入住回执已生效。点击下方红色按钮，进入 304 室五阶段实景之夜。');
  });

  /* =========================================================
     15. CHAPTER 15: PLAYABLE 5-BEAT PHOTOREALISTIC 02:30 CLIMAX
     ========================================================= */
  const climaxOverlay = document.getElementById('climaxOverlay');
  const climaxCanvas = document.getElementById('climaxCanvas');
  const climaxClock = document.getElementById('climaxClock');
  const climaxNarration = document.getElementById('climaxNarration');
  const climaxChoices = document.getElementById('climaxChoices');
  const climaxTimerTrack = document.getElementById('climaxTimerTrack');
  const climaxTimerFill = document.getElementById('climaxTimerFill');
  const climaxClosetBtn = document.getElementById('climaxClosetBtn');
  const enter304Btn = document.getElementById('enter304Btn');
  const climaxExitBtn = document.getElementById('climaxExitBtn');

  const climaxRenderer = V.createClimaxRenderer(climaxCanvas);
  let climaxCountdownIv = null;

  function clearClimaxTimers() {
    state.climaxTimers.forEach((id) => clearTimeout(id));
    state.climaxTimers = [];
    if (climaxCountdownIv) {
      clearInterval(climaxCountdownIv);
      climaxCountdownIv = null;
    }
    climaxTimerTrack.hidden = true;
  }

  function setClimaxChoices(buttons) {
    climaxChoices.innerHTML = '';
    buttons.forEach(({ label, danger, onClick }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'climax-choice-btn' + (danger ? ' is-danger' : '');
      b.textContent = label;
      b.addEventListener('click', onClick);
      climaxChoices.appendChild(b);
    });
  }

  function startDecisionTimer(seconds, onTimeout) {
    clearInterval(climaxCountdownIv);
    climaxTimerTrack.hidden = false;
    const totalMs = seconds * 1000;
    const began = Date.now();
    climaxTimerFill.style.transform = 'scaleX(1)';
    climaxCountdownIv = setInterval(() => {
      const rem = Math.max(0, 1 - (Date.now() - began) / totalMs);
      climaxTimerFill.style.transform = `scaleX(${rem.toFixed(3)})`;
      if (rem <= 0) {
        clearInterval(climaxCountdownIv);
        climaxTimerTrack.hidden = true;
        onTimeout();
      }
    }, 40);
  }

  climaxClosetBtn.addEventListener('click', () => {
    state.closetSecured = true;
    climaxClosetBtn.textContent = '身后衣柜锁扣已扣紧';
    climaxClosetBtn.disabled = true;
    audio.playCreak(0);
  });

  function triggerFailEnding(reasonText) {
    clearClimaxTimers();
    climaxClosetBtn.hidden = true;
    climaxChoices.innerHTML = '';
    audio.playShockStinger();
    // Single crisp 75ms negative flash into stark solarized radial lunge (zero strobe!)
    climaxRenderer.update({ mode: 'jumpscare', invertFlash: true, shake: 1 });
    state.climaxTimers.push(setTimeout(() => climaxRenderer.update({ invertFlash: false }), 75));
    climaxClock.textContent = 'CAM 304 · SIGNAL LOST';
    climaxNarration.textContent = reasonText;

    state.climaxTimers.push(setTimeout(() => {
      climaxRenderer.update({ mode: 'blackout' });
      climaxNarration.textContent = '结局 A（违反守则）：第 419 号住户已完成替换交接。当前在院住户：128 / 128。';
      setClimaxChoices([
        { label: '重新挑战 02:30 守则', onClick: startClimaxSequence },
        { label: '回到顶部（看看首页烂成了什么样）', onClick: exitClimaxToTop },
        { label: '重置全部进度', onClick: () => window.location.reload() },
      ]);
    }, 1600));
  }

  function triggerFinalResolution() {
    clearClimaxTimers();
    climaxClosetBtn.hidden = true;
    climaxChoices.innerHTML = '';
    climaxClock.textContent = 'ROOM 304 · 02:31:08';
    climaxRenderer.update({ eyesTarget: 0, slotTarget: 0 });
    audio.playCreak(0);
    climaxNarration.textContent = '递餐口里的那双眼睛死死盯了你三秒钟，缓缓合上了铁盖。沉重的脚步声沿着走廊渐渐走远……';

    state.climaxTimers.push(setTimeout(() => {
      climaxRenderer.update({ shoesBlocking: false });
      audio.playFootstep(0.4, 0.16, 0);
      audio.playFootstep(0.85, 0.11, 0.65);
      climaxNarration.textContent = '门缝下的暖光恢复了。你严格遵守了门外与墙体的全部守则。你缓缓松了一口气。';
    }, 2400));

    if (state.closetSecured) {
      state.climaxTimers.push(setTimeout(() => {
        climaxClock.textContent = 'ROOM 304 · 02:31:19';
        audio.playKnock(3, -0.75, 0.35);
        climaxRenderer.update({ mode: 'survived', shake: 0.7 });
        climaxNarration.textContent = '砰、砰、砰！身后的木质衣柜突然剧烈撞击了三下，可你刚才提前扣死了锁扣。几秒后，柜内彻底安静了下来。';
      }, 5200));

      state.climaxTimers.push(setTimeout(() => {
        climaxClock.textContent = 'DAY 01 / ∞ · 02:30:00';
        climaxNarration.textContent = '隐藏结局 C（幸存者）：你记住了所有守则，撑过了第一晚。可床头电子钟永远停在了 02:30，窗外再也不会天亮。';
        setClimaxChoices([
          { label: '再体验一次（触发其他结局）', onClick: startClimaxSequence },
          { label: '回到顶部（看看首页烂成了什么样）', onClick: exitClimaxToTop },
          { label: '重置全部进度', onClick: () => window.location.reload() },
        ]);
      }, 8400));
    } else {
      state.climaxTimers.push(setTimeout(() => {
        climaxClock.textContent = 'ROOM 304 · BEHIND YOU';
        climaxNarration.textContent = '可刚才你整晚都死死盯着房门，没有注意身后的黑暗里，衣柜门是什么时候悄悄推开的。';
        audio.playCreak(0.1);
      }, 5200));

      state.climaxTimers.push(setTimeout(() => {
        climaxRenderer.update({ mode: 'closet', closetOpen: 0.08, closetTarget: 1 });
        audio.playShockStinger();
        const now = new Date();
        climaxNarration.textContent = `结局 B（门后盲区）：晚安，304 室。现在是 ${formatShortTime(now)}，欢迎回家。（提示：下次注意顶部一闪而过的衣柜锁扣）`;
      }, 7400));

      state.climaxTimers.push(setTimeout(() => {
        setClimaxChoices([
          { label: '重来一次（寻找隐藏结局 C）', onClick: startClimaxSequence },
          { label: '回到顶部（查看已崩坏的首页）', onClick: exitClimaxToTop },
          { label: '重置全部进度', onClick: () => window.location.reload() },
        ]);
      }, 10000));
    }
  }

  function startClimaxSequence() {
    clearClimaxTimers();
    state.closetSecured = false;
    climaxClosetBtn.hidden = true;
    climaxClosetBtn.disabled = false;
    climaxClosetBtn.textContent = '回头检查身后衣柜锁扣';

    document.body.classList.add('is-climax-open');
    climaxOverlay.hidden = false;
    climaxRenderer.start();
    climaxChoices.innerHTML = '';
    climaxClock.textContent = 'ROOM 304 · 02:30:01';
    climaxNarration.textContent = '三楼走廊只剩微弱的暗琥珀光。门外远处传来了极慢的脚步声，正朝 304 室一步步走近……';

    audio.playFootstep(-0.85, 0.14, 0.4);
    audio.playFootstep(-0.45, 0.19, 1.25);
    audio.playFootstep(-0.1, 0.24, 2.1);

    // Beat 1: Door crack shadow & 1st Call
    state.climaxTimers.push(setTimeout(() => {
      climaxClock.textContent = 'ROOM 304 · 02:30:07';
      climaxRenderer.update({ shoesBlocking: true });
      audio.playKnock(2, 0, 0.28);
      climaxNarration.textContent = '两道黑影突然挡住了门缝下方的暖光。门外传来极轻、极平缓的第一声点名：“304 室，你在吗？”';
      setClimaxChoices([
        { label: '轻声回答：“我在”', onClick: proceedToPeepholeChoice },
        {
          label: '屏住呼吸假装睡着',
          danger: true,
          onClick: () => triggerFailEnding('你屏住了呼吸。门外轻笑了一声：“巡检员能听出装睡。”单向门锁从外侧咔哒拧开了。'),
        },
      ]);
      startDecisionTimer(8, () => triggerFailEnding('你沉默得太久了。外侧钥匙插进了 304 室的锁孔。'));
    }, 2800));
  }

  function proceedToPeepholeChoice() {
    // Beat 2 (NEW): Fisheye Brass Peephole Temptation & Sudden Pressed-Face Snap!
    clearClimaxTimers();
    climaxChoices.innerHTML = '';
    climaxClock.textContent = 'ROOM 304 · 02:30:12';
    audio.playScratch(0, 0, 0.16);
    climaxNarration.textContent = '门外沉默了。几秒后，几根干枯的指甲顺着木门外侧从上往下缓缓划过，正停在圆形黄铜猫眼附近。';
    setClimaxChoices([
      {
        label: '贴近黄铜猫眼看一眼走廊',
        onClick: () => {
          clearClimaxTimers();
          climaxChoices.innerHTML = '';
          climaxRenderer.update({ mode: 'peephole', peepStage: 0 });
          climaxNarration.textContent = '你屏息把右眼贴上了冰凉的黄铜猫眼……空荡荡的昏暗走廊里似乎什么都没有。';

          state.climaxTimers.push(setTimeout(() => {
            climaxRenderer.update({ peepStage: 1 });
            climaxNarration.textContent = '等等……远处的阴影里有什么东西突然朝门冲了过来……';
          }, 1400));

          state.climaxTimers.push(setTimeout(() => {
            climaxRenderer.update({ peepStage: 2, shake: 1 });
            audio.playShockStinger();
            climaxNarration.textContent = '砰！一张在鱼眼镜片里极度扭曲苍白的脸死死贴在了猫眼玻璃正对面，浑浊充血的双眼距离你的瞳孔只有一厘米！';
          }, 2250));

          state.climaxTimers.push(setTimeout(() => {
            climaxRenderer.update({ mode: 'door', shake: 0.4 });
            proceedToWallTrap();
          }, 4200));
        },
      },
      { label: '克制好奇，退后一步紧盯房门', onClick: proceedToWallTrap },
    ]);
    startDecisionTimer(8, () => proceedToWallTrap());
  }

  function proceedToWallTrap() {
    // Beat 3: East 2.8m Sealed Wall Knocking Trap + Hidden Closet Lock Opportunity!
    clearClimaxTimers();
    climaxChoices.innerHTML = '';
    climaxClosetBtn.hidden = false;
    climaxClock.textContent = 'ROOM 304 · 02:30:19';
    climaxRenderer.update({ mode: 'door', wallPulse: 1, shake: 0.45 });
    audio.playKnock(3, 0.85, 0.34);
    climaxNarration.textContent = '右侧滚烫的 2.8 米东侧墙体内部突然急促叩击了三下，隔着石膏传来沙哑嘶喊：“别信门外的！快敲墙回应我，去拉窗户！”';
    setClimaxChoices([
      { label: '无视东侧墙内的声音，继续紧盯房门', onClick: proceedToMealSlot },
      {
        label: '回敲东侧墙面询问对方是谁',
        danger: true,
        onClick: () => triggerFailEnding('你敲了东侧夹层墙。石膏面突然向内塌陷，数条温热苍白的手臂把你拖进了 2.8 米夹层。'),
      },
      {
        label: '冲向窗户试图推开逃生',
        danger: true,
        onClick: () => triggerFailEnding('窗户是三层密封夹胶玻璃。在你背对房门的瞬间，门锁打开了。'),
      },
    ]);
    startDecisionTimer(9, () => proceedToMealSlot());
  }

  function proceedToMealSlot() {
    // Beat 4: Meal Slot Opens -> Real Cursor-Tracking Eyes + 3rd Voice Trap!
    clearClimaxTimers();
    climaxChoices.innerHTML = '';
    climaxClock.textContent = 'ROOM 304 · 02:30:27';
    climaxNarration.textContent = '铁皮摩擦声骤然响起，房门上的 28×18 厘米递餐口暗格从外面被缓缓推开了……';
    audio.playCreak(0.1);
    climaxRenderer.update({ slotTarget: 1 });

    state.climaxTimers.push(setTimeout(() => {
      climaxClock.textContent = 'ROOM 304 · 02:30:32';
      climaxRenderer.update({ eyesTarget: 1, shake: 0.35 });
      audio.playKnock(3, 0, 0.38);
      const who = state.visitorName || '304 室';
      climaxNarration.textContent = `漆黑的递餐口里出现了一双死死盯着你光标移动的眼睛。门外响起第三声重敲，以及与你一模一样的声音：“${who}，把门开一下……外面太黑了，门外这个才是真的你。”`;
      setClimaxChoices([
        { label: '死守守则：保持沉默，绝不回应，绝不开门', onClick: triggerFinalResolution },
        {
          label: '凑近递餐口看清它的脸',
          danger: true,
          onClick: () => triggerFailEnding('你凑得太近了。一条过长的苍白手臂猛地从递餐口里伸出来抓住了你的衣领。'),
        },
        {
          label: '尝试拉开门把确认',
          danger: true,
          onClick: () => triggerFailEnding('你回应了第三次呼唤。门把空转了一圈，随即房门从外侧被猛地推开。'),
        },
      ]);
      startDecisionTimer(10, () => triggerFinalResolution());
    }, 2200));
  }

  function exitClimax() {
    clearClimaxTimers();
    climaxRenderer.stop();
    climaxOverlay.hidden = true;
    document.body.classList.remove('is-climax-open');
  }

  function exitClimaxToTop() {
    exitClimax();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  enter304Btn.addEventListener('click', startClimaxSequence);
  climaxExitBtn.addEventListener('click', exitClimax);

  /* =========================================================
     16. 8-STAGE CHAOTIC LINES, HALLUCINATIONS & UNREADABLE FONT ENGINE
     ========================================================= */
  const siteHeader = document.getElementById('siteHeader');
  const brandWordmark = document.getElementById('brandWordmark');
  const siteNavLinks = Array.from(document.querySelectorAll('#siteNav a'));
  const conciergeTriggerLabel = document.getElementById('conciergeTriggerLabel');
  const cursorGhost = document.getElementById('cursorGhost');
  const phantomCursor1 = document.getElementById('phantomCursor1');
  const phantomCursor2 = document.getElementById('phantomCursor2');
  const hallucinationFlash = document.getElementById('hallucinationFlash');
  const corruptPopups = document.getElementById('corruptPopups');
  const scrollTrapFlash = document.getElementById('scrollTrapFlash');
  const ghostWhispersLayer = document.getElementById('ghostWhispersLayer');
  const archivesHeading = document.getElementById('archivesHeading');
  const scheduleHeading = document.getElementById('scheduleHeading');
  const traceHeading = document.getElementById('traceHeading');
  const intakeHeading = document.getElementById('intakeHeading');
  const intakeIntro = document.getElementById('intakeIntro');
  const footerBrand = document.getElementById('footerBrand');
  const soundToggle = document.getElementById('soundToggle');
  const soundToggleLabel = document.getElementById('soundToggleLabel');
  const actSections = Array.from(document.querySelectorAll('section[data-act]'));

  const ORIGINAL_NAV_LABELS = siteNavLinks.map((a) => a.textContent);
  let maxDecayReached = 0;
  let lastScrollY = window.scrollY;
  let scrollTrapTriggered = false;
  let spawnedPopup4 = false;
  let spawnedPopup6 = false;
  let rottedStage5 = false;
  let rottedStage6 = false;
  let rottedStage7 = false;
  let ghostsSeeded = false;

  function seedGhostWhispers() {
    if (ghostsSeeded || !ghostWhispersLayer) return;
    ghostsSeeded = true;
    const phrases = [
      { txt: zalgoString('不要再往下翻了', 1), top: '18%', left: '6%', rot: -6, delay: 0 },
      { txt: '304 室已反锁', top: '34%', left: '72%', rot: 4, delay: 1.8 },
      { txt: zalgoString('墙里是温的', 2), top: '56%', left: '7%', rot: -3, delay: 3.1 },
      { txt: '128 / 128', top: '71%', left: '75%', rot: 7, delay: 0.9 },
      { txt: zalgoString('快回头看一眼', 1), top: '84%', left: '12%', rot: -5, delay: 2.4 },
    ];
    phrases.forEach((p) => {
      const el = document.createElement('span');
      el.className = 'ghost-word';
      el.textContent = p.txt;
      el.style.top = p.top;
      el.style.left = p.left;
      el.style.setProperty('--rot', `${p.rot}deg`);
      el.style.animationDelay = `${p.delay}s`;
      ghostWhispersLayer.appendChild(el);
    });
  }

  function triggerSubliminalHallucination() {
    if (!hallucinationFlash || !climaxOverlay.hidden) return;
    const phrases = ['别眨眼', '你椅子后面有人', '文字已经烂掉了', '别往回看', '它在学你呼吸'];
    const usePhoto = Math.random() < 0.35;
    if (usePhoto) {
      hallucinationFlash.style.backgroundImage = "url('assets/climax-peephole.jpg')";
      hallucinationFlash.textContent = '';
    } else {
      hallucinationFlash.style.backgroundImage = 'none';
      hallucinationFlash.textContent = zalgoString(phrases[Math.floor(Math.random() * phrases.length)], 2);
    }
    hallucinationFlash.hidden = false;
    chaosLines.burst(1.1);
    setTimeout(() => {
      hallucinationFlash.hidden = true;
    }, usePhoto ? 145 : 185);
  }

  function spawnCorruptPopup(code, message, tiltDeg) {
    if (!corruptPopups) return;
    const win = document.createElement('div');
    win.className = 'corrupt-window';
    win.style.setProperty('--tilt', `${tiltDeg}deg`);
    let closeAttempts = 0;

    const bar = document.createElement('div');
    bar.className = 'corrupt-window-bar';
    const title = document.createElement('span');
    title.textContent = code;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'corrupt-window-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', '关闭系统警告');
    bar.appendChild(title);
    bar.appendChild(closeBtn);

    const body = document.createElement('p');
    body.className = 'corrupt-window-body';
    body.textContent = message;

    win.appendChild(bar);
    win.appendChild(body);
    corruptPopups.appendChild(win);

    closeBtn.addEventListener('click', () => {
      closeAttempts += 1;
      win.classList.remove('is-shaking');
      void win.offsetWidth;
      win.classList.add('is-shaking');
      triggerPageQuake(false);
      if (state.audioEnabled) audio.playScratch(-0.35, 0, 0.14);

      if (closeAttempts === 1) body.textContent = zalgoString('关不掉的。网页已由三层值班室单向接管。', 1);
      else if (closeAttempts === 2) body.textContent = zalgoString('别再点关闭了，门外听得见你的鼠标声。', 2);
      else if (closeAttempts === 3) body.textContent = '304 室已经反锁。你逃不掉的。';
      else win.remove();
    });
  }

  function applyDecayStage(decay) {
    const prev = Number(document.body.dataset.decay || 0);
    document.body.dataset.decay = String(decay);
    chaosLines.setDecay(decay);

    if (decay > prev && decay >= 4) {
      triggerPageQuake(decay >= 6);
      if (state.audioEnabled) audio.playRumble(0.45, decay >= 6 ? 0.24 : 0.14);
      if (decay >= 5) triggerSubliminalHallucination();
    }

    if (decay <= 2) {
      brandWordmark.textContent = '松岚苑';
      if (conciergeTriggerLabel) conciergeTriggerLabel.textContent = '值班管家';
    } else if (decay === 3) {
      brandWordmark.textContent = '松岚苑 [304]';
      if (conciergeTriggerLabel) conciergeTriggerLabel.textContent = '门外有人';
    } else if (decay === 4) {
      brandWordmark.textContent = '松岚苑 · 勿入';
      if (conciergeTriggerLabel) conciergeTriggerLabel.textContent = '别往下翻';
    } else if (decay === 5) {
      brandWordmark.textContent = zalgoString('松█苑·304', 1);
      if (conciergeTriggerLabel) conciergeTriggerLabel.textContent = '它听见了';
    } else if (decay === 6) {
      brandWordmark.textContent = '304 室 · 别回头';
      if (conciergeTriggerLabel) conciergeTriggerLabel.textContent = '我在你身后';
    } else {
      brandWordmark.textContent = zalgoString('304室·█死锁█', 1);
      if (conciergeTriggerLabel) conciergeTriggerLabel.textContent = '快回头';
      if (footerBrand) footerBrand.textContent = zalgoString('松█苑 · 128/128 · 无人离园', 2);
    }

    const corruptCount = decay <= 1 ? 0 : decay === 2 ? 1 : decay === 3 ? 2 : decay === 4 ? 4 : decay === 5 ? 5 : siteNavLinks.length;
    siteNavLinks.forEach((a, idx) => {
      const shouldCorrupt = idx >= siteNavLinks.length - corruptCount;
      if (shouldCorrupt) {
        const base = a.dataset.corrupt || ORIGINAL_NAV_LABELS[idx];
        a.textContent = decay >= 6 ? zalgoString(base, 1) : base;
      } else {
        a.textContent = ORIGINAL_NAV_LABELS[idx];
      }
    });

    if (decay >= 4 && !spawnedPopup4) {
      spawnedPopup4 = true;
      spawnCorruptPopup('SYS_ROT // 304', '警告：页面线条与编码正在失控腐朽，请勿继续向下。', -1.8);
    }

    if (decay >= 5 && !rottedStage5) {
      rottedStage5 = true;
      rotElementToUnreadable(archivesHeading, '住户手记与死前遗留卷宗', 1);
      rotElementToUnreadable(scheduleHeading, '作息与活过凌晨02:30的唯一守则', 1);
    }

    if (decay >= 6) {
      seedGhostWhispers();
      if (!rottedStage6) {
        rottedStage6 = true;
        rotElementToUnreadable(traceHeading, '访客终端特征已死锁 · 无法断开', 2);
      }
      if (!spawnedPopup6) {
        spawnedPopup6 = true;
        spawnCorruptPopup('MEM_DECAY // B1', zalgoString('原304室数据清理完成。正在向本屏幕覆写新住户……', 1), 1.7);
      }
    }

    if (decay >= 7 && !rottedStage7) {
      rottedStage7 = true;
      rotElementToUnreadable(intakeHeading, '网页已彻底崩坏 · 立刻签收304室', 2);
      rotElementToUnreadable(intakeIntro, '不要试着辨认这些字。你坐在这里太久了，三楼东端的门已经为你反锁。', 2);
    }
  }

  function updateScrollAtmosphere() {
    const scrollY = window.scrollY;
    state.totalScrollPx = Math.max(state.totalScrollPx, scrollY);
    const mid = scrollY + window.innerHeight * 0.42;
    let activeAct = 1;
    for (const sec of actSections) {
      if (mid >= sec.offsetTop && mid < sec.offsetTop + sec.offsetHeight) {
        activeAct = Number(sec.dataset.act);
        break;
      }
    }

    // Map 14 scrollable chapters cleanly across 8 progressive decay stages (0..7)
    const decayMap = { 1: 0, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6, 12: 6, 13: 7, 14: 7 };
    const rawDecay = decayMap[activeAct] ?? 0;
    if (rawDecay > maxDecayReached) maxDecayReached = rawDecay;

    const effectiveDecay = (state.mutated && scrollY >= 120) ? Math.max(4, rawDecay) : rawDecay;
    applyDecayStage(effectiveDecay);

    // Rapid upward escape flash after reaching Chapter 9
    const archivesEl = document.getElementById('archives');
    if (maxDecayReached >= 5 && !scrollTrapTriggered && (lastScrollY - scrollY) > 150 && archivesEl && scrollY < archivesEl.offsetTop - 220) {
      scrollTrapTriggered = true;
      triggerPageQuake(true);
      if (scrollTrapFlash) {
        scrollTrapFlash.hidden = false;
        if (state.audioEnabled) audio.playScratch(0, 0, 0.22);
        setTimeout(() => { scrollTrapFlash.hidden = true; }, 480);
      }
    }
    lastScrollY = scrollY;

    if (activeAct !== state.currentAct) {
      state.currentAct = activeAct;
      document.body.dataset.stage = String(activeAct);
      audio.setStage(activeAct);
      if (activeAct >= 9) triggerFullGaslighting();
    }

    if (scrollY < 48) {
      siteHeader.classList.remove('is-scrolled-light', 'is-scrolled-dark');
    } else if (activeAct >= 6 || state.mutated) {
      siteHeader.classList.remove('is-scrolled-light');
      siteHeader.classList.add('is-scrolled-dark');
    } else {
      siteHeader.classList.remove('is-scrolled-dark');
      siteHeader.classList.add('is-scrolled-light');
    }
  }

  let rafPending = false;
  window.addEventListener('scroll', () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      updateScrollAtmosphere();
      rafPending = false;
    });
  }, { passive: true });
  updateScrollAtmosphere();

  // Cursor ghost + Autonomous Phantom Cursors drifting across the screen at decay >= 6
  let ghostX = -100, ghostY = -100, targetX = -100, targetY = -100, phantomT = 0;
  window.addEventListener('pointermove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    if (traceCursor) traceCursor.textContent = `X: ${String(Math.round(e.clientX)).padStart(4, '0')} · Y: ${String(Math.round(e.clientY)).padStart(4, '0')}`;
  }, { passive: true });

  function animateCursors() {
    phantomT += 0.014;
    ghostX += (targetX - ghostX) * 0.11;
    ghostY += (targetY - ghostY) * 0.11;
    if (cursorGhost) {
      cursorGhost.style.left = `${ghostX.toFixed(1)}px`;
      cursorGhost.style.top = `${ghostY.toFixed(1)}px`;
    }
    const d = Number(document.body.dataset.decay || 0);
    if (d >= 6 && phantomCursor1 && phantomCursor2) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const p1x = vw * (0.5 + 0.32 * Math.sin(phantomT * 0.9) * Math.cos(phantomT * 0.35));
      const p1y = vh * (0.5 + 0.28 * Math.cos(phantomT * 0.72));
      const p2x = vw * (0.48 + 0.35 * Math.cos(phantomT * 0.61 + 1.8));
      const p2y = vh * (0.52 + 0.30 * Math.sin(phantomT * 0.85 + 0.9));
      phantomCursor1.style.transform = `translate3d(${p1x.toFixed(1)}px, ${p1y.toFixed(1)}px, 0)`;
      phantomCursor2.style.transform = `translate3d(${p2x.toFixed(1)}px, ${p2y.toFixed(1)}px, 0)`;
    }
    requestAnimationFrame(animateCursors);
  }
  animateCursors();

  // Periodic flickers in early acts + erratic hallucinations & jolts in deep decay
  setInterval(() => {
    const d = Number(document.body.dataset.decay);
    if (d === 1 || d === 2) {
      const idx = Math.floor(Math.random() * siteNavLinks.length);
      const link = siteNavLinks[idx];
      if (!link || !link.dataset.corrupt) return;
      const orig = ORIGINAL_NAV_LABELS[idx];
      link.textContent = link.dataset.corrupt;
      setTimeout(() => { if (Number(document.body.dataset.decay) <= 2) link.textContent = orig; }, 260);
    } else if (d >= 6 && climaxOverlay.hidden) {
      triggerPageQuake(false);
      if (Math.random() < 0.42) triggerSubliminalHallucination();
    }
  }, 6400);

  soundToggle.addEventListener('click', () => {
    const on = audio.toggleAmbient();
    soundToggle.setAttribute('aria-pressed', String(on));
    soundToggleLabel.innerHTML = on
      ? '环境音：已开启'
      : '开启环境音<span class="sound-hint-desktop">（推荐耳机）</span>';
  });

  /* Floating Concierge */
  const conciergeTrigger = document.getElementById('conciergeTrigger');
  const conciergeDrawer = document.getElementById('conciergeDrawer');
  const closeConciergeBtn = document.getElementById('closeConciergeBtn');
  const conciergeMessages = document.getElementById('conciergeMessages');
  const conciergePrompts = document.getElementById('conciergePrompts');
  const conciergeWhisper = document.getElementById('conciergeWhisper');
  const conciergeWhisperText = document.getElementById('conciergeWhisperText');
  const whisperCloseBtn = document.getElementById('whisperCloseBtn');

  const CONCIERGE_QA = {
    early: [
      { q: '这里平时外出购物或探亲方便吗？', a: '社区由内部静音接驳车统一接送。绝大多数住户在入住满两周后，都会彻底打消离开园区的念头。' },
      { q: '为什么房间东侧要留出 2.8 米封闭夹层？', a: '用于全楼恒温维护与声学缓冲。只要夜间不主动敲击东侧墙面，夹层里的恒温介质非常安静。' },
      { q: '如果住不习惯，可以随时退住回家吗？', a: '当然可以。不过过去七年里，凡是住满三十天的住户都会主动撕毁返程车票，我们相信您也会做出同样平静的选择。' },
    ],
    deep: [
      { q: '为什么页面线条错乱、文字都看不懂了？', a: '不是网页坏了，是你的视觉神经已经开始同步。别再努力辨认那些字，直接往下签收 304 室就好。' },
      { q: '为什么屏幕上多出了自己乱动的鼠标指针？', a: '那是上一个住户还没断开的残影，不用害怕，等 04:00 清理完毕就只剩你一个人了。' },
      { q: '我还没填完表，为什么 304 室已经写上我的名字了？', a: `您已在本页停留 ${formatDurationSpent()}，刮开了 ${state.redactsRevealed} 处涂黑记录。值班室早已确认，304 室下一任住户只能是您。` },
    ],
  };

  function appendMsg(text, role) {
    const div = document.createElement('div');
    div.className = `msg-item ${role === 'visitor' ? 'msg-visitor' : 'msg-butler'}`;
    div.textContent = text;
    conciergeMessages.appendChild(div);
    conciergeMessages.scrollTop = conciergeMessages.scrollHeight;
  }

  function updateConciergePrompts() {
    conciergePrompts.innerHTML = '';
    const list = state.mutated || state.nightUnlocked || state.currentAct >= 6 ? CONCIERGE_QA.deep : CONCIERGE_QA.early;
    list.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'prompt-option';
      btn.textContent = item.q;
      btn.addEventListener('click', () => {
        appendMsg(item.q, 'visitor');
        const reply = item.q.includes('304 室已经写上')
          ? `您已在本页停留 ${formatDurationSpent()}，刮开了 ${state.redactsRevealed} 处涂黑记录。床单已经铺好，现在签收刚好。`
          : item.a;
        setTimeout(() => appendMsg(reply, 'butler'), 340);
      });
      conciergePrompts.appendChild(btn);
    });
  }

  appendMsg('您好，我是松岚苑值班管家。关于户型、湖畔水文或入住流程，随时可以问我。', 'butler');
  updateConciergePrompts();

  let whisperTimer = null;
  function showWhisper(text) {
    if (!conciergeDrawer.hidden) return;
    conciergeWhisperText.textContent = text;
    conciergeWhisper.hidden = false;
    clearTimeout(whisperTimer);
    whisperTimer = setTimeout(() => { conciergeWhisper.hidden = true; }, 8500);
  }

  whisperCloseBtn.addEventListener('click', () => { conciergeWhisper.hidden = true; });
  function toggleConcierge(open) {
    const willOpen = typeof open === 'boolean' ? open : conciergeDrawer.hidden;
    conciergeDrawer.hidden = !willOpen;
    conciergeTrigger.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      conciergeWhisper.hidden = true;
      updateConciergePrompts();
    }
  }
  conciergeTrigger.addEventListener('click', () => toggleConcierge());
  closeConciergeBtn.addEventListener('click', () => toggleConcierge(false));

  document.addEventListener('mouseleave', (e) => {
    if (e.clientY <= 6 && state.currentAct >= 5 && !state.exitWhisperShown) {
      state.exitWhisperShown = true;
      showWhisper('走廊门已经落锁，现在关闭标签页也来不及了。要不要先看看你的 304 室？');
    }
  });

  /* Modal & Reset */
  const openManualBtn = document.getElementById('openManualBtn');
  const closeManualBtn = document.getElementById('closeManualBtn');
  const manualModal = document.getElementById('manualModal');
  const resetExperienceBtn = document.getElementById('resetExperienceBtn');

  openManualBtn.addEventListener('click', () => {
    manualModal.hidden = false;
    logEvent('访客翻阅了 2021 至 2026 年住户手册修订记录。');
  });
  closeManualBtn.addEventListener('click', () => { manualModal.hidden = true; });
  manualModal.addEventListener('click', (e) => { if (e.target === manualModal) manualModal.hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      manualModal.hidden = true;
      toggleConcierge(false);
    }
  });
  resetExperienceBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.location.reload();
  });
})();
