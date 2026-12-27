// Формы фигур по скинам.
// Каждый скин = свой профиль вращения + свой набор деталей. Тип читается по верху.
(function () {
  const geoCache = new Map();
  let fluteTex = null;
  let acanthusTex = null;

  function cachedGeo(key, make) {
    if (!geoCache.has(key)) geoCache.set(key, make());
    return geoCache.get(key);
  }

  function typeHeight(t) {
    if (t === 'pawn') return 0.52;
    if (t === 'rook') return 0.62;
    if (t === 'knight') return 0.58;
    if (t === 'bishop') return 0.70;
    if (t === 'queen') return 0.74;
    return 0.80;
  }

  function typeScale(t) {
    if (t === 'pawn') return 0.86;
    if (t === 'king') return 1.06;
    if (t === 'queen') return 1.02;
    return 1;
  }

  // Профиль от основания (t=0) к верху (t=1). Силуэты намеренно разные.
  function getProfileForLevel(level, pieceType) {
    const points = [];
    const segments = 22;
    const height = typeHeight(pieceType) * (0.92 + level * 0.03);
    const scale = typeScale(pieceType);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      let radius = 0.16;
      if (level === 1) {
        // Лакированное дерево: книзу шире, иначе фигура стоит на тонкой ножке.
        if (t < 0.07) radius = 0.29;
        else if (t < 0.13) radius = 0.24;
        else if (t < 0.20) radius = 0.19;
        else radius = 0.155 - t * 0.025;
      } else if (level === 2) {
        radius = 0.155 - Math.sin(t * Math.PI) * 0.018 - t * 0.02;
        if (t < 0.06) radius = 0.27;
        else if (t < 0.12) radius = 0.22;
      } else if (level === 3) {
        // Фарфор: книзу шире, как устойчивая подставка.
        radius = 0.17 - Math.sin(t * Math.PI) * 0.045 - t * 0.03;
        if (t < 0.07) radius = 0.30;
        else if (t < 0.13) radius = 0.25;
        else if (t < 0.20) radius = 0.21;
      } else if (level === 4) {
        radius = 0.22 - t * 0.05;
        if (t < 0.10) radius = 0.27;
        else if (t < 0.18) radius = 0.24;
      } else if (level === 5) {
        if (t < 0.20) radius = 0.20;
        else if (t < 0.45) radius = 0.14;
        else if (t < 0.70) radius = 0.17;
        else if (t < 0.90) radius = 0.10;
        else radius = 0.04;
      } else if (level === 6) {
        radius = 0.18 + Math.sin(t * Math.PI * 2) * 0.045 - t * 0.03;
        if (t > 0.42 && t < 0.62) radius = 0.24;
      } else if (level === 7) {
        radius = 0.17 - Math.sin(t * Math.PI) * 0.06 + Math.pow(t, 3) * 0.10;
      } else if (level === 8) {
        if (t < 0.08) radius = 0.28;
        else if (t < 0.16) radius = 0.24;
        else radius = 0.21 - Math.sin(t * Math.PI) * 0.03 + Math.pow(t, 2) * 0.06;
        if (t > 0.45 && t < 0.62) radius = 0.26;
      } else {
        radius = 0.19 + Math.sin(t * Math.PI * 3) * 0.035 - t * 0.02;
      }
      points.push(new THREE.Vector2(Math.max(0.02, radius * scale), t * height));
    }
    return points;
  }

  // Профиль не доходит до оси, поэтому без крышек фигура — пустая труба.
  // Точки на оси закрывают низ и верх: фигура становится цельной.
  function closedLathePoints(points) {
    const closed = [new THREE.Vector2(0, points[0].y)];
    for (let i = 0; i < points.length; i++) closed.push(points[i]);
    closed.push(new THREE.Vector2(0, points[points.length - 1].y));
    return closed;
  }

  function latheFor(level, pieceType, lod) {
    let radial;
    if (level === 5) radial = 6;
    else if (level === 2) radial = 28;
    else radial = 18;
    const key = ['lathe-solid', level, pieceType, radial].join('|');
    return cachedGeo(key, function () {
      let geo = new THREE.LatheGeometry(closedLathePoints(getProfileForLevel(level, pieceType)), radial);
      if (level === 5) {
        geo = geo.toNonIndexed();
        geo.computeVertexNormals();
      }
      if (level === 9) {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          const x = pos.getX(i);
          const z = pos.getZ(i);
          // Центр крышки не сдвигаем, иначе верх снова откроется.
          if (x * x + z * z < 0.000001) continue;
          pos.setX(i, x + Math.sin(y * 14) * 0.012);
          pos.setZ(i, z * (1 + Math.sin(y * 9) * 0.04));
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
      }
      return geo;
    });
  }

  function mark(mesh, role) {
    mesh.userData.skinDecor = true;
    mesh.userData.skinRole = role || 'body';
    mesh.userData.sharedGeo = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  }

  function addMesh(group, geo, material, x, y, z, rx, ry, rz, role) {
    const m = mark(new THREE.Mesh(geo, material), role);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    group.add(m);
    return m;
  }

  // Пока собирается фигура, кольца садятся на её силуэт, а не на общий радиус.
  let ringFit = null;

  function bodyRadiusAt(level, pieceType, worldY) {
    const pts = getProfileForLevel(level, pieceType);
    const height = pts[pts.length - 1].y || 1;
    const local = worldY + 0.34;
    const t = Math.max(0, Math.min(1, local / height));
    const f = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const k = f - i;
    let r = pts[i].x * (1 - k) + pts[i + 1].x * k;
    // У опала силуэт чуть волнистый, кольцо должно перекрыть гребень.
    if (level === 9) r += 0.014;
    return r;
  }

  function fittedRadius(y, tube, fallback) {
    if (!ringFit) return fallback;
    const body = bodyRadiusAt(ringFit.level, ringFit.type, y);
    // Внутренний край чуть входит в тело, иначе обод висит в воздухе.
    return Math.max(tube + 0.02, body + tube * 0.18);
  }

  function addRing(group, radius, y, tube, material, exact) {
    // На голове радиус уже посчитан по шару или короне, силуэт тела тут не подходит.
    const r = exact ? radius : fittedRadius(y, tube, radius);
    addMesh(group,
      cachedGeo('ring-' + r.toFixed(3) + '-' + tube.toFixed(3), function () {
        return new THREE.TorusGeometry(r, tube, 8, 28);
      }),
      material, 0, y, 0, Math.PI / 2, 0, 0, 'trim');
  }

  function addPlinth(group, material, wide) {
    const r = wide ? 0.40 : 0.34;
    addMesh(group, cachedGeo('plinth-' + r, function () {
      return new THREE.CylinderGeometry(r - 0.03, r, 0.05, wide ? 10 : 22);
    }), material, 0, -0.345, 0, 0, 0, 0, 'trim');
    addMesh(group, cachedGeo('plinth2-' + r, function () {
      return new THREE.CylinderGeometry(r - 0.09, r - 0.04, 0.03, wide ? 10 : 22);
    }), material, 0, -0.305, 0, 0, 0, 0, 'trim');
    // Третий ярус только у платины и опала: база читается ступенями.
    if (wide) {
      addMesh(group, cachedGeo('plinth3-' + r, function () {
        return new THREE.CylinderGeometry(r - 0.14, r - 0.10, 0.02, 22);
      }), material, 0, -0.275, 0, 0, 0, 0, 'trim');
    }
  }

  function addFins(group, count, radius, height, y, material) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      addMesh(group, cachedGeo('fin-' + height.toFixed(2), function () {
        return new THREE.BoxGeometry(0.016, height, 0.05);
      }), material, Math.sin(a) * radius, y, Math.cos(a) * radius, 0, a, 0, 'trim');
    }
  }

  function addShoulders(group, material) {
    [-1, 1].forEach(function (s) {
      addMesh(group, cachedGeo('shoulder', function () {
        return new THREE.BoxGeometry(0.08, 0.05, 0.16);
      }), material, s * 0.16, 0.08, 0, 0, 0, 0, 'trim');
    });
  }

  function acanthusMap() {
    if (acanthusTex) return acanthusTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    ctx.strokeStyle = '#c4a04a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const x = i * 32;
      ctx.beginPath();
      ctx.moveTo(x + 2, 48);
      ctx.bezierCurveTo(x + 8, 10, x + 18, 8, x + 22, 28);
      ctx.bezierCurveTo(x + 26, 50, x + 30, 46, x + 31, 30);
      ctx.stroke();
    }
    acanthusTex = new THREE.CanvasTexture(c);
    acanthusTex.wrapS = THREE.RepeatWrapping;
    acanthusTex.wrapT = THREE.ClampToEdgeWrapping;
    acanthusTex.repeat.set(2, 1);
    return acanthusTex;
  }

  function addAcanthusBelt(group, y) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc4a04a,
      metalness: 0.85,
      roughness: 0.15,
      alphaMap: acanthusMap(),
      transparent: true,
      side: THREE.DoubleSide
    });
    const tube = 0.026;
    const r = fittedRadius(y, tube, 0.21) + 0.006;
    const mesh = mark(new THREE.Mesh(
      cachedGeo('acanthus-' + r.toFixed(3), function () {
        return new THREE.TorusGeometry(r, tube, 8, 32);
      }),
      mat
    ), 'trim');
    mesh.userData.keepMaterial = true;
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    group.add(mesh);
  }

  function addDiamondBand(group, y) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.02,
      emissive: 0xffffff,
      emissiveIntensity: 0.4
    });
    const tube = 0.015;
    const r = fittedRadius(y, tube, 0.35);
    const mesh = mark(new THREE.Mesh(
      cachedGeo('diamond-band-' + r.toFixed(3), function () {
        return new THREE.TorusGeometry(r, tube, 8, 32);
      }),
      mat
    ), 'trim');
    mesh.userData.keepMaterial = true;
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    group.add(mesh);
  }

  function amberKnightShape() {
    const s = new THREE.Shape();
    s.moveTo(-0.12, 0.00);
    s.quadraticCurveTo(-0.20, 0.035, -0.165, 0.075);
    s.quadraticCurveTo(-0.25, 0.11, -0.185, 0.15);
    s.quadraticCurveTo(-0.265, 0.185, -0.195, 0.225);
    s.quadraticCurveTo(-0.255, 0.265, -0.185, 0.30);
    s.quadraticCurveTo(-0.23, 0.34, -0.16, 0.375);
    s.quadraticCurveTo(-0.20, 0.42, -0.125, 0.455);
    s.quadraticCurveTo(-0.145, 0.51, -0.09, 0.545);
    s.lineTo(-0.125, 0.72);
    s.lineTo(-0.055, 0.575);
    s.lineTo(-0.01, 0.745);
    s.lineTo(0.045, 0.555);
    s.quadraticCurveTo(0.085, 0.515, 0.125, 0.485);
    s.quadraticCurveTo(0.21, 0.465, 0.29, 0.445);
    s.quadraticCurveTo(0.37, 0.425, 0.395, 0.385);
    s.quadraticCurveTo(0.40, 0.345, 0.355, 0.318);
    s.quadraticCurveTo(0.29, 0.298, 0.22, 0.292);
    s.quadraticCurveTo(0.175, 0.27, 0.145, 0.225);
    s.quadraticCurveTo(0.11, 0.17, 0.135, 0.115);
    s.quadraticCurveTo(0.16, 0.055, 0.125, 0.00);
    s.closePath();
    return s;
  }

  function knightShape(level) {
    const s = new THREE.Shape();
    if (level === 2) return amberKnightShape();
    if (level === 5) {
      s.moveTo(-0.07, 0.00);
      s.lineTo(0.08, 0.00);
      s.lineTo(0.11, 0.10);
      s.lineTo(0.09, 0.18);
      s.lineTo(0.18, 0.24);
      s.lineTo(0.30, 0.28);
      s.lineTo(0.34, 0.33);
      s.lineTo(0.30, 0.38);
      s.lineTo(0.24, 0.42);
      s.lineTo(0.20, 0.50);
      s.lineTo(0.18, 0.64);
      s.lineTo(0.11, 0.50);
      s.lineTo(0.05, 0.56);
      s.lineTo(-0.01, 0.44);
      s.lineTo(-0.08, 0.38);
      s.lineTo(-0.05, 0.32);
      s.lineTo(-0.11, 0.24);
      s.lineTo(-0.08, 0.12);
      s.closePath();
      return s;
    }
    s.moveTo(-0.07, 0.00);
    s.lineTo(0.09, 0.00);
    s.quadraticCurveTo(0.12, 0.07, 0.11, 0.14);
    s.quadraticCurveTo(0.10, 0.20, 0.16, 0.24);
    s.quadraticCurveTo(0.24, 0.27, 0.31, 0.29);
    s.quadraticCurveTo(0.36, 0.31, 0.37, 0.35);
    s.quadraticCurveTo(0.35, 0.39, 0.30, 0.40);
    s.quadraticCurveTo(0.25, 0.42, 0.23, 0.47);
    s.quadraticCurveTo(0.21, 0.51, 0.20, 0.54);
    s.lineTo(0.19, 0.66);
    s.lineTo(0.13, 0.52);
    s.lineTo(0.08, 0.58);
    s.quadraticCurveTo(0.04, 0.50, -0.01, 0.46);
    s.quadraticCurveTo(-0.08, 0.42, -0.05, 0.36);
    s.quadraticCurveTo(-0.12, 0.31, -0.08, 0.25);
    s.quadraticCurveTo(-0.13, 0.18, -0.09, 0.10);
    s.quadraticCurveTo(-0.08, 0.04, -0.07, 0.00);
    s.closePath();
    return s;
  }

  function knightHeadGeo(level) {
    const faceted = level === 5;
    return cachedGeo('knight-head-' + (faceted ? 5 : (level === 2 ? 2 : (level >= 6 ? 6 : 1))), function () {
      const geo = new THREE.ExtrudeGeometry(knightShape(level), {
        depth: faceted ? 0.10 : (level === 2 ? 0.15 : 0.11),
        bevelEnabled: !faceted,
        bevelThickness: level === 2 ? 0.02 : 0.016,
        bevelSize: level === 2 ? 0.014 : 0.012,
        bevelSegments: level === 2 ? 6 : (level >= 6 ? 3 : 2),
        curveSegments: faceted ? 3 : (level === 2 ? 22 : 14)
      });
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
      if (faceted) {
        const flat = geo.toNonIndexed();
        flat.computeVertexNormals();
        return flat;
      }
      return geo;
    });
  }

  function knightBaseGeo(level) {
    const radial = level === 5 ? 6 : (level === 2 ? 32 : 22);
    return cachedGeo('knight-base-' + level, function () {
      const wide = level === 2 ? 0.36 : (level === 3 ? 0.32 : ((level === 4 || level === 8) ? 0.30 : 0.27));
      const pts = level === 2 ? [
        new THREE.Vector2(wide, 0.00),
        new THREE.Vector2(wide, 0.022),
        new THREE.Vector2(0.33, 0.038),
        new THREE.Vector2(0.30, 0.052),
        new THREE.Vector2(0.24, 0.078),
        new THREE.Vector2(0.20, 0.11),
        new THREE.Vector2(0.185, 0.17),
        new THREE.Vector2(0.175, 0.24)
      ] : [
        new THREE.Vector2(wide, 0.00),
        new THREE.Vector2(wide, 0.035),
        new THREE.Vector2(wide - 0.04, 0.05),
        new THREE.Vector2(wide - 0.07, 0.07),
        new THREE.Vector2(0.17, 0.09),
        new THREE.Vector2(0.16, 0.15),
        new THREE.Vector2(0.155, 0.22)
      ];
      return new THREE.LatheGeometry(closedLathePoints(pts), radial);
    });
  }

  function addKnight(group, level, bodyMat, trimMat, pieceColor) {
    addMesh(group, knightBaseGeo(level), bodyMat, 0, -0.34, 0, 0, 0, 0, 'body');
    if (level >= 2 && level !== 2) {
      addMesh(group, cachedGeo('knight-base-ring', function () {
        return new THREE.TorusGeometry(0.20, 0.012, 8, 24);
      }), trimMat, 0, -0.285, 0, Math.PI / 2, 0, 0, 'trim');
    }
    const horse = new THREE.Group();
    horse.userData.skinDecor = true;
    const head = mark(new THREE.Mesh(knightHeadGeo(level), bodyMat), 'body');
    horse.add(head);

    [-1, 1].forEach(function (side) {
      const eye = mark(new THREE.Mesh(
        cachedGeo('knight-eye', function () { return new THREE.SphereGeometry(0.014, 8, 6); }),
        trimMat
      ), 'mark');
      eye.position.set(level === 2 ? 0.02 : 0.11, level === 2 ? 0.50 : 0.50, side * (level === 2 ? 0.088 : 0.062));
      horse.add(eye);
    });

    const maneN = level === 2 ? 7 : (level >= 7 ? 6 : (level >= 3 ? 5 : 4));
    const maneMat = level >= 3 ? trimMat : bodyMat;
    for (let i = 0; i < maneN; i++) {
      const t = i / Math.max(1, maneN - 1);
      if (level === 2) {
        continue;
      } else {
        const strand = mark(new THREE.Mesh(
          cachedGeo('knight-mane-' + (level >= 6 ? 1 : 0), function () {
            return new THREE.SphereGeometry(level >= 6 ? 0.028 : 0.024, 8, 6);
          }),
          maneMat
        ), level >= 3 ? 'trim' : 'body');
        strand.scale.set(level >= 7 ? 0.85 : 0.7, level >= 7 ? 1.55 : 1.35, 0.85);
        strand.position.set(-0.27, 0.18 + t * 0.24, 0);
        horse.add(strand);
      }
    }

    if (level >= 3) {
      const collar = mark(new THREE.Mesh(
        cachedGeo('knight-collar', function () { return new THREE.TorusGeometry(0.115, 0.013, 8, 22); }),
        trimMat
      ), 'trim');
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.09;
      horse.add(collar);
    }

    horse.position.set(0, -0.25, 0);
    horse.rotation.y = pieceColor === 'black' ? Math.PI + 0.55 : -0.55;
    group.add(horse);
  }

  function addTop(group, level, pieceType, bodyMat, trimMat) {
    const h = typeHeight(pieceType) * (0.92 + level * 0.03);
    const y = h - 0.34 + 0.08;
    if (pieceType === 'pawn') {
      const pawnSeg = level === 5 ? 6 : 12;
      const pawnRings = level === 5 ? 5 : 10;
      addMesh(group, cachedGeo('pawn-ball-' + level, function () {
        const geo = new THREE.SphereGeometry(level >= 7 ? 0.17 : 0.155, pawnSeg, pawnRings);
        if (level === 5) {
          const flat = geo.toNonIndexed();
          flat.computeVertexNormals();
          return flat;
        }
        return geo;
      }), bodyMat, 0, y + 0.06, 0, 0, 0, 0, 'body');
      if (level >= 3) {
        const ballR = level >= 7 ? 0.17 : 0.155;
        const slice = Math.sqrt(Math.max(0.01, ballR * ballR - 0.04 * 0.04));
        // Гранёный шар уже гладкой сферы, кольцо чуть утапливаем в голову.
        addRing(group, slice - (level === 5 ? 0.028 : 0.006), y + 0.02, 0.014, trimMat, true);
      }
    } else if (pieceType === 'rook') {
      addMesh(group, cachedGeo('rook-cap', function () {
        return new THREE.CylinderGeometry(0.16, 0.14, 0.06, 12);
      }), bodyMat, 0, y + 0.03, 0, 0, 0, 0, 'body');
      if (level >= 3) addRing(group, 0.148, y + 0.01, 0.012, trimMat, true);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        addMesh(group, cachedGeo('rook-merlon-' + (level >= 6 ? 1 : 0), function () {
          return new THREE.BoxGeometry(0.11, level >= 6 ? 0.20 : 0.17, 0.11);
        }), bodyMat, Math.sin(a) * 0.12, y + 0.12, Math.cos(a) * 0.12, 0, 0, 0, 'body');
      }
    } else if (pieceType === 'knight') {
      return;
    } else if (pieceType === 'bishop') {
      const mitre = addMesh(group, cachedGeo('bishop-mitre-' + level, function () {
        const geo = new THREE.SphereGeometry(0.13, level === 5 ? 6 : 12, level === 5 ? 5 : 10);
        if (level === 5) {
          const flat = geo.toNonIndexed();
          flat.computeVertexNormals();
          return flat;
        }
        return geo;
      }), bodyMat, 0, y + 0.10, 0, 0, 0, 0, 'body');
      mitre.scale.set(0.9, 1.7, 0.9);
      if (level >= 3) addRing(group, level === 5 ? 0.104 : 0.112, y + 0.01, 0.012, trimMat, true);
      addMesh(group, cachedGeo('bishop-slit', function () {
        return new THREE.BoxGeometry(0.028, 0.18, 0.07);
      }), trimMat, 0, y + 0.12, 0.07, 0, 0, 0, 'mark');
    } else if (pieceType === 'queen') {
      addRing(group, 0.11, y + 0.02, 0.018, trimMat, true);
      const n = level >= 7 ? 8 : 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        addMesh(group, cachedGeo('queen-tip', function () {
          return new THREE.SphereGeometry(0.038, 8, 6);
        }), trimMat, Math.sin(a) * 0.11, y + 0.08, Math.cos(a) * 0.11, 0, 0, 0, level >= 7 && i % 2 === 0 ? 'gem' : 'trim');
      }
      addMesh(group, cachedGeo('queen-spike-' + (level >= 7 ? 1 : 0), function () {
        return new THREE.ConeGeometry(0.045, level >= 7 ? 0.20 : 0.14, 6);
      }), trimMat, 0, y + 0.16, 0, 0, 0, 0, 'trim');
    } else {
      addMesh(group, cachedGeo('king-v-' + (level >= 7 ? 1 : 0), function () {
        return new THREE.BoxGeometry(0.07, level >= 7 ? 0.36 : 0.32, 0.07);
      }), trimMat, 0, y + 0.16, 0, 0, 0, 0, 'trim');
      addMesh(group, cachedGeo('king-h-' + (level >= 7 ? 1 : 0), function () {
        return new THREE.BoxGeometry(0.30, 0.07, 0.07);
      }), trimMat, 0, y + 0.19, 0, 0, 0, 0, 'trim');
      if (level >= 7) {
        [-1, 0, 1].forEach(function (side) {
          addMesh(group, cachedGeo('king-cross-gem', function () {
            return new THREE.SphereGeometry(0.028, 8, 6);
          }), trimMat, side * 0.07, y + 0.02, 0.05, 0, 0, 0, 'gem');
        });
      }
    }

    if (level >= 6) {
      const gemCount = level >= 8 ? 8 : 6;
      const gems = new THREE.InstancedMesh(
        cachedGeo('gem', function () { return new THREE.SphereGeometry(0.034, 8, 6); }),
        trimMat, gemCount);
      gems.userData.skinDecor = true;
      gems.userData.skinRole = 'gem';
      gems.userData.sharedGeo = true;
      const dummy = new THREE.Object3D();
      const gemY = -0.34 + h * 0.45;
      const gemR = ringFit ? bodyRadiusAt(ringFit.level, ringFit.type, gemY) + 0.012 : 0.17;
      for (let i = 0; i < gemCount; i++) {
        const a = (i / gemCount) * Math.PI * 2;
        dummy.position.set(Math.sin(a) * gemR, gemY, Math.cos(a) * gemR);
        dummy.updateMatrix();
        gems.setMatrixAt(i, dummy.matrix);
      }
      gems.instanceMatrix.needsUpdate = true;
      group.add(gems);
    }
    if (level >= 9) {
      // Нимб сидит на макушке тела, а не висит над крестом.
      const haloY = h - 0.34 + 0.02;
      const haloR = fittedRadius(haloY, 0.012, 0.16);
      addMesh(group, cachedGeo('halo-' + haloR.toFixed(3), function () {
        return new THREE.TorusGeometry(haloR, 0.012, 8, 24);
      }), trimMat, 0, haloY, 0, Math.PI / 2, 0, 0, 'trim');
    }
  }

  class FigureGeometryBuilder {
    getProfileForLevel(level, pieceType) { return getProfileForLevel(level, pieceType); }

    build(skinLevel, pieceType, lod, trimColor, gemColor, bodyColor, pieceColor) {
      const group = new THREE.Group();
      group.userData.skinDecor = true;
      const level = Math.max(1, skinLevel | 0);
      const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor || 0xf2efe8, metalness: 0.15, roughness: 0.4 });
      const trimMat = new THREE.MeshStandardMaterial({ color: trimColor || gemColor || 0xc4a04a, metalness: 0.7, roughness: 0.28 });
      const d = typeHeight(pieceType) * (0.92 + level * 0.03);
      ringFit = { level: level, type: pieceType };

      if (pieceType === 'knight') {
        if (level >= 4) addPlinth(group, trimMat, level >= 8);
        addKnight(group, level, bodyMat, trimMat, pieceColor);
        if (level >= 9) {
          addMesh(group, cachedGeo('halo-knight', function () {
            return new THREE.TorusGeometry(0.15, 0.012, 8, 24);
          }), trimMat, 0, 0.40, 0, Math.PI / 2, 0, 0, 'trim');
        }
        ringFit = null;
        return group;
      }

      addMesh(group, latheFor(level, pieceType, lod || 'medium'), bodyMat, 0, -0.34, 0, 0, 0, 0, 'body');

      // Головы, кольца и база не зависят от расстояния: иначе на одном экране
      // ближние фигуры с верхом, дальние — голые столбики.
      if (level >= 3) addRing(group, 0.19, -0.27, 0.012, trimMat);
      if (level >= 4) addPlinth(group, trimMat, level >= 8);
      if (level >= 4) addRing(group, 0.13, d - 0.34 - 0.06, 0.016, trimMat);
      if (level >= 5) addFins(group, 6, 0.15, d * 0.45, -0.34 + d * 0.32, trimMat);
      if (level >= 6) addRing(group, 0.21, -0.34 + d * 0.45, 0.026, trimMat);
      if (level >= 6) addAcanthusBelt(group, -0.34 + d * 0.45);
      if (level >= 8) {
        addShoulders(group, trimMat);
        addDiamondBand(group, -0.28);
      }
      addTop(group, level, pieceType, bodyMat, trimMat);
      ringFit = null;
      return group;
    }

    fluteMap() {
      if (fluteTex) return fluteTex;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(128, 128);
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 128; x++) {
          const wave = Math.sin((x / 128) * Math.PI * 12);
          const i = (y * 128 + x) * 4;
          img.data[i] = 128 + Math.round(wave * 70);
          img.data[i + 1] = 128;
          img.data[i + 2] = 255;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      fluteTex = new THREE.CanvasTexture(c);
      fluteTex.wrapS = THREE.RepeatWrapping;
      fluteTex.wrapT = THREE.RepeatWrapping;
      fluteTex.repeat.set(1, 2);
      return fluteTex;
    }
  }

  window.FigureGeometryBuilder = FigureGeometryBuilder;
  window.getProfileForLevel = getProfileForLevel;
})();
