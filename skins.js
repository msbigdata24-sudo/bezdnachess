// Скины фигур. Звание открывает скин. В партии с человеком соперник видит чужой скин.
(function () {
  const SKIN_NAMES = {
    0: 'пластмасса',
    1: 'лакированное дерево',
    2: 'янтарь',
    3: 'фарфор и золотое кольцо',
    4: 'мрамор и бронза',
    5: 'зелёный кристалл',
    6: 'серебро и камни',
    7: 'малахит и золото',
    8: 'платина и оникс',
    9: 'опал'
  };
  // Звание открывает скин. Свет — нынешний вид. Странник с 1400 открывает мрамор.
  const RANK_UNLOCK = {
    'ТЬМА': 1,
    'СУМЕРКИ': 1,
    'ПОЛУМРАК': 2,
    'СВЕТ': 3,
    'СТРАННИК': 4,
    'МАСТЕР': 5,
    'ХРАНИТЕЛЬ': 6,
    'АРХИТЕКТОР': 7,
    'ВЛАСТЕЛИН': 8,
    'БЕЗДНА': 9
  };
  const AI_NAMES = {
    1: 'НОВИЧОК', 2: 'ЛЮБИТЕЛЬ', 3: '4 РАЗРЯД', 4: '3 РАЗРЯД', 5: '2 РАЗРЯД',
    6: '1 РАЗРЯД', 7: 'КМС', 8: 'МС', 9: 'ГРОССМЕЙСТЕР', 10: 'БОГ'
  };

  const SKIN_KEY = 'bezdna_chosen_skin_v1';
  const DEMO_KEY = 'bezdna_skin_demo_at_v1';
  const UNLOCK_SEEN_KEY = 'bezdna_skin_unlock_seen_v1';
  const UNLOCK_LOG_KEY = 'bezdna_skin_unlock_log_v1';
  const RANK_NEED = {
    1: 'ТЬМА',
    2: 'ПОЛУМРАК',
    3: 'СВЕТ',
    4: 'СТРАННИК',
    5: 'МАСТЕР',
    6: 'ХРАНИТЕЛЬ',
    7: 'АРХИТЕКТОР',
    8: 'ВЛАСТЕЛИН',
    9: 'БЕЗДНА'
  };
  const RANK_AT = {
    'ТЬМА': 0,
    'СУМЕРКИ': 800,
    'ПОЛУМРАК': 1000,
    'СВЕТ': 1200,
    'СТРАННИК': 1400,
    'МАСТЕР': 1600,
    'ХРАНИТЕЛЬ': 1800,
    'АРХИТЕКТОР': 2000,
    'ВЛАСТЕЛИН': 2200,
    'БЕЗДНА': 2400
  };

  const state = {
    mode: 'ai',
    aiLevel: 5,
    myRank: 'СВЕТ',
    bestRank: 'СВЕТ',
    chosenSkin: 3,
    galleryOn: false,
    gallerySkin: 0,
    localColor: 'white',
    opponentSkin: 0,
    demoSkin: 0,
    fps: 60,
    auraAllowed: true,
    lowFpsSince: 0,
    frames: 0,
    fpsStamp: performance.now()
  };

  const texCache = new Map();
  const matCache = new Map();
  const figureBuilder = typeof FigureGeometryBuilder === 'function' ? new FigureGeometryBuilder() : null;
  let auraGroup = null;
  let panelReady = false;
  let lastLodKey = '';
  let lodStamp = 0;
  const livePulse = { value: 0 };

  function skinForAiLevel(level) {
    const n = Math.max(1, Math.min(10, level | 0));
    // Новичок — прежние фигуры. Дальше каждый разряд берёт следующий скин.
    if (n <= 1) return { id: 0, aura: false };
    const id = n - 1;
    return { id: id, aura: id === 9 };
  }

  function rankFromRating(rating) {
    const n = Number(rating) || 0;
    if (n >= 2400) return 'БЕЗДНА';
    if (n >= 2200) return 'ВЛАСТЕЛИН';
    if (n >= 2000) return 'АРХИТЕКТОР';
    if (n >= 1800) return 'ХРАНИТЕЛЬ';
    if (n >= 1600) return 'МАСТЕР';
    if (n >= 1400) return 'СТРАННИК';
    if (n >= 1200) return 'СВЕТ';
    if (n >= 1000) return 'ПОЛУМРАК';
    if (n >= 800) return 'СУМЕРКИ';
    return 'ТЬМА';
  }

  function readRating(key, fallback) {
    try {
      const n = parseInt(localStorage.getItem(key) || String(fallback), 10);
      return Number.isFinite(n) ? n : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function syncRankFromStorage() {
    const rating = readRating('bezdna_online_player_rating_v1', 1200);
    const peak = Math.max(rating, readRating('bezdna_online_player_rating_peak_v1', rating));
    state.myRank = rankFromRating(rating);
    state.bestRank = rankFromRating(peak);
  }

  function unlockedMax() {
    syncRankFromStorage();
    return Math.max(RANK_UNLOCK[state.myRank] || 1, RANK_UNLOCK[state.bestRank] || 1);
  }

  function skinTitle(id) {
    const n = Math.max(0, Math.min(9, id | 0));
    return (n + 1) + ' · ' + SKIN_NAMES[n];
  }

  function networkSkin() {
    if ((state.chosenSkin | 0) === 0) return 0;
    return Math.min(state.chosenSkin, unlockedMax());
  }

  function wornSkin() {
    if (state.demoSkin) return state.demoSkin;
    return networkSkin();
  }

  function lookForPiece(piece) {
    if (state.galleryOn) return { id: state.gallerySkin, aura: state.gallerySkin === 9 };
    const mine = piece.userData.color === state.localColor;
    const online = typeof onlineMatchActive !== 'undefined' && onlineMatchActive;
    if (state.mode === 'ai') {
      if (mine) {
        const id = wornSkin();
        return { id: id, aura: id === 9 };
      }
      return skinForAiLevel(state.aiLevel);
    }
    if (!online) {
      const id = wornSkin();
      return { id: id, aura: id === 9 };
    }
    if (mine) {
      const id = wornSkin();
      return { id: id, aura: id === 9 };
    }
    const opp = Math.max(0, Math.min(9, state.opponentSkin | 0));
    return { id: opp, aura: opp === 9 };
  }

  function lodForPiece(piece) {
    if (typeof selected !== 'undefined' && selected === piece) return 'full';
    if (!state.auraAllowed && piece.userData.skinId === 9) return 'far';
    if (typeof camera === 'undefined' || !camera) return 'far';
    const dist = camera.position.distanceTo(piece.position);
    // Клетка на кубе равна 1. Дальняя сторона при обычном виде уходит дальше.
    if (dist <= 4.6) return 'full';
    if (dist <= 8.2) return 'medium';
    // Сейчас это только для искр девятого скина. Головы и карты не режутся.
    const view = (typeof controls !== 'undefined' && controls && controls.target)
      ? camera.position.distanceTo(controls.target)
      : dist;
    if (view > 14 && dist <= view + 1.2) return 'medium';
    return 'far';
  }

  function makeCanvasTexture(kind, light) {
    const key = kind + (light ? '-l' : '-d');
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    let ctx = c.getContext('2d');
    if (kind === 'wood') {
      ctx.fillStyle = light ? '#c9a36a' : '#5c3b22';
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = light ? 'rgba(90,50,20,0.25)' : 'rgba(20,10,4,0.32)';
        ctx.beginPath();
        ctx.moveTo(0, i * 8 + 2);
        ctx.bezierCurveTo(36, i * 8, 84, i * 8 + 7, 128, i * 8 + 1);
        ctx.stroke();
      }
    } else if (kind === 'amber') {
      makeAmberInclusionsTexture(light, c, ctx);
    } else if (kind === 'malachite' || kind === 'malachiteGlass') {
      const glass = kind === 'malachiteGlass';
      c.width = 256;
      c.height = 256;
      ctx = c.getContext('2d');
      ctx.fillStyle = light ? (glass ? '#4caf74' : '#2f8f5c') : (glass ? '#03140c' : '#0a3d2a');
      ctx.fillRect(0, 0, 256, 256);
      const bands = light
        ? ['#1f7a4d', '#2e9b62', '#3fae74', '#57c98c', '#8ee0b4']
        : (glass
          ? ['#021008', '#04180e', '#062414', '#08301a', '#0a3c22']
          : ['#06301f', '#0a4a30', '#0f6040', '#14754e', '#1f8a5c']);
      for (let b = 0; b < 8; b++) {
        const cx = 28 + amberNoise(b + 4) * 200;
        const cy = 24 + amberNoise(b + 14) * 200;
        for (let r = 46; r > 3; r -= 4) {
          ctx.beginPath();
          ctx.strokeStyle = bands[Math.floor(r / 4) % bands.length];
          ctx.globalAlpha = glass ? 0.48 : 0.88;
          ctx.lineWidth = 2.4;
          ctx.ellipse(cx + (46 - r) * 0.15, cy, r, r * 0.72, (b % 3) * 0.55, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = light ? 'rgba(190,255,214,0.55)' : (glass ? 'rgba(40,110,70,0.35)' : 'rgba(120,220,160,0.42)');
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(amberNoise(i + 30) * 256, 0);
        ctx.bezierCurveTo(amberNoise(i + 40) * 256, 70, amberNoise(i + 50) * 256, 170, amberNoise(i + 60) * 256, 256);
        ctx.stroke();
      }
    } else if (kind === 'marble') {
      ctx.fillStyle = light ? '#f4f1ea' : '#24272e';
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 14; i++) {
        ctx.strokeStyle = light ? 'rgba(110,110,120,0.35)' : 'rgba(190,190,200,0.22)';
        ctx.beginPath();
        ctx.moveTo((i * 17) % 128, 0);
        ctx.lineTo((i * 29) % 128, 128);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = light ? '#ddd' : '#222';
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const once = kind === 'amber' || kind === 'malachite' || kind === 'malachiteGlass';
    tex.repeat.set(once ? 1 : 1.4, once ? 1 : 1.4);
    texCache.set(key, tex);
    return tex;
  }

  // Ровный ряд чисел вместо Math.random: картинка янтаря не прыгает при каждом открытии.
  function amberNoise(i) {
    const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function makeAmberInclusionsTexture(light, canvas, ctx) {
    const c = canvas || document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const base = g.createRadialGradient(210, 180, 30, 256, 256, 340);
    if (light) {
      base.addColorStop(0, '#f6d48a');
      base.addColorStop(0.35, '#e0a043');
      base.addColorStop(0.7, '#c46a1c');
      base.addColorStop(1, '#8a4310');
    } else {
      base.addColorStop(0, '#c47832');
      base.addColorStop(0.4, '#8a4216');
      base.addColorStop(0.75, '#5a280c');
      base.addColorStop(1, '#2c1206');
    }
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 16; i++) {
      const x = amberNoise(i + 2) * 512;
      const y = amberNoise(i + 9) * 512;
      const blob = g.createRadialGradient(x, y, 4, x, y, 36 + amberNoise(i + 4) * 40);
      blob.addColorStop(0, light ? 'rgba(255, 226, 150, 0.5)' : 'rgba(220, 140, 52, 0.38)');
      blob.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = blob;
      g.beginPath();
      g.arc(x, y, 80, 0, Math.PI * 2);
      g.fill();
    }

    // Пузырьки: светлый ободок и чуть темнее середина.
    for (let i = 0; i < 46; i++) {
      const x = amberNoise(i + 20) * 512;
      const y = amberNoise(i + 40) * 512;
      const r = 1.4 + amberNoise(i + 60) * 4.2;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = light ? 'rgba(255, 236, 190, 0.72)' : 'rgba(236, 176, 86, 0.55)';
      g.fill();
      g.beginPath();
      g.arc(x - r * 0.25, y - r * 0.2, r * 0.38, 0, Math.PI * 2);
      g.fillStyle = light ? 'rgba(255, 250, 230, 0.85)' : 'rgba(255, 214, 140, 0.55)';
      g.fill();
    }

    // Трещинки.
    g.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      g.strokeStyle = light ? 'rgba(120, 48, 10, 0.38)' : 'rgba(20, 8, 2, 0.48)';
      g.beginPath();
      let x = amberNoise(i + 80) * 512;
      let y = amberNoise(i + 100) * 512;
      g.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += (amberNoise(i * 7 + j + 3) - 0.5) * 36;
        y += (amberNoise(i * 5 + j + 11) - 0.5) * 36;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    // Тёмные растительные остатки.
    for (let i = 0; i < 12; i++) {
      const x = amberNoise(i + 140) * 512;
      const y = amberNoise(i + 160) * 512;
      const r = 3 + amberNoise(i + 180) * 8;
      g.fillStyle = light ? 'rgba(70, 28, 8, 0.42)' : 'rgba(16, 6, 2, 0.5)';
      g.beginPath();
      g.ellipse(x, y, r, r * (0.45 + amberNoise(i + 190) * 0.4), amberNoise(i + 200) * 3, 0, Math.PI * 2);
      g.fill();
    }
    if (!canvas) {
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 1);
      return tex;
    }
    return null;
  }

  function makeAmberNormalMap() {
    const key = 'amber-normal';
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8080ff';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 180; i++) {
      const x = amberNoise(i + 3) * 128;
      const y = amberNoise(i + 17) * 128;
      const r = 1 + amberNoise(i + 29) * 2.4;
      const nx = Math.round(128 + (amberNoise(i + 41) - 0.5) * 46);
      const ny = Math.round(128 + (amberNoise(i + 53) - 0.5) * 46);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgb(' + nx + ', ' + ny + ', 255)';
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    texCache.set(key, tex);
    return tex;
  }

  function palette(skinId, color) {
    const white = color === 'white';
    const table = {
      1: white
        ? { body: 0xc9a36a, trim: 0xa67c42, rough: 0.28, metal: 0.08, emit: 0x000000, emitI: 0, map: 'wood', gloss: true }
        : { body: 0x6a4428, trim: 0x3a2414, rough: 0.3, metal: 0.08, emit: 0x2a180c, emitI: 0.12, map: 'wood', gloss: true },
      2: white
        ? { body: 0xfff1dc, trim: 0xe8b45a, rough: 0.08, metal: 0.0, emit: 0xff9a32, emitI: 0.16, map: 'amber', amber: true }
        : { body: 0xd49258, trim: 0x8a3a12, rough: 0.1, metal: 0.0, emit: 0xff7a22, emitI: 0.12, map: 'amber', amber: true },
      3: white
        ? { body: 0xfff8ee, trim: 0xe2b657, rough: 0.42, metal: 0.06, emit: 0xe8dfd0, emitI: 0.28 }
        : { body: 0x1a2740, trim: 0xc4a04a, rough: 0.32, metal: 0.28, emit: 0x243656, emitI: 0.28 },
      4: white
        ? { body: 0xf2efe8, trim: 0xb08d57, rough: 0.34, metal: 0.12, emit: 0x000000, emitI: 0, map: 'marble' }
        : { body: 0x4e5664, trim: 0x8c6a3a, rough: 0.3, metal: 0.16, emit: 0x2a3240, emitI: 0.24, map: 'marble' },
      5: white
        ? { body: 0x2fbf72, trim: 0xd5dde6, rough: 0.08, metal: 0.0, emit: 0x146b40, emitI: 0.04, glass: true, malachiteGlass: true, map: 'malachiteGlass' }
        : { body: 0x03140c, trim: 0x8a9690, rough: 0.08, metal: 0.0, emit: 0x010805, emitI: 0.02, glass: true, malachiteGlass: true, map: 'malachiteGlass' },
      6: white
        ? { body: 0xc5ced8, trim: 0xe7eef6, rough: 0.07, metal: 0.98, emit: 0x000000, emitI: 0, gem: 0x1d5fd0 }
        : { body: 0x5c6776, trim: 0xd5dee8, rough: 0.09, metal: 0.96, emit: 0x000000, emitI: 0, gem: 0xc41838 },
      7: white
        ? { body: 0x2e8b57, trim: 0xd4af55, rough: 0.16, metal: 0.0, emit: 0x0a3d2a, emitI: 0.05, malachite: true, map: 'malachite', gem: 0x1f8a4c }
        : { body: 0x0a3d2a, trim: 0xc4a04a, rough: 0.18, metal: 0.0, emit: 0x04180f, emitI: 0.04, malachite: true, map: 'malachite', gem: 0x1f8a4c },
      8: white
        ? { body: 0xe4e0ea, trim: 0xf3eef6, rough: 0.06, metal: 0.98, emit: 0x000000, emitI: 0, gem: 0xf4f7ff, onyx: 0x0a0a0c }
        : { body: 0x0a0a0c, trim: 0xd5dbe6, rough: 0.04, metal: 0.22, emit: 0x000000, emitI: 0, gem: 0xf4f7ff, onyx: 0x070709 },
      9: white
        ? { body: 0xd8d0c4, trim: 0xcfc4b2, rough: 0.32, metal: 0.12, emit: 0x8aa0c4, emitI: 0.02, gem: 0xe8e0d4, living: true }
        : { body: 0x0a0a0c, trim: 0x2a2a32, rough: 0.14, metal: 0.55, emit: 0x060608, emitI: 0.02, gem: 0x1a1a22, living: true }
    };
    return table[skinId] || table[1];
  }

  function buildMaterial(skinId, color, role, lod) {
    const p = palette(skinId, color);
    const usePhysical = typeof THREE.MeshPhysicalMaterial === 'function' && (skinId === 1 || skinId === 2 || skinId === 3 || skinId === 5 || skinId >= 6);
    const Mat = usePhysical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const opts = {
      color: role === 'gem' ? (p.gem || p.trim) : (role === 'trim' ? p.trim : (role === 'mark' ? (color === 'white' ? 0x2a241c : 0xe8d7b0) : p.body)),
      metalness: (role === 'trim' || role === 'gem') ? Math.min(1, (p.metal || 0) + 0.04) : (p.metal || 0),
      roughness: role === 'mark' ? 0.5 : (role === 'gem' ? 0.12 : p.rough),
      emissive: role === 'body' ? p.emit : 0x000000,
      emissiveIntensity: role === 'body' ? p.emitI : 0
    };
    if (role === 'body' && p.map) opts.map = makeCanvasTexture(p.map, color === 'white');
    if (role === 'body' && skinId >= 3 && skinId !== 5 && skinId !== 7 && figureBuilder && figureBuilder.fluteMap()) {
      opts.normalMap = figureBuilder.fluteMap();
      opts.normalScale = new THREE.Vector2(0.7, 0.7);
    }
    if (skinId === 5 && role === 'body') opts.flatShading = true;
    if ((role === 'trim' || role === 'gem') && (p.malachite || p.malachiteGlass)) {
      opts.metalness = role === 'gem' ? 0.12 : (p.malachite ? 0.92 : 0.78);
      opts.roughness = role === 'gem' ? 0.12 : 0.16;
    }
    if (p.glass && role === 'body') {
      // Кристалл оставляем камнем, не пустым стеклом: иначе внутри снова видна пустота.
      opts.transparent = false;
      opts.opacity = 1;
      opts.depthWrite = true;
      if (usePhysical) {
        opts.transmission = 0;
        opts.ior = 1.55;
        opts.clearcoat = 1;
        opts.clearcoatRoughness = 0.06;
        opts.envMapIntensity = 1.35;
      }
    } else if (p.amber && role === 'body') {
      // Иван 26.12.2026: фигуры были слишком прозрачные. Оставляем плотный янтарь, без призрачного вида.
      opts.transparent = true;
      opts.opacity = color === 'white' ? 0.97 : 0.98;
      opts.depthWrite = true;
      opts.map = makeCanvasTexture('amber', color === 'white');
      opts.emissiveMap = opts.map;
      opts.normalMap = makeAmberNormalMap();
      opts.normalScale = new THREE.Vector2(0.32, 0.32);
      if (usePhysical) {
        opts.transmission = color === 'white' ? 0.08 : 0.04;
        opts.ior = 1.54;
        opts.clearcoat = 0.95;
        opts.clearcoatRoughness = 0.08;
        opts.envMapIntensity = 1.35;
      }
    } else if (usePhysical && p.gloss) {
      opts.clearcoat = 0.7;
      opts.clearcoatRoughness = 0.18;
    } else if (usePhysical && skinId === 3) {
      opts.clearcoat = 0.9;
      opts.clearcoatRoughness = 0.10;
    } else if (usePhysical && p.malachite && role === 'body') {
      opts.clearcoat = 1;
      opts.clearcoatRoughness = 0.08;
      opts.envMapIntensity = 1.2;
      opts.roughness = 0.16;
      opts.metalness = 0;
    } else if (usePhysical && skinId === 9) {
      opts.clearcoat = color === 'white' ? 0.35 : 1;
      opts.clearcoatRoughness = color === 'white' ? 0.28 : 0.05;
      opts.envMapIntensity = color === 'white' ? 0.55 : 1.6;
      opts.roughness = role === 'body' ? (color === 'white' ? 0.34 : 0.12) : opts.roughness;
    } else if (usePhysical && skinId === 6) {
      opts.clearcoat = 0.35;
      opts.clearcoatRoughness = 0.08;
      opts.envMapIntensity = 1.45;
    } else if (usePhysical && skinId === 8) {
      // Платина чуть розовато-серая, оникс зеркальный, как обсидиан.
      opts.clearcoat = color === 'white' ? 0.55 : 1;
      opts.clearcoatRoughness = 0.04;
      opts.envMapIntensity = color === 'white' ? 1.5 : 1.7;
      if (color === 'black' && role === 'body') {
        opts.color = p.onyx || 0x0a0a0c;
        opts.metalness = 0.18;
        opts.roughness = 0.04;
      }
    } else if (usePhysical && skinId >= 6) {
      opts.clearcoat = 0.4;
      opts.clearcoatRoughness = 0.16;
    }
    if (role === 'rim') {
      opts.side = THREE.BackSide;
      opts.metalness = Math.max(0, (p.metal || 0) - 0.15);
      opts.roughness = Math.min(1, p.rough + 0.15);
    }
    const mat = new Mat(opts);
    if (usePhysical && skinId === 9 && role === 'body') {
      mat.sheen = new THREE.Color(color === 'white' ? 0xd5e2f4 : 0x243044);
    }
    return mat;
  }

  function shiftTints(skinId, color, role) {
    const white = color === 'white';
    if (role === 'gem') {
      if (skinId === 9) {
        return white
          ? { warm: 0xd8ccff, cool: 0x8a4dff, amt: 0.5 }
          : { warm: 0x3a3448, cool: 0x101014, amt: 0.4 };
      }
      return white
        ? { warm: 0xffe08a, cool: 0x7ec8ff, amt: 0.62 }
        : { warm: 0xff7a8c, cool: 0x6eb6ff, amt: 0.55 };
    }
    if (skinId === 9) {
      return white
        ? { warm: 0xf0d8a8, cool: 0xb7d4f2, amt: 0.52 }
        : { warm: 0x8a5a28, cool: 0x1a3a58, amt: 0.7 };
    }
    if (skinId === 7) {
      return white
        ? { warm: 0x7dcea0, cool: 0x1e6b45, amt: 0.42 }
        : { warm: 0x1f6a44, cool: 0x062016, amt: 0.38 };
    }
    if (skinId >= 6) {
      return white
        ? { warm: 0xffd978, cool: 0xb9d8ff, amt: 0.58 }
        : { warm: 0x8a6230, cool: 0x243848, amt: 0.5 };
    }
    if (skinId === 5) {
      return white
        ? { warm: 0xb7f0cc, cool: 0x3d9a68, amt: 0.4 }
        : { warm: 0x0c3020, cool: 0x020a06, amt: 0.22 };
    }
    if (skinId === 2) {
      return white
        ? { warm: 0xffd27a, cool: 0xc46a18, amt: 0.16 }
        : { warm: 0xb86220, cool: 0x4a1c0a, amt: 0.14 };
    }
    if (skinId === 1) {
      return white
        ? { warm: 0xe0b56a, cool: 0xa67c42, amt: 0.42 }
        : { warm: 0x8a5530, cool: 0x3a2414, amt: 0.4 };
    }
    return white
      ? { warm: 0xffd9a0, cool: 0xd5e2f0, amt: 0.56 }
      : { warm: 0x4a5870, cool: 0x121a28, amt: 0.5 };
  }

  function attachViewShift(mat, skinId, color, role) {
    const tints = shiftTints(skinId, color, role);
    const live = skinId === 9 && role === 'body';
    mat.userData.viewShift = true;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uShiftWarm = { value: new THREE.Color(tints.warm) };
      shader.uniforms.uShiftCool = { value: new THREE.Color(tints.cool) };
      shader.uniforms.uShiftAmt = { value: tints.amt };
      if (live) {
        shader.uniforms.uPulse = livePulse;
        shader.uniforms.uLiveDark = { value: color === 'white' ? 0 : 1 };
      }
      let head = 'uniform vec3 uShiftWarm;\nuniform vec3 uShiftCool;\nuniform float uShiftAmt;\n';
      if (live) head = 'uniform float uPulse;\nuniform float uLiveDark;\n' + head;
      let body = [
        'vec3 viewDir = normalize(vViewPosition);',
        'float ndv = max(dot(normalize(normal), viewDir), 0.0);',
        'float fres = pow(1.0 - ndv, 1.35);',
        'float turn = 0.5 + 0.5 * sin(viewDir.x * 4.4 + viewDir.y * 2.8 + viewDir.z * 3.6);',
        'float nearness = clamp(1.0 - length(vViewPosition) / 18.0, 0.0, 1.0);',
        'vec3 tint = mix(uShiftCool, uShiftWarm, turn);',
        'tint = mix(tint, uShiftWarm, fres * 0.7);',
        'vec3 shifted = mix(gl_FragColor.rgb, tint, 0.42 + 0.28 * fres);',
        'shifted += tint * fres * 0.22;',
        'float k = clamp(uShiftAmt * (0.55 + 0.45 * turn) + nearness * 0.16 + fres * 0.18, 0.0, 0.78);',
        'gl_FragColor.rgb = mix(gl_FragColor.rgb, shifted, k);'
      ].join('\n');
      if (live) {
        body = [
          'vec3 viewDir = normalize(vViewPosition);',
          'vec3 nrm = normalize(normal);',
          'float ndv = max(dot(nrm, viewDir), 0.0);',
          'float fres = pow(1.0 - ndv, 1.7);',
          'float film = 0.5 + 0.5 * sin(ndv * 7.2 + viewDir.x * 3.6 + viewDir.y * 2.1 + viewDir.z * 2.8 + uPulse * 1.6);',
          'float turn = 0.5 + 0.5 * sin(viewDir.x * 4.4 + viewDir.y * 2.6 + viewDir.z * 3.5);',
          'float nearness = clamp(1.0 - length(vViewPosition) / 15.5, 0.0, 1.0);',
          'vec3 neon = uShiftWarm;',
          'if (uLiveDark > 0.5) {',
          '  vec3 lit = gl_FragColor.rgb;',
          '  float luma = dot(lit, vec3(0.30, 0.50, 0.20));',
          '  vec3 ink = vec3(0.02 + luma * 0.42);',
          '  vec3 steel = vec3(0.16, 0.34, 0.58);',
          '  vec3 oil = vec3(0.10, 0.42, 0.36);',
          '  vec3 bronze = vec3(0.52, 0.30, 0.10);',
          '  float band = film * 0.72 + turn * 0.42 + nearness * 0.28;',
          '  band = band - floor(band);',
          '  vec3 shift = mix(steel, oil, clamp(band * 3.0, 0.0, 1.0));',
          '  shift = mix(shift, bronze, clamp((band - 0.34) * 3.0, 0.0, 1.0));',
          '  shift = mix(shift, steel, clamp((band - 0.67) * 3.0, 0.0, 1.0));',
          '  float ribbon = smoothstep(0.28, 0.78, film);',
          '  float face = ribbon * (0.22 + turn * 0.18 + nearness * 0.42);',
          '  vec3 living = mix(ink, ink * 0.45 + shift * 0.38, face);',
          '  living += vec3(luma * (0.28 + fres * 0.18));',
          '  living += shift * fres * (0.55 + turn * 0.20 + nearness * 0.85);',
          '  living += shift * ribbon * (0.08 + nearness * 0.22);',
          '  gl_FragColor.rgb = living;',
          '} else {',
          '  vec3 lit = gl_FragColor.rgb;',
          '  vec3 cool = vec3(0.62, 0.76, 0.95);',
          '  vec3 warm = vec3(0.95, 0.82, 0.58);',
          '  vec3 lilac = vec3(0.78, 0.68, 0.92);',
          '  float band = film * 0.70 + turn * 0.40 + nearness * 0.25;',
          '  band = band - floor(band);',
          '  vec3 shift = mix(cool, warm, clamp(band * 3.0, 0.0, 1.0));',
          '  shift = mix(shift, lilac, clamp((band - 0.34) * 3.0, 0.0, 1.0));',
          '  shift = mix(shift, cool, clamp((band - 0.67) * 3.0, 0.0, 1.0));',
          '  vec3 base = lit * 0.62;',
          '  vec3 pearl = mix(base, shift, 0.34 + turn * 0.22 + nearness * 0.18);',
          '  pearl = mix(pearl, shift, fres * (0.32 + nearness * 0.28));',
          '  pearl += shift * fres * (0.08 + 0.10 * uPulse + nearness * 0.10);',
          '  gl_FragColor.rgb = pearl;',
          '}'
        ].join('\n');
      }
      if (skinId === 2 && role === 'body') {
        body += [
          '',
          'float amberFace = pow(ndv, 0.72);',
          'float amberRim = pow(1.0 - ndv, 2.1);',
          'vec3 amberDeep = gl_FragColor.rgb * vec3(0.42, 0.20, 0.06);',
          'vec3 amberHoney = gl_FragColor.rgb * vec3(1.22, 0.78, 0.28) + vec3(0.14, 0.05, 0.00);',
          'gl_FragColor.rgb = mix(amberHoney, amberDeep, 0.35 + amberFace * 0.55);',
          'gl_FragColor.rgb += vec3(0.34, 0.16, 0.03) * amberRim;',
          'gl_FragColor.rgb += vec3(0.16, 0.07, 0.01) * (1.0 - amberFace);'
        ].join('\n');
      }
      shader.fragmentShader = head + shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        body + '\n#include <dithering_fragment>'
      );
    };
    if (typeof mat.customProgramCacheKey === 'function') {
      mat.customProgramCacheKey = function () {
        return live ? 'bezdna-view-shift-live-9h' : 'bezdna-view-shift';
      };
    }
  }

  function materialFor(skinId, color, role, lod) {
    const key = [skinId, color, role].join('|');
    if (!matCache.has(key)) matCache.set(key, buildMaterial(skinId, color, role, lod));
    const mat = matCache.get(key).clone();
    attachViewShift(mat, skinId, color, role);
    return mat;
  }

  function originalShiftMat(base, color, role) {
    const mat = base.clone();
    // Пластмасса остаётся своим цветом. Перелив высветлял чёрные фигуры до серых.
    if (color === 'black') {
      if (role === 'body' || role === 'rim') {
        mat.color.setHex(role === 'rim' ? 0x05070c : 0x07090e);
        mat.metalness = 0.08;
        mat.roughness = 0.48;
        if (mat.emissive) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
      return mat;
    }
    attachViewShift(mat, 0, color, role);
    return mat;
  }

  function roleOf(mesh) {
    if (mesh.userData.skinRole) return mesh.userData.skinRole;
    const mat = mesh.userData.skinBaseMat || mesh.material;
    if (!mat) return 'body';
    if (mat.side === THREE.BackSide) return 'rim';
    const hex = mat.color ? mat.color.getHex() : 0;
    if (hex === 0xe2b657 || hex === 0xc4a04a) return 'trim';
    if (hex === 0x2c2822 || hex === 0xd2c09a) return 'mark';
    return 'body';
  }

  function rememberBase(mesh) {
    if (!mesh.userData.skinBaseMat) mesh.userData.skinBaseMat = mesh.material;
  }

  function paintGlowMeta(mesh) {
    if (!mesh.material || !mesh.material.emissive) return;
    mesh.userData.glowHex = mesh.material.emissive.getHex();
    mesh.userData.glowIntensity = mesh.material.emissiveIntensity || 0;
  }

  function clearDecor(piece) {
    const old = piece.userData.skinDecor;
    if (!old) return;
    piece.remove(old);
    old.traverse(child => {
      if (child.geometry && !child.userData.sharedGeo) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
    piece.userData.skinDecor = null;
  }

  function setOriginalVisible(piece, visible) {
    piece.children.forEach(function (child) {
      if (child.userData && child.userData.skinDecor) return;
      child.visible = visible;
      child.traverse(function (node) { node.visible = visible; });
    });
  }

  function addDecor(piece, skinId, lod) {
    clearDecor(piece);
    // 0 — нынешние фигуры. Скин 3 в галерее уже новая форма.
    if (!figureBuilder || !skinId) {
      setOriginalVisible(piece, true);
      return;
    }
    setOriginalVisible(piece, false);
    const p = palette(skinId, piece.userData.color);
    const group = figureBuilder.build(skinId, piece.userData.type, lod, p.trim, p.gem || p.trim, p.body, piece.userData.color);
    group.traverse(function (child) {
      if (!child.isMesh || !child.material) return;
      if (child.userData.keepMaterial) {
        paintGlowMeta(child);
        return;
      }
      const role = child.userData.skinRole || 'body';
      child.material = materialFor(skinId, piece.userData.color, role, lod);
      paintGlowMeta(child);
    });
    // Карта неровностей в r128 работает только если у сетки есть касательные.
    if (skinId === 2) {
      group.traverse(function (child) {
        if (!child.isMesh || !child.geometry) return;
        const geo = child.geometry;
        if (geo.attributes.tangent || !geo.index || !geo.attributes.uv || !geo.attributes.normal) return;
        geo.computeTangents();
      });
    }
    piece.add(group);
    piece.userData.skinDecor = group;
  }

  function applySkinToPiece(piece) {
    if (!piece) return;
    const look = lookForPiece(piece);
    const shapeId = look.id;
    piece.userData.skinId = look.id;
    piece.userData.skinAura = !!look.aura;
    // Форма у всех фигур одна, без среза по расстоянию.
    const lod = 'full';
    piece.userData.skinLod = lod;
    piece.traverse(child => {
      if (!child.isMesh || !child.material || child.userData.skinDecor) return;
      rememberBase(child);
      const role = roleOf(child);
      child.userData.skinRole = role;
      if (shapeId === 0) child.material = originalShiftMat(child.userData.skinBaseMat, piece.userData.color, role);
      paintGlowMeta(child);
    });
    addDecor(piece, shapeId, lod);
  }

  function clearAuras() {
    if (!auraGroup) return;
    while (auraGroup.children.length) {
      const child = auraGroup.children[0];
      auraGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
  }

  function auraSprite() {
    if (texCache.has('aura')) return texCache.get('aura');
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c);
    texCache.set('aura', tex);
    return tex;
  }

  function addAura(piece) {
    if (!auraGroup || !piece) return;
    const count = lodForPiece(piece) === 'full' ? 36 : 14;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 0.28 + (i % 3) * 0.05;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = -0.05 + (i % 5) * 0.08;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const living = piece.userData.skinId === 9;
    const warm = typeof turn !== 'undefined' && turn === 'white';
    const mat = new THREE.PointsMaterial({
      color: living ? (piece.userData.color === 'white' ? 0xcbb6ff : 0x8a8494) : (warm ? 0xffe2a0 : 0xb9d4ff),
      size: 0.07,
      map: auraSprite(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geo, mat);
    points.position.copy(piece.position);
    points.userData.auraPiece = piece;
    auraGroup.add(points);
  }

  function refreshAuras() {
    if (!auraGroup) return;
    clearAuras();
    if (!state.auraAllowed) return;
    if (typeof pieces === 'undefined') return;
    pieces.forEach(piece => {
      if (piece.userData.skinAura) addAura(piece);
    });
  }

  function pulseGod(now) {
    if (typeof pieces === 'undefined') return;
    const wave = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(now / 700));
    const warm = typeof turn !== 'undefined' && turn === 'white';
    pieces.forEach(piece => {
      if (piece.userData.skinId !== 9) return;
      piece.traverse(child => {
        if (!child.isMesh || !child.material || !child.material.emissive || child.userData.skinDecor) return;
        child.material.emissive.setHex(warm ? 0xffc978 : 0x7aa7ff);
        child.material.emissiveIntensity = (state.auraAllowed ? 0.25 : 0.12) + wave * (state.auraAllowed ? 0.45 : 0.12);
      });
    });
  }

  function lodKey() {
    if (typeof pieces === 'undefined' || !pieces.length) return '';
    return pieces.map(function (piece) {
      return lodForPiece(piece) + (piece === selected ? 's' : '');
    }).join('');
  }

  function refreshLodIfNeeded() {
    // Внешний вид больше не режется расстоянием. Пересборка при зуме
    // давала мигание голов и текстуры.
    return;
  }

  function applyAllSkins() {
    if (typeof pieces === 'undefined' || !pieces.length) return;
    pieces.forEach(applySkinToPiece);
    lastLodKey = lodKey();
    refreshAuras();
    fillChosenSkins();
    updatePanelStatus();
  }

  function tickFps(now) {
    state.frames += 1;
    if (now - state.fpsStamp >= 500) {
      state.fps = Math.round((state.frames * 1000) / (now - state.fpsStamp));
      state.frames = 0;
      state.fpsStamp = now;
      if (state.fps < 50) {
        if (!state.lowFpsSince) state.lowFpsSince = now;
      } else {
        state.lowFpsSince = 0;
      }
      const wantAura = !(state.lowFpsSince && now - state.lowFpsSince >= 1500);
      if (wantAura !== state.auraAllowed) {
        state.auraAllowed = wantAura;
        applyAllSkins();
      }
      updatePanelStatus();
    }
    pulseGod(now);
    livePulse.value = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 700));
    if (now - lodStamp > 220) {
      lodStamp = now;
      refreshLodIfNeeded();
    }
    if (auraGroup) {
      auraGroup.children.forEach((points, idx) => {
        const piece = points.userData.auraPiece;
        if (piece) points.position.copy(piece.position);
        points.rotation.y += 0.02;
        if (!piece || piece.userData.skinId !== 9 || !points.material) return;
        const dist = (typeof camera !== 'undefined' && camera)
          ? camera.position.distanceTo(piece.position)
          : 12;
        const near = Math.max(0, Math.min(1, 1 - dist / 14));
        const wave = 0.5 + 0.5 * Math.sin(points.rotation.y * 3.2 + now / 420 + idx);
        const black = piece.userData.color === 'black';
        if (black) {
          points.material.color.setRGB(
            0.42 + near * 0.10 + wave * 0.16,
            0.46 + near * 0.08 + (1 - wave) * 0.12,
            0.50 + near * 0.06 + wave * 0.08
          );
        } else {
          points.material.color.setRGB(
            0.78 + near * 0.08,
            0.72 + wave * 0.10,
            0.92 - wave * 0.08 + near * 0.04
          );
        }
        points.material.size = 0.055 + near * 0.045 + wave * 0.018;
        points.material.opacity = 0.48 + near * 0.42 + wave * 0.08;
      });
    }
  }

  function updatePanelStatus() {
    const el = document.getElementById('skin-game-status');
    if (!el) return;
    const open = unlockedMax();
    let look = 'Открыто до: ' + SKIN_NAMES[open] + '. Пластмасса открыта сразу.';
    if (state.demoSkin) look = 'Примерка: ' + SKIN_NAMES[state.demoSkin] + '. ' + look;
    if (!state.auraAllowed) look += ' Опал упрощён.';
    el.textContent = look;
  }

  function syncFromGame() {
    state.mode = (typeof gameMode !== 'undefined' && gameMode === 'pvp') ? 'pvp' : 'ai';
    if (typeof aiLevel !== 'undefined') state.aiLevel = aiLevel | 0;
    if (typeof onlineMatchActive !== 'undefined' && onlineMatchActive && typeof currentOnlinePlayerColor === 'string' && currentOnlinePlayerColor) {
      state.localColor = currentOnlinePlayerColor;
    } else {
      state.localColor = 'white';
    }
    const pack = window.bezdnaMatchSkins;
    if (pack && state.mode === 'pvp' && typeof onlineMatchActive !== 'undefined' && onlineMatchActive) {
      state.opponentSkin = state.localColor === 'white' ? (pack.black | 0) : (pack.white | 0);
    } else if (!(typeof onlineMatchActive !== 'undefined' && onlineMatchActive)) {
      state.opponentSkin = 0;
    }
  }

  function fillChosenSkins() {
    const sel = document.getElementById('skin-chosen');
    if (!sel) return;
    const max = unlockedMax();
    let keep = state.chosenSkin;
    try {
      const saved = parseInt(localStorage.getItem(SKIN_KEY) || String(keep), 10);
      if (Number.isFinite(saved)) keep = saved;
    } catch (e) {}
    if (keep !== 0) keep = Math.max(1, Math.min(max, keep || max));
    sel.innerHTML = '';
    for (let i = 0; i <= 9; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      const locked = i > 0 && i > max;
      opt.textContent = skinTitle(i) + (locked ? ' · закрыт' : '');
      opt.disabled = locked;
      if (i === keep) opt.selected = true;
      sel.appendChild(opt);
    }
    state.chosenSkin = keep;
    try { localStorage.setItem(SKIN_KEY, String(keep)); } catch (e) {}
  }

  function demoReady() {
    try {
      const at = parseInt(localStorage.getItem(DEMO_KEY) || '0', 10);
      if (!at) return true;
      return Date.now() - at >= 7 * 24 * 60 * 60 * 1000;
    } catch (e) {
      return true;
    }
  }

  function startDemo(skinId) {
    const id = Math.max(1, Math.min(9, skinId | 0));
    if (!demoReady()) return false;
    state.demoSkin = id;
    state._demoNoted = false;
    try { localStorage.setItem(DEMO_KEY, String(Date.now())); } catch (e) {}
    applyAllSkins();
    updatePanelStatus();
    return true;
  }

  function unlockLine(skinId) {
    if (!skinId) return 'Пластмасса открыта сразу';
    const rank = RANK_NEED[skinId] || 'ТЬМА';
    const at = RANK_AT[rank] || 0;
    return 'Откроется на звании ' + rank + ' (' + at + ')';
  }

  function maybeShowUnlock() {
    const open = unlockedMax();
    let seen = 0;
    try { seen = parseInt(localStorage.getItem(UNLOCK_SEEN_KEY) || '0', 10) || 0; } catch (e) {}
    if (!seen) {
      try { localStorage.setItem(UNLOCK_SEEN_KEY, String(open)); } catch (e) {}
      return;
    }
    if (open <= seen) return;
    try { localStorage.setItem(UNLOCK_SEEN_KEY, String(open)); } catch (e) {}
    try {
      const log = JSON.parse(localStorage.getItem(UNLOCK_LOG_KEY) || '[]');
      const day = new Date().toISOString().slice(0, 10);
      log.push(day + ' — открыт скин «' + SKIN_NAMES[open] + '»');
      localStorage.setItem(UNLOCK_LOG_KEY, JSON.stringify(log.slice(-20)));
    } catch (e) {}
    showUnlockCard(open);
  }

  function showUnlockCard(skinId) {
    let card = document.getElementById('skin-unlock-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'skin-unlock-card';
      document.body.appendChild(card);
    }
    card.innerHTML = '<div>Открыт скин: ' + SKIN_NAMES[skinId] + '</div>'
      + '<button type="button" id="skin-unlock-wear">Сразу надеть</button>'
      + '<a href="kollekciya.html">Посмотреть в галерее</a>'
      + '<button type="button" id="skin-unlock-close">Закрыть</button>';
    card.style.display = 'block';
    document.getElementById('skin-unlock-wear').onclick = function () {
      state.chosenSkin = skinId;
      try { localStorage.setItem(SKIN_KEY, String(skinId)); } catch (e) {}
      fillChosenSkins();
      applyAllSkins();
      card.style.display = 'none';
    };
    document.getElementById('skin-unlock-close').onclick = function () {
      card.style.display = 'none';
    };
  }

  function ensurePanel() {
    if (window.BEZDNA_SKINS_GALLERY) return;
    if (panelReady || !document.body) return;
    const host = document.getElementById('mode-panel');
    if (!host) return;
    panelReady = true;
    const style = document.createElement('style');
    style.textContent = [
      '#skin-game-box{margin-top:6px;text-align:left}',
      '#skin-game-box label{display:block;font-size:9px;margin:4px 0 2px}',
      '#skin-game-box select,#skin-game-box button,#skin-game-box a{width:100%;box-sizing:border-box;background:#041204;color:#c8ffc8;border:1px solid #1d6b1d;font:10px "Courier New",monospace;padding:3px;margin-top:3px;display:block;text-align:center;text-decoration:none}',
      '#skin-game-status{margin-top:4px;color:#9dffb0;font-size:9px;line-height:1.25}',
      '#mode-panel{max-height:calc(100vh - 250px);overflow:auto}',
      '#skin-unlock-card{display:none;position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:8000;width:min(320px,calc(100vw - 24px));background:rgba(0,8,0,0.96);border:1px solid #f5d742;color:#f5d742;padding:12px;font:13px "Courier New",monospace;text-align:center;animation:skinUnlockIn 0.6s ease}',
      '@keyframes skinUnlockIn{from{opacity:0;transform:translateX(-50%) scale(0.92)}to{opacity:1;transform:translateX(-50%) scale(1)}}',
      '#skin-unlock-card button,#skin-unlock-card a{display:block;margin-top:8px;color:#c8ffc8}'
    ].join('');
    document.head.appendChild(style);

    const box = document.createElement('div');
    box.id = 'skin-game-box';
    box.innerHTML = [
      '<label>Мой скин</label>',
      '<select id="skin-chosen"></select>',
      '<label>Примерка на одну партию</label>',
      '<select id="skin-demo-pick"></select>',
      '<button type="button" id="skin-demo">Примерить</button>',
      '<a href="kollekciya.html">Коллекция скинов</a>',
      '<div id="skin-game-status"></div>'
    ].join('');
    host.appendChild(box);
    fillChosenSkins();
    const demoPick = document.getElementById('skin-demo-pick');
    for (let i = 1; i <= 9; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = skinTitle(i);
      demoPick.appendChild(opt);
    }
    demoPick.value = '9';
    document.getElementById('skin-chosen').addEventListener('change', function () {
      const picked = parseInt(this.value, 10);
      state.chosenSkin = Number.isFinite(picked) ? picked : 1;
      try { localStorage.setItem(SKIN_KEY, String(state.chosenSkin)); } catch (e) {}
      applyAllSkins();
      updatePanelStatus();
    });
    document.getElementById('skin-demo').addEventListener('click', function () {
      if (!demoReady()) {
        updatePanelStatus();
        const el = document.getElementById('skin-game-status');
        if (el) el.textContent = 'Примерка снова через неделю. Открытые скины можно надеть сразу.';
        return;
      }
      const trial = parseInt(document.getElementById('skin-demo-pick').value, 10) || 9;
      startDemo(trial);
    });
    updatePanelStatus();
    if (typeof layoutRightPanels === 'function') layoutRightPanels();
    if (typeof applyDomI18n === 'function') applyDomI18n();
  }

  function wrapGameFns() {
    if (typeof createPiece === 'function' && !createPiece._skinWrapped) {
      const rawCreate = createPiece;
      createPiece = function (type, color, z, y, x) {
        const piece = rawCreate(type, color, z, y, x);
        applySkinToPiece(piece);
        return piece;
      };
      createPiece._skinWrapped = true;
    }
    if (typeof setupPieces === 'function' && !setupPieces._skinWrapped) {
      const rawSetup = setupPieces;
      setupPieces = function () {
        if (state.demoSkin && state._demoSeenSetup) {
          state.demoSkin = 0;
          state._demoSeenSetup = false;
        } else if (state.demoSkin) {
          state._demoSeenSetup = true;
        }
        const result = rawSetup();
        syncFromGame();
        applyAllSkins();
        return result;
      };
      setupPieces._skinWrapped = true;
    }
    if (typeof highlightValidMoves === 'function' && !highlightValidMoves._skinWrapped) {
      const rawHi = highlightValidMoves;
      highlightValidMoves = function () {
        applyAllSkins();
        return rawHi();
      };
      highlightValidMoves._skinWrapped = true;
    }
    if (typeof clearHL === 'function' && !clearHL._skinWrapped) {
      const rawClear = clearHL;
      clearHL = function () {
        const result = rawClear();
        applyAllSkins();
        return result;
      };
      clearHL._skinWrapped = true;
    }
    if (typeof updateLevel === 'function' && !updateLevel._skinWrapped) {
      const rawLevel = updateLevel;
      updateLevel = function () {
        const result = rawLevel.apply(this, arguments);
        syncFromGame();
        applyAllSkins();
        return result;
      };
      updateLevel._skinWrapped = true;
    }
    if (typeof setMode === 'function' && !setMode._skinWrapped) {
      const rawMode = setMode;
      setMode = function () {
        const result = rawMode.apply(this, arguments);
        syncFromGame();
        applyAllSkins();
        return result;
      };
      setMode._skinWrapped = true;
    }
  }

  function ensureEnvMap() {
    if (typeof scene === 'undefined' || !scene || scene.environment) return;
    if (typeof renderer === 'undefined' || !renderer) return;
    if (typeof THREE.PMREMGenerator !== 'function') return;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#202838');
    g.addColorStop(0.5, '#0a0e16');
    g.addColorStop(1, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
    x.fillStyle = 'rgba(255,240,210,0.9)';
    x.beginPath();
    x.ellipse(70, 40, 40, 18, 0, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(180,210,255,0.7)';
    x.beginPath();
    x.ellipse(190, 55, 34, 16, 0, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(120,255,170,0.28)';
    x.beginPath();
    x.ellipse(128, 92, 52, 12, 0, 0, 7);
    x.fill();
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pmrem.fromEquirectangular(t).texture;
    t.dispose();
    pmrem.dispose();
  }

  function classicKnightGeometry() {
    const s = new THREE.Shape();
    s.moveTo(0.00, 0.00);
    s.lineTo(0.12, 0.00);
    s.lineTo(0.15, 0.10);
    s.quadraticCurveTo(0.20, 0.18, 0.14, 0.26);
    s.quadraticCurveTo(0.24, 0.30, 0.32, 0.33);
    s.lineTo(0.36, 0.37);
    s.lineTo(0.34, 0.42);
    s.quadraticCurveTo(0.24, 0.52, 0.14, 0.47);
    s.lineTo(0.12, 0.50);
    s.lineTo(0.17, 0.64);
    s.lineTo(0.05, 0.50);
    s.lineTo(0.01, 0.57);
    s.lineTo(-0.05, 0.40);
    s.quadraticCurveTo(-0.09, 0.24, -0.02, 0.10);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.016,
      bevelSegments: 2,
      curveSegments: 12
    });
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    return geo;
  }

  function classicBishopGeometry() {
    const pts = [
      new THREE.Vector2(0.15, 0.00),
      new THREE.Vector2(0.12, 0.07),
      new THREE.Vector2(0.055, 0.18),
      new THREE.Vector2(0.09, 0.26),
      new THREE.Vector2(0.038, 0.40),
      new THREE.Vector2(0.078, 0.48),
      new THREE.Vector2(0.012, 0.56)
    ];
    return new THREE.LatheGeometry(pts, 18);
  }

  function attachClassicPiece(piece) {
    const type = piece.userData.type;
    const isWhite = piece.userData.color === 'white';
    const body = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xfff8ee : 0x07090e,
      metalness: isWhite ? 0.06 : 0.08,
      roughness: isWhite ? 0.42 : 0.48,
      emissive: isWhite ? 0xe8dfd0 : 0x000000,
      emissiveIntensity: isWhite ? 0.28 : 0
    });
    const brass = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xe2b657 : 0xc4a04a,
      metalness: isWhite ? 0.62 : 0.72,
      roughness: isWhite ? 0.34 : 0.28
    });
    const mark = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x2c2822 : 0xd2c09a,
      metalness: 0.04,
      roughness: 0.5
    });
    const rimMeshes = [];
    function part(geo, mat, px, py, pz, rx, ry, rz) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(px || 0, py || 0, pz || 0);
      if (rx) mesh.rotation.x = rx;
      if (ry) mesh.rotation.y = ry;
      if (rz) mesh.rotation.z = rz;
      mesh.userData.skinRole = mat === brass ? 'trim' : (mat === mark ? 'mark' : 'body');
      piece.add(mesh);
      if (mat === body) rimMeshes.push(mesh);
      return mesh;
    }
    part(new THREE.CylinderGeometry(0.26, 0.32, 0.07, 28), body, 0, -0.30, 0);
    part(new THREE.CylinderGeometry(0.305, 0.305, 0.02, 28), brass, 0, -0.255, 0);
    part(new THREE.CylinderGeometry(0.17, 0.21, 0.04, 24), body, 0, -0.22, 0);
    if (type === 'pawn') {
      part(new THREE.CylinderGeometry(0.07, 0.11, 0.18, 16), body, 0, -0.11, 0);
      part(new THREE.SphereGeometry(0.125, 18, 14), body, 0, 0.08, 0);
    } else if (type === 'rook') {
      part(new THREE.CylinderGeometry(0.15, 0.17, 0.32, 20), body, 0, -0.04, 0);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        part(new THREE.BoxGeometry(0.11, 0.14, 0.11), body, Math.sin(a) * 0.11, 0.20, Math.cos(a) * 0.11);
      }
    } else if (type === 'knight') {
      const head = part(classicKnightGeometry(), body, 0, -0.20, 0, 0, isWhite ? -0.55 : Math.PI + 0.55, 0);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), mark);
      eye.position.set(0.10, 0.40, 0.07);
      eye.userData.skinRole = 'mark';
      head.add(eye);
    } else if (type === 'bishop') {
      part(classicBishopGeometry(), body, 0, -0.20, 0);
      part(new THREE.BoxGeometry(0.028, 0.20, 0.07), mark, 0, 0.12, isWhite ? 0.055 : -0.055);
      part(new THREE.SphereGeometry(0.035, 10, 8), body, 0, 0.37, 0);
    } else if (type === 'queen') {
      part(new THREE.CylinderGeometry(0.10, 0.15, 0.34, 20), body, 0, -0.03, 0);
      part(new THREE.TorusGeometry(0.125, 0.016, 8, 24), brass, 0, 0.13, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        part(new THREE.SphereGeometry(0.04, 12, 10), brass, Math.sin(a) * 0.125, 0.20, Math.cos(a) * 0.125);
      }
      part(new THREE.SphereGeometry(0.055, 14, 12), brass, 0, 0.30, 0);
    } else if (type === 'king') {
      part(new THREE.CylinderGeometry(0.115, 0.16, 0.38, 20), body, 0, -0.02, 0);
      part(new THREE.TorusGeometry(0.14, 0.018, 8, 24), brass, 0, 0.15, 0, Math.PI / 2, 0, 0);
      part(new THREE.BoxGeometry(0.07, 0.24, 0.07), brass, 0, 0.32, 0);
      part(new THREE.BoxGeometry(0.26, 0.07, 0.07), brass, 0, 0.35, 0);
    }
    const rimMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xfff6e8 : 0x05070c,
      side: THREE.BackSide,
      roughness: isWhite ? 0.9 : 0.62,
      metalness: isWhite ? 0 : 0.08,
      emissive: isWhite ? 0xd2c8b4 : 0x000000,
      emissiveIntensity: isWhite ? 0.2 : 0
    });
    rimMeshes.forEach(function (mesh) {
      const rim = new THREE.Mesh(mesh.geometry, rimMat);
      rim.position.copy(mesh.position);
      rim.quaternion.copy(mesh.quaternion);
      rim.scale.copy(mesh.scale).multiplyScalar(isWhite ? 1.06 : 1.08);
      rim.userData.skinRole = 'rim';
      piece.add(rim);
    });
  }

  function bootGallery() {
    if (typeof THREE === 'undefined' || !figureBuilder) return;
    const host = document.getElementById('gallery-stage');
    if (!host) return;
    const sceneG = new THREE.Scene();
    sceneG.background = new THREE.Color(0x020805);
    const cameraG = new THREE.PerspectiveCamera(42, host.clientWidth / Math.max(1, host.clientHeight), 0.1, 100);
    cameraG.position.set(0, 1.4, 6.2);
    const rendererG = new THREE.WebGLRenderer({ antialias: true });
    rendererG.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendererG.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(rendererG.domElement);
    sceneG.add(new THREE.AmbientLight(0x8899aa, 0.55));
    const key = new THREE.DirectionalLight(0xfff2dd, 1.1);
    key.position.set(3, 6, 4);
    sceneG.add(key);
    const fill = new THREE.DirectionalLight(0x88aaff, 0.35);
    fill.position.set(-4, 2, -2);
    sceneG.add(fill);
    const group = new THREE.Group();
    sceneG.add(group);
    window.scene = sceneG;
    window.camera = cameraG;
    window.renderer = rendererG;
    window.pieces = [];
    ensureEnvMap();
    let orbit = 0.4;
    let zoom = 6.2;
    let dragging = false;
    let lastX = 0;
    rendererG.domElement.addEventListener('pointerdown', function (e) {
      dragging = true;
      lastX = e.clientX;
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      orbit += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    });
    rendererG.domElement.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoom = Math.max(3.2, Math.min(10, zoom + e.deltaY * 0.004));
    }, { passive: false });
    window.addEventListener('resize', function () {
      const w = host.clientWidth;
      const h = host.clientHeight;
      cameraG.aspect = w / Math.max(1, h);
      cameraG.updateProjectionMatrix();
      rendererG.setSize(w, h);
    });

    function showSkin(id) {
      state.galleryOn = true;
      state.gallerySkin = id;
      while (group.children.length) {
        const child = group.children[0];
        group.remove(child);
      }
      window.pieces = [];
      if (auraGroup) {
        while (auraGroup.children.length) auraGroup.remove(auraGroup.children[0]);
      }
      auraGroup = new THREE.Group();
      sceneG.add(auraGroup);
      const types = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
      types.forEach(function (type, i) {
        const white = new THREE.Group();
        const black = new THREE.Group();
        white.position.set(-2.2 + i * 0.85, 0.15, 0.75);
        black.position.set(-2.2 + i * 0.85, 0.15, -0.75);
        white.userData.color = 'white';
        black.userData.color = 'black';
        white.userData.type = type;
        black.userData.type = type;
        if (id === 0) {
          attachClassicPiece(white);
          attachClassicPiece(black);
        }
        group.add(white);
        group.add(black);
        window.pieces.push(white, black);
        applySkinToPiece(white);
        applySkinToPiece(black);
      });
      refreshAuras();
      const cap = document.getElementById('gallery-caption');
      const max = unlockedMax();
      const locked = id > 0 && id > max;
      if (cap) {
        cap.textContent = skinTitle(id) + (locked ? '. ' + unlockLine(id) + '. Посмотреть можно сейчас, надеть — после звания.' : '. Этот скин уже открыт.');
      }
      if (typeof applyDomI18n === 'function') applyDomI18n();
    }

    const list = document.getElementById('gallery-list');
    if (list) {
      for (let i = 0; i <= 9; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = skinTitle(i);
        btn.addEventListener('click', function () { showSkin(i); });
        list.appendChild(btn);
      }
    }
    const params = new URLSearchParams(location.search);
    const rawSkin = params.get('skin');
    const parsedSkin = rawSkin == null || rawSkin === '' ? 0 : parseInt(rawSkin, 10);
    const start = Number.isFinite(parsedSkin) ? Math.max(0, Math.min(9, parsedSkin)) : 0;
    showSkin(start);

    function frame() {
      requestAnimationFrame(frame);
      const now = performance.now();
      tickFps(now);
      group.rotation.y = orbit;
      cameraG.position.set(0, 1.5, zoom);
      cameraG.lookAt(0, 0.2, 0);
      rendererG.render(sceneG, cameraG);
    }
    frame();
  }

  function boot() {
    if (typeof THREE === 'undefined') return;
    if (window.BEZDNA_SKINS_GALLERY) {
      bootGallery();
      return;
    }
    wrapGameFns();
    ensurePanel();
    syncFromGame();
    if (!auraGroup && typeof scene !== 'undefined' && scene) {
      auraGroup = new THREE.Group();
      scene.add(auraGroup);
    }
    ensureEnvMap();
    applyAllSkins();
    maybeShowUnlock();
  }

  const rawAnimateHook = function loop() {
    requestAnimationFrame(loop);
    if (window.BEZDNA_SKINS_GALLERY) return;
    tickFps(performance.now());
    syncFromGame();
    if (state.demoSkin && typeof gameEnded !== 'undefined' && gameEnded && !state._demoNoted) {
      state._demoNoted = true;
      const el = document.getElementById('skin-game-status');
      if (el) el.textContent = 'Примерка кончилась с этой партией. Чтобы надеть этот скин, нужно звание. Опал открывается на звании БЕЗДНА (2400).';
    }
    if (!auraGroup && typeof scene !== 'undefined' && scene) {
      auraGroup = new THREE.Group();
      scene.add(auraGroup);
      ensureEnvMap();
      applyAllSkins();
    } else {
      ensureEnvMap();
    }
  };

  window.BezdnaSkins = {
    state: state,
    applyAllSkins: applyAllSkins,
    lookForPiece: lookForPiece,
    skinForAiLevel: skinForAiLevel,
    RANK_UNLOCK: RANK_UNLOCK,
    SKIN_NAMES: SKIN_NAMES,
    chosenSkin: function () { return networkSkin(); },
    networkSkin: networkSkin,
    wornSkin: wornSkin,
    unlockedMax: unlockedMax,
    setMatchSkins: function (whiteSkin, blackSkin) {
      window.bezdnaMatchSkins = { white: whiteSkin | 0, black: blackSkin | 0 };
      syncFromGame();
      applyAllSkins();
    }
  };

  if (!window.BEZDNA_SKINS_GALLERY) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        wrapGameFns();
        ensurePanel();
      });
    } else {
      wrapGameFns();
      ensurePanel();
    }
  }
  window.addEventListener('load', function () {
    setTimeout(boot, 400);
    requestAnimationFrame(rawAnimateHook);
  });
})();
