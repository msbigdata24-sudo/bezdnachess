/* Расчёт хода компьютера в фоне. Правила те же, что на доске в index.html. */
(function (root) {
  const VALUES = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 100 };
  const PIECE_SLOT = { pawn: 0, knight: 1, bishop: 2, rook: 3, queen: 4, king: 5 };
  const ZOB_PIECE = [];
  const ZOB_PIECE2 = [];
  const ZOB_MOVED = [];
  const ZOB_MOVED2 = [];
  const ZOB_EP = new Array(512);
  const ZOB_EP2 = new Array(512);
  let ZOB_TURN = 0;
  let ZOB_TURN2 = 0;
  let zobristReady = false;
  const tt = new Map();
  const TT_LIMIT = 180000;
  const killers = [];
  const historyScore = new Int32Array(512 * 512);

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s;
    };
  }
  function initZobrist() {
    if (zobristReady) return;
    const rnd = makeRng(0x9e3779b9);
    const rnd2 = makeRng(0x85ebca6b);
    for (let p = 0; p < 12; p++) {
      ZOB_PIECE[p] = new Array(512);
      ZOB_PIECE2[p] = new Array(512);
      ZOB_MOVED[p] = new Array(512);
      ZOB_MOVED2[p] = new Array(512);
      for (let i = 0; i < 512; i++) {
        ZOB_PIECE[p][i] = rnd();
        ZOB_PIECE2[p][i] = rnd2();
        ZOB_MOVED[p][i] = rnd();
        ZOB_MOVED2[p][i] = rnd2();
      }
    }
    for (let i = 0; i < 512; i++) {
      ZOB_EP[i] = rnd();
      ZOB_EP2[i] = rnd2();
    }
    ZOB_TURN = rnd();
    ZOB_TURN2 = rnd2();
    zobristReady = true;
  }
  function pieceSlot(piece) {
    return (piece.color === 'black' ? 6 : 0) + (PIECE_SLOT[piece.type] || 0);
  }
  function xorPieceHash(board, piece) {
    const idx = cellIndex(piece.z, piece.y, piece.x);
    const slot = pieceSlot(piece);
    board.hash = (board.hash ^ ZOB_PIECE[slot][idx]) >>> 0;
    board.hash2 = (board.hash2 ^ ZOB_PIECE2[slot][idx]) >>> 0;
    if (piece.hasMoved) {
      board.hash = (board.hash ^ ZOB_MOVED[slot][idx]) >>> 0;
      board.hash2 = (board.hash2 ^ ZOB_MOVED2[slot][idx]) >>> 0;
    }
  }
  function xorSideHash(board) {
    if (board.enPassant) {
      const ep = cellIndex(board.enPassant.z, board.enPassant.y, board.enPassant.x);
      board.hash = (board.hash ^ ZOB_EP[ep]) >>> 0;
      board.hash2 = (board.hash2 ^ ZOB_EP2[ep]) >>> 0;
    }
    if (board.turn === 'black') {
      board.hash = (board.hash ^ ZOB_TURN) >>> 0;
      board.hash2 = (board.hash2 ^ ZOB_TURN2) >>> 0;
    }
  }
  function hashBoard(board) {
    initZobrist();
    board.hash = 0;
    board.hash2 = 0;
    for (let i = 0; i < board.pieces.length; i++) xorPieceHash(board, board.pieces[i]);
    xorSideHash(board);
    board.hashReady = true;
  }
  function moveKey(item) {
    return item.piece.z + ',' + item.piece.y + ',' + item.piece.x + '>' + item.move.z + ',' + item.move.y + ',' + item.move.x + (item.move.castling ? 'c' : '') + (item.move.enPassant ? 'e' : '');
  }
  function ttKey(board) {
    return board.hash + ':' + board.hash2;
  }

  // Ключ позиции для истории партии. Тот же вид собирает страница в snapshotForAi.
  function positionKey(board) {
    const parts = [];
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      parts.push((p.color === 'black' ? 'b' : 'w') + p.type + p.z + p.y + p.x + (p.hasMoved ? '1' : '0'));
    }
    parts.sort();
    const ep = board.enPassant ? (board.enPassant.z + '' + board.enPassant.y + '' + board.enPassant.x) : '-';
    return (board.turn || '') + '|' + parts.join('.') + '|' + ep;
  }

  let gameKeys = [];
  const pathKeys = [];
  // Номер полного хода партии. Нужен дебюту и середине: в поиске история корня не меняется.
  let evalFullMove = 1;

  function fullMoveFromHistory() {
    return Math.max(1, Math.ceil(gameKeys.length / 2));
  }

  function repetitionCount(board) {
    const key = positionKey(board);
    let n = 0;
    for (let i = 0; i < gameKeys.length; i++) if (gameKeys[i] === key) n += 1;
    for (let i = 0; i < pathKeys.length; i++) if (pathKeys[i] === key) n += 1;
    return n;
  }

  function materialOf(board, color) {
    let sum = 0;
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color === color && p.type !== 'king') sum += VALUES[p.type] || 0;
    }
    return sum;
  }

  // Третий повтор — ничья. Шкала своя: ферзь = 9, чужой порог «800» сюда не подходит.
  // Если чёрные впереди хотя бы на лёгкую фигуру, ничья им невыгодна и оценка уходит в минус.
  function repetitionEval(board) {
    const lead = materialOf(board, 'black') - materialOf(board, 'white');
    // Чужой штраф «−200» сюда не ставим: ферзь у нас = 9, иначе повтор перевесит любую фигуру.
    if (lead >= 5) return -6.5;
    if (lead >= 3) return -4.5;
    if (lead <= -3) return 3;
    return 0;
  }

  function pieceCount(board) {
    let n = 0;
    for (let i = 0; i < board.pieces.length; i++) if (board.pieces[i].type !== 'king') n += 1;
    return n;
  }

  // Конец партии: фигур уже мало. Порог тот же, что у поздней оценки ниже.
  function isEndgame(board) {
    return pieceCount(board) <= 16;
  }

  // 3D-расстояние королей: сумма шагов по этажу, ряду и букве. Это уже kingGap.
  function kingDistance(board) {
    return kingGap(board);
  }

  function kingOnRim(king) {
    return !!(king && (king.z === 1 || king.z === 8 || king.y === 1 || king.y === 8 || king.x === 1 || king.x === 8));
  }

  function kingMobility(board, color) {
    const king = getKing(board, color);
    return king ? legalMoves(board, king).length : 0;
  }

  // Клетки вокруг короля в кубе: сам король и все соседние поля, до 26 штук.
  function kingNetCells(king) {
    const cells = [];
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const z = king.z + dz;
          const y = king.y + dy;
          const x = king.x + dx;
          if (onBoard(z, y, x)) cells.push({ z: z, y: y, x: x });
        }
      }
    }
    return cells;
  }

  // Сколько своих фигур бьют короля или клетку рядом с ним. Король тоже считается: он помогает сети.
  function kingNetAttackers(board, attackerColor, king) {
    if (!king) return 0;
    const cells = kingNetCells(king);
    let n = 0;
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color !== attackerColor) continue;
      let hits = false;
      for (let c = 0; c < cells.length; c++) {
        if (pieceControls(board, p, cells[c].z, cells[c].y, cells[c].x)) {
          hits = true;
          break;
        }
      }
      if (hits) n += 1;
    }
    return n;
  }

  function pieceHitsKingNet(board, piece, king) {
    if (!piece || !king) return false;
    const cells = kingNetCells(king);
    for (let c = 0; c < cells.length; c++) {
      if (pieceControls(board, piece, cells[c].z, cells[c].y, cells[c].x)) return true;
    }
    return false;
  }

  // Проходная: впереди на своей и соседних буквах нет чужой пешки.
  function passedPawn(board, pawn) {
    for (let i = 0; i < board.pieces.length; i++) {
      const q = board.pieces[i];
      if (q.type !== 'pawn' || q.color === pawn.color) continue;
      if (Math.abs(q.x - pawn.x) > 1) continue;
      if (pawn.color === 'black' && q.z <= pawn.z && q.y <= pawn.y) return false;
      if (pawn.color === 'white' && q.z >= pawn.z && q.y >= pawn.y) return false;
    }
    return true;
  }

  function pawnProgress(pawn) {
    return pawn.color === 'black' ? ((8 - pawn.z) + (8 - pawn.y)) : ((pawn.z - 1) + (pawn.y - 1));
  }

  function centerGap(piece) {
    return Math.abs(piece.z - 4.5) + Math.abs(piece.y - 4.5) + Math.abs(piece.x - 4.5);
  }

  function pawnAdvances(item) {
    if (item.piece.type !== 'pawn') return false;
    if (item.piece.color === 'black') return item.move.z < item.piece.z || item.move.y < item.piece.y;
    return item.move.z > item.piece.z || item.move.y > item.piece.y;
  }

  // Ладья ходит по прямой, ферзь ещё и по диагонали. Нужно понять, стоят ли фигура и король на одной линии.
  function heavyAligned(piece, king) {
    const dz = king.z - piece.z;
    const dy = king.y - piece.y;
    const dx = king.x - piece.x;
    const az = Math.abs(dz);
    const ay = Math.abs(dy);
    const ax = Math.abs(dx);
    const zeros = (az ? 0 : 1) + (ay ? 0 : 1) + (ax ? 0 : 1);
    if (piece.type === 'rook' || piece.type === 'queen') {
      if (zeros === 2) return true;
    }
    if (piece.type === 'queen') {
      const steps = [];
      if (az) steps.push(az);
      if (ay) steps.push(ay);
      if (ax) steps.push(ax);
      return steps.length >= 2 && steps.every((n) => n === steps[0]);
    }
    return false;
  }

  function lineClear(board, from, king) {
    const dz = Math.sign(king.z - from.z);
    const dy = Math.sign(king.y - from.y);
    const dx = Math.sign(king.x - from.x);
    let z = from.z + dz;
    let y = from.y + dy;
    let x = from.x + dx;
    while (z !== king.z || y !== king.y || x !== king.x) {
      if (!onBoard(z, y, x) || findPiece(board, z, y, x)) return false;
      z += dz;
      y += dy;
      x += dx;
    }
    return true;
  }

  // Открытая линия ферзя или ладьи к королю. Штраф маленький: на полной доске таких линий много, а время хода короткое.
  function openHeavyToKing(board, king, foe) {
    let n = 0;
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color !== foe) continue;
      if (p.type !== 'queen' && p.type !== 'rook') continue;
      if (!heavyAligned(p, king)) continue;
      if (lineClear(board, p, king)) n += 1;
    }
    return n;
  }

  // Повтор шаха уже на втором появлении позиции: это тот же круг, ещё до формальной ничьей.
  function repeatedCheckScore(board, reps) {
    if (reps < 2) return null;
    if (!inCheck(board, board.turn)) return null;
    return repetitionEval(board) - 0.8;
  }

  function kingGap(board) {
    const bk = getKing(board, 'black');
    const wk = getKing(board, 'white');
    if (!bk || !wk) return 99;
    return Math.abs(bk.z - wk.z) + Math.abs(bk.y - wk.y) + Math.abs(bk.x - wk.x);
  }

  // При большом перевесе тихий ход без взятия, без шага пешки и без сближения королей штрафуется.
  // Чужие «−5» и «+20» сюда не ставим: шкала своя, ферзь = 9.
  function idleLeadPenalty(lead, gapBefore, item, captured, gapAfter, givesCheck, tradeValue) {
    if (lead < 5) return 0;
    if (captured) {
      // Размен своей фигуры на равную или более слабую упрощает выигранную позицию.
      if (typeof tradeValue === 'number' && tradeValue >= 0) return -0.22;
      return 0;
    }
    if (isPromotionMove(item) || givesCheck) return 0;
    if (pawnAdvances(item)) return 0;
    if (item.piece.type === 'king' && gapAfter < gapBefore) return 0;
    return 0.7;
  }
  function rememberKiller(ply, item) {
    if (!killers[ply]) killers[ply] = [];
    const key = moveKey(item);
    if (killers[ply][0] === key) return;
    killers[ply][1] = killers[ply][0];
    killers[ply][0] = key;
  }

  function onBoard(z, y, x) {
    return z >= 1 && y >= 1 && x >= 1 && z <= 8 && y <= 8 && x <= 8;
  }
  function cellIndex(z, y, x) {
    return ((z - 1) << 6) + ((y - 1) << 3) + (x - 1);
  }

  // Таблицы клеток 8×8×8: лёгкий позиционный бонус, без отдельного перебора.
  const PST = {
    knight: new Float32Array(512),
    bishop: new Float32Array(512),
    rook: new Float32Array(512),
    queen: new Float32Array(512),
    pawn: new Float32Array(512),
    kingMid: new Float32Array(512),
    kingEnd: new Float32Array(512)
  };
  (function initPst() {
    for (let z = 1; z <= 8; z++) {
      for (let y = 1; y <= 8; y++) {
        for (let x = 1; x <= 8; x++) {
          const idx = cellIndex(z, y, x);
          const center = (4.5 - Math.abs(z - 4.5)) + (4.5 - Math.abs(y - 4.5)) + (4.5 - Math.abs(x - 4.5));
          const box = z >= 3 && z <= 6 && y >= 3 && y <= 6 && x >= 3 && x <= 6;
          const edge = z === 1 || z === 8 || y === 1 || y === 8 || x === 1 || x === 8;
          PST.knight[idx] = (box ? 0.16 : 0) + center * 0.012;
          PST.bishop[idx] = (box ? 0.14 : 0) + center * 0.01;
          PST.rook[idx] = center * 0.008;
          PST.queen[idx] = center * 0.01;
          PST.pawn[idx] = (x >= 3 && x <= 6 ? 0.04 : 0) + ((z >= 3 && z <= 6) || (y >= 3 && y <= 6) ? 0.03 : 0);
          PST.kingMid[idx] = edge ? 0.1 : -center * 0.01;
          PST.kingEnd[idx] = center * 0.02;
        }
      }
    }
  })();
  function rebuildOcc(board) {
    const occ = new Array(512);
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      occ[cellIndex(p.z, p.y, p.x)] = p;
    }
    board.occ = occ;
  }
  function findPiece(board, z, y, x) {
    if (board.occ) {
      if (!onBoard(z, y, x)) return null;
      return board.occ[cellIndex(z, y, x)] || null;
    }
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.z === z && p.y === y && p.x === x) return p;
    }
    return null;
  }
  function getKing(board, color) {
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.type === 'king' && p.color === color) return p;
    }
    return null;
  }
  function pawnDelta(color) { return color === 'white' ? 1 : -1; }
  function pawnCaptures(z, y, x, color) {
    const d = pawnDelta(color);
    return [
      [z + d, y, x - 1], [z + d, y, x + 1],
      [z, y + d, x - 1], [z, y + d, x + 1],
      [z + d, y + d, x - 1], [z + d, y + d, x + 1],
      [z + d, y + d, x]
    ];
  }

  function rawMoves(board, piece) {
    const res = [];
    const z = piece.z, y = piece.y, x = piece.x, type = piece.type, color = piece.color;
    const push = (nz, ny, nx) => {
      if (!onBoard(nz, ny, nx)) return false;
      const t = findPiece(board, nz, ny, nx);
      if (!t) { res.push({ z: nz, y: ny, x: nx }); return true; }
      if (t.color !== color) { res.push({ z: nz, y: ny, x: nx }); return false; }
      return false;
    };
    const ray = (dz, dy, dx) => {
      let nz = z, ny = y, nx = x;
      while (true) {
        nz += dz; ny += dy; nx += dx;
        if (!push(nz, ny, nx)) break;
      }
    };
    if (type === 'rook' || type === 'queen') [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((d) => ray(d[0], d[1], d[2]));
    if (type === 'bishop' || type === 'queen') [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]].forEach((d) => ray(d[0], d[1], d[2]));
    if (type === 'bishop' || type === 'queen') [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]].forEach((d) => ray(d[0], d[1], d[2]));
    if (type === 'king') {
      for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dz || dy || dx) push(z + dz, y + dy, x + dx);
    }
    if (type === 'knight') {
      const off = [[2, 1, 0], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [0, 1, 2]];
      off.forEach((base) => {
        [[base[0], base[1], base[2]], [-base[0], base[1], base[2]], [base[0], -base[1], base[2]], [base[0], base[1], -base[2]], [-base[0], -base[1], base[2]], [-base[0], base[1], -base[2]], [base[0], -base[1], -base[2]], [-base[0], -base[1], -base[2]]].forEach((d) => push(z + d[0], y + d[1], x + d[2]));
      });
    }
    if (type === 'pawn') {
      const dz = pawnDelta(color), dy = dz;
      if (!findPiece(board, z + dz, y, x)) {
        push(z + dz, y, x);
        if (!piece.hasMoved && !findPiece(board, z + dz * 2, y, x)) push(z + dz * 2, y, x);
      }
      if (!findPiece(board, z, y + dy, x)) {
        push(z, y + dy, x);
        if (!piece.hasMoved && !findPiece(board, z, y + dy * 2, x)) push(z, y + dy * 2, x);
      }
      if (!findPiece(board, z + dz, y + dy, x)) {
        push(z + dz, y + dy, x);
        if (!piece.hasMoved && !findPiece(board, z + dz * 2, y + dy * 2, x)) push(z + dz * 2, y + dy * 2, x);
      }
      pawnCaptures(z, y, x, color).forEach((c) => {
        const t = findPiece(board, c[0], c[1], c[2]);
        if (t && t.color !== color) push(c[0], c[1], c[2]);
      });
      if (board.enPassant) {
        pawnCaptures(z, y, x, color).forEach((c) => {
          if (board.enPassant.z === c[0] && board.enPassant.y === c[1] && board.enPassant.x === c[2] && !findPiece(board, c[0], c[1], c[2])) {
            res.push({ z: c[0], y: c[1], x: c[2], enPassant: true });
          }
        });
      }
    }
    return res;
  }

  function attacked(board, z, y, x, color) {
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color === color) continue;
      const moves = rawMoves(board, p);
      for (let j = 0; j < moves.length; j++) if (moves[j].z === z && moves[j].y === y && moves[j].x === x) return true;
    }
    return false;
  }

  // Своя фигура на клетке не попадает в rawMoves, поэтому защиту считаем отдельно.
  function pieceControls(board, piece, z, y, x) {
    if (piece.z === z && piece.y === y && piece.x === x) return false;
    const dz = z - piece.z, dy = y - piece.y, dx = x - piece.x;
    const adz = Math.abs(dz), ady = Math.abs(dy), adx = Math.abs(dx);
    if (piece.type === 'pawn') {
      const cells = pawnCaptures(piece.z, piece.y, piece.x, piece.color);
      for (let i = 0; i < cells.length; i++) if (cells[i][0] === z && cells[i][1] === y && cells[i][2] === x) return true;
      return false;
    }
    if (piece.type === 'king') return Math.max(adz, ady, adx) === 1;
    if (piece.type === 'knight') {
      const axes = [adz, ady, adx].sort((a, b) => a - b);
      return axes[0] === 0 && axes[1] === 1 && axes[2] === 2;
    }
    const axes = [adz, ady, adx];
    const used = axes.filter((v) => v !== 0);
    if (!used.length || used.some((v) => v !== used[0])) return false;
    const rookLike = used.length === 1;
    const bishopLike = used.length === 2 || used.length === 3;
    if (piece.type === 'rook' && !rookLike) return false;
    if (piece.type === 'bishop' && !bishopLike) return false;
    if (piece.type === 'queen' && !rookLike && !bishopLike) return false;
    if (piece.type !== 'rook' && piece.type !== 'bishop' && piece.type !== 'queen') return false;
    const sz = Math.sign(dz), sy = Math.sign(dy), sx = Math.sign(dx);
    let cz = piece.z, cy = piece.y, cx = piece.x;
    while (true) {
      cz += sz; cy += sy; cx += sx;
      if (cz === z && cy === y && cx === x) return true;
      if (!onBoard(cz, cy, cx) || findPiece(board, cz, cy, cx)) return false;
    }
  }

  function controls(board, z, y, x, byColor) {
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color === byColor && pieceControls(board, p, z, y, x)) return true;
    }
    return false;
  }

  function applyMove(board, piece, move) {
    const state = {
      z: piece.z, y: piece.y, x: piece.x, type: piece.type, hasMoved: piece.hasMoved,
      captured: null, capturedIndex: -1, rook: null, rookX: 0, rookMoved: false,
      enPassant: board.enPassant, turn: board.turn
    };
    if (move.enPassant && board.enPassant) {
      state.captured = findPiece(board, board.enPassant.victimZ, board.enPassant.victimY, board.enPassant.victimX);
    } else {
      const target = findPiece(board, move.z, move.y, move.x);
      if (target && target !== piece) state.captured = target;
    }
    if (state.captured) {
      state.capturedIndex = board.pieces.indexOf(state.captured);
      if (board.hashReady) xorPieceHash(board, state.captured);
      if (state.capturedIndex >= 0) board.pieces.splice(state.capturedIndex, 1);
      if (board.occ) board.occ[cellIndex(state.captured.z, state.captured.y, state.captured.x)] = null;
    }
    const fromZ = piece.z, fromY = piece.y, fromX = piece.x;
    if (board.hashReady) {
      xorPieceHash(board, piece);
      xorSideHash(board);
    }
    if (board.occ) board.occ[cellIndex(fromZ, fromY, fromX)] = null;
    piece.z = move.z; piece.y = move.y; piece.x = move.x; piece.hasMoved = true;
    if (board.occ) board.occ[cellIndex(piece.z, piece.y, piece.x)] = piece;
    if (move.castling) {
      const rook = findPiece(board, fromZ, fromY, move.rookFromX);
      if (rook) {
        state.rook = rook;
        state.rookX = rook.x;
        state.rookMoved = rook.hasMoved;
        if (board.hashReady) xorPieceHash(board, rook);
        if (board.occ) board.occ[cellIndex(rook.z, rook.y, rook.x)] = null;
        rook.x = move.rookTargetX;
        rook.hasMoved = true;
        if (board.occ) board.occ[cellIndex(rook.z, rook.y, rook.x)] = rook;
        if (board.hashReady) xorPieceHash(board, rook);
      }
    }
    if (piece.type === 'pawn' && ((piece.color === 'white' && (piece.z === 8 || piece.y === 8)) || (piece.color === 'black' && (piece.z === 1 || piece.y === 1)))) {
      piece.type = 'queen';
    }
    const doubled = state.type === 'pawn' && (Math.abs(piece.z - fromZ) === 2 || Math.abs(piece.y - fromY) === 2);
    board.enPassant = doubled ? {
      z: (fromZ + piece.z) / 2, y: (fromY + piece.y) / 2, x: (fromX + piece.x) / 2,
      victimZ: piece.z, victimY: piece.y, victimX: piece.x
    } : null;
    board.turn = board.turn === 'white' ? 'black' : 'white';
    if (board.hashReady) {
      xorPieceHash(board, piece);
      xorSideHash(board);
    }
    return state;
  }

  function undoMove(board, piece, state) {
    if (board.hashReady) {
      xorPieceHash(board, piece);
      if (state.rook) xorPieceHash(board, state.rook);
      xorSideHash(board);
    }
    if (board.occ) {
      board.occ[cellIndex(piece.z, piece.y, piece.x)] = null;
      if (state.rook) board.occ[cellIndex(state.rook.z, state.rook.y, state.rook.x)] = null;
    }
    piece.z = state.z; piece.y = state.y; piece.x = state.x; piece.type = state.type; piece.hasMoved = state.hasMoved;
    if (state.rook) { state.rook.x = state.rookX; state.rook.hasMoved = state.rookMoved; }
    if (state.captured && state.capturedIndex >= 0) board.pieces.splice(state.capturedIndex, 0, state.captured);
    if (board.occ) {
      board.occ[cellIndex(piece.z, piece.y, piece.x)] = piece;
      if (state.rook) board.occ[cellIndex(state.rook.z, state.rook.y, state.rook.x)] = state.rook;
      if (state.captured) board.occ[cellIndex(state.captured.z, state.captured.y, state.captured.x)] = state.captured;
    }
    board.enPassant = state.enPassant;
    board.turn = state.turn;
    if (board.hashReady) {
      xorPieceHash(board, piece);
      if (state.rook) xorPieceHash(board, state.rook);
      if (state.captured) xorPieceHash(board, state.captured);
      xorSideHash(board);
    }
  }

  function legalMoves(board, piece) {
    const out = [];
    const raw = rawMoves(board, piece);
    for (let i = 0; i < raw.length; i++) {
      const move = raw[i];
      const state = applyMove(board, piece, move);
      const king = getKing(board, piece.color);
      if (!king || !attacked(board, king.z, king.y, king.x, piece.color)) out.push(move);
      undoMove(board, piece, state);
    }
    if (piece.type === 'king' && !piece.hasMoved) {
      const startZ = piece.color === 'white' ? 1 : 8;
      const startY = piece.color === 'white' ? 1 : 8;
      if (piece.z === startZ && piece.y === startY && piece.x === 4) {
        const tryCastle = (rookX, kingX, rookTargetX, clearFrom, clearTo, safeX) => {
          const rook = findPiece(board, startZ, startY, rookX);
          if (!rook || rook.hasMoved || rook.type !== 'rook' || rook.color !== piece.color) return;
          for (let cx = clearFrom; cx <= clearTo; cx++) if (findPiece(board, startZ, startY, cx)) return;
          for (let i = 0; i < safeX.length; i++) if (attacked(board, startZ, startY, safeX[i], piece.color)) return;
          out.push({ z: startZ, y: startY, x: kingX, castling: true, rookFromX: rookX, rookTargetX: rookTargetX });
        };
        tryCastle(8, 6, 5, 5, 7, [4, 5, 6]);
        tryCastle(1, 2, 3, 2, 3, [4, 3, 2]);
      }
    }
    return out;
  }

  function allMoves(board, color) {
    const out = [];
    for (let i = 0; i < board.pieces.length; i++) {
      const piece = board.pieces[i];
      if (piece.color !== color) continue;
      const moves = legalMoves(board, piece);
      for (let j = 0; j < moves.length; j++) out.push({ piece: piece, move: moves[j] });
    }
    return out;
  }

  function homeRank(color) {
    return color === 'white' ? 1 : 8;
  }

  function minorStillHome(piece) {
    if (piece.type !== 'knight' && piece.type !== 'bishop') return false;
    if (piece.hasMoved) return false;
    const home = homeRank(piece.color);
    if (piece.z !== home || piece.y !== home) return false;
    if (piece.type === 'knight') return piece.x === 2 || piece.x === 7;
    return piece.x === 3 || piece.x === 6;
  }

  function evaluate(board) {
    let score = 0;
    let whiteMinorsHome = 0;
    let blackMinorsHome = 0;
    let whiteQueenMoved = false;
    let blackQueenMoved = false;
    let piecesLeft = 0;
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      const sign = p.color === 'black' ? 1 : -1;
      const val = VALUES[p.type] || 0;
      if (p.type !== 'king') piecesLeft += 1;
      score += sign * val;
      const idx = cellIndex(p.z, p.y, p.x);
      if (p.type === 'knight') score += sign * PST.knight[idx];
      else if (p.type === 'bishop') score += sign * PST.bishop[idx];
      else if (p.type === 'rook') score += sign * PST.rook[idx];
      else if (p.type === 'queen') score += sign * PST.queen[idx];
      else if (p.type === 'pawn') score += sign * PST.pawn[idx];
      if (p.type === 'pawn') {
        const advanced = p.color === 'black' ? ((8 - p.z) + (8 - p.y)) : ((p.z - 1) + (p.y - 1));
        score += sign * advanced * 0.04;
      }
      if (minorStillHome(p)) {
        score -= sign * 0.16;
        if (p.color === 'white') whiteMinorsHome += 1;
        else blackMinorsHome += 1;
      } else if (p.type === 'knight' || p.type === 'bishop') {
        score += sign * 0.07;
      }
      if (p.type === 'queen' && p.hasMoved) {
        if (p.color === 'white') whiteQueenMoved = true;
        else blackQueenMoved = true;
      }
      // Середина партии: пешка, ушедшая вперёд, и центральная пешка получают маленький бонус.
      // Чужие «+15» и «+20» сюда не ставим: пешка у нас = 1.
      // До 10-го хода бонус не даём: иначе пешка прёт раньше коней и слонов.
      if (evalFullMove >= 10 && evalFullMove <= 30 && p.type === 'pawn') {
        const zAdv = p.color === 'black' ? Math.max(0, 7 - p.z) : Math.max(0, p.z - 2);
        const yAdv = p.color === 'black' ? Math.max(0, 7 - p.y) : Math.max(0, p.y - 2);
        const steps = Math.max(zAdv, yAdv);
        if (steps >= 2) score += sign * 0.12;
        const central = p.x >= 3 && p.x <= 6 && p.y >= 3 && p.y <= 6;
        if (central && steps >= 1) score += sign * 0.14;
      }
      if (p.type === 'king') {
        const home = homeRank(p.color);
        const onHome = p.z === home && p.y === home;
        if (onHome && (p.x === 4 || p.x === 2 || p.x === 6)) score += sign * 0.14;
        else if (p.hasMoved) score -= sign * 0.12;
      }
      const foe = p.color === 'black' ? 'white' : 'black';
      if (p.type !== 'king' && controls(board, p.z, p.y, p.x, foe) && !controls(board, p.z, p.y, p.x, p.color)) {
        score -= sign * val;
      }
    }
    if (piecesLeft > 10) {
      if (blackQueenMoved && blackMinorsHome >= 2) score -= 0.32;
      if (whiteQueenMoved && whiteMinorsHome >= 2) score += 0.32;
    }
    // Ранний выход ферзя. В партии на 237 ходов ферзь вышел уже на 12-м ходе и стал мишенью.
    // Чужой штраф «−50» сюда не ставим: ферзь у нас = 9, иначе один выход перевесит фигуру.
    // В конце партии штраф не нужен: там ферзь уже должен работать.
    if (evalFullMove <= 15 && piecesLeft > 10) {
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        if (p.type !== 'queen' || !p.hasMoved) continue;
        const sign = p.color === 'black' ? 1 : -1;
        score -= sign * 0.42;
        const home = homeRank(p.color);
        if (p.z !== home || p.y !== home) score -= sign * 0.18;
      }
    }
    const bk = getKing(board, 'black');
    const wk = getKing(board, 'white');
    if (bk) score += piecesLeft > 10 ? PST.kingMid[cellIndex(bk.z, bk.y, bk.x)] : PST.kingEnd[cellIndex(bk.z, bk.y, bk.x)];
    if (wk) score -= piecesLeft > 10 ? PST.kingMid[cellIndex(wk.z, wk.y, wk.x)] : PST.kingEnd[cellIndex(wk.z, wk.y, wk.x)];
    // Шах своему королю. В конце партии штраф больше: там серия шахов часто ведёт к мату.
    // Чужой шах сам по себе оценку почти не поднимает: иначе компьютер снова начнёт шаховать без толку.
    // Шкала своя: ферзь = 9, чужие «−500» сюда не ставим, иначе один шах перевесит целого ферзя.
    const late = piecesLeft <= 16;
    if (bk && attacked(board, bk.z, bk.y, bk.x, 'black')) score -= late ? 4.2 : 2.4;
    if (wk && attacked(board, wk.z, wk.y, wk.x, 'white')) {
      // При своём перевесе сам шах почти не поднимает оценку: иначе ферзь снова бегает за королём.
      const leadNow = materialOf(board, 'black') - materialOf(board, 'white');
      if (late && leadNow >= 5) score += 0.45;
      else score += late ? 1.6 : 1.1;
    }
    // Открытая линия ферзя или ладьи к королю. В дебюте вес маленький: таких линий на полной доске много.
    const lineW = late ? 0.7 : 0.28;
    if (bk) score -= openHeavyToKing(board, bk, 'white') * lineW;
    if (wk) score += openHeavyToKing(board, wk, 'black') * lineW;
    const whiteLeft = board.pieces.filter((p) => p.color === 'white' && p.type !== 'king').length;
    // Меньше ходов у вражеского короля — выше оценка. В дебюте вес маленький, в конце партии больше.
    const kingMobWeight = piecesLeft <= 8 ? 0.1 : 0.02;
    if (piecesLeft <= 16) {
      if (wk) score += (14 - legalMoves(board, wk).length) * kingMobWeight;
      if (bk) score -= (14 - legalMoves(board, bk).length) * kingMobWeight;
    }
    if (wk && whiteLeft <= 1) {
      score += (26 - legalMoves(board, wk).length) * 0.08;
    }
    // Лишняя ладья или ферзь: свой король подходит ближе, чужой не должен гулять свободно.
    let blackMat = 0;
    let whiteMat = 0;
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.type === 'king') continue;
      if (p.color === 'black') blackMat += VALUES[p.type] || 0;
      else whiteMat += VALUES[p.type] || 0;
    }
    if (bk && wk && Math.abs(blackMat - whiteMat) >= 5) {
      const gap = Math.abs(bk.z - wk.z) + Math.abs(bk.y - wk.y) + Math.abs(bk.x - wk.x);
      score += (blackMat > whiteMat ? 1 : -1) * (18 - gap) * 0.04;
    }
    // В конце партии король не прячется: ближе к середине куба и к чужому королю, если сам не под шахом.
    if (isEndgame(board)) {
      if (bk && !attacked(board, bk.z, bk.y, bk.x, 'black')) {
        score += (12 - centerGap(bk)) * 0.035;
        if (wk) score += (18 - kingGap(board)) * 0.03;
      }
      if (wk && !attacked(board, wk.z, wk.y, wk.x, 'white')) {
        score -= (12 - centerGap(wk)) * 0.035;
        if (bk) score -= (18 - kingGap(board)) * 0.03;
      }
    }
    // Матовая сеть: при лишней ладье или больше ценим не сам шах, а тесноту чужого короля.
    // Порог «1500» из чужой шкалы сюда не подходит: ферзь у нас = 9, лишняя ладья уже = 5.
    // Чужие «+100» тоже не ставим, иначе теснота перевесит фигуру.
    if (bk && wk && blackMat >= whiteMat + 5) {
      const mob = legalMoves(board, wk).length;
      // Меньше ходов у чужого короля — выше оценка. Чужие «(20 − ходы) × 150» не ставим: ферзь = 9.
      score += (20 - mob) * 0.2;
      if (kingOnRim(wk)) score += 0.4;
      const hunters = kingNetAttackers(board, 'black', wk);
      // В конце партии две и три фигуры у короля ценятся выше. Чужие «+150» и «+400» не ставим.
      if (hunters >= 3) score += isEndgame(board) ? 0.82 : 0.62;
      else if (hunters >= 2) score += isEndgame(board) ? 0.46 : 0.32;
    } else if (bk && wk && whiteMat >= blackMat + 5) {
      const mob = legalMoves(board, bk).length;
      score -= (20 - mob) * 0.2;
      if (kingOnRim(bk)) score -= 0.4;
      const hunters = kingNetAttackers(board, 'white', bk);
      if (hunters >= 3) score -= isEndgame(board) ? 0.82 : 0.62;
      else if (hunters >= 2) score -= isEndgame(board) ? 0.46 : 0.32;
    }
    // Свой король в выигранном конце подходит к чужому. Чужой «+50» за шаг не ставим: ферзь = 9.
    if (bk && wk && isEndgame(board)) {
      const gap = kingDistance(board);
      if (blackMat >= whiteMat + 5 && !attacked(board, bk.z, bk.y, bk.x, 'black')) score += (18 - gap) * 0.08;
      if (whiteMat >= blackMat + 5 && !attacked(board, wk.z, wk.y, wk.x, 'white')) score -= (18 - gap) * 0.08;
    }
    // Проходная пешка и её шаг вперёд, когда уже есть лишняя ладья.
    if (blackMat >= whiteMat + 5 || whiteMat >= blackMat + 5) {
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        if (p.type !== 'pawn' || !passedPawn(board, p)) continue;
        const leadSide = p.color === 'black' ? blackMat >= whiteMat + 5 : whiteMat >= blackMat + 5;
        if (!leadSide) continue;
        const sign = p.color === 'black' ? 1 : -1;
        score += sign * (0.45 + pawnProgress(p) * 0.06);
      }
    }
    // Перевес: в нашей шкале ферзь = 9, порог «1000» из чужой шкалы сюда не подходит.
    // При лишней ладье или больше компьютер должен вести пешки и упрощать тяжёлые фигуры, а не шаховать без толку.
    if (blackMat >= whiteMat + 5) {
      let heavy = 0;
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        if (p.type === 'queen' || p.type === 'rook') heavy += 1;
        if (p.color === 'black' && p.type === 'pawn') {
          const advanced = (8 - p.z) + (8 - p.y);
          score += advanced * 0.05;
        }
      }
      score += (8 - heavy) * 0.04;
    } else if (whiteMat >= blackMat + 5) {
      let heavy = 0;
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        if (p.type === 'queen' || p.type === 'rook') heavy += 1;
        if (p.color === 'white' && p.type === 'pawn') {
          const advanced = (p.z - 1) + (p.y - 1);
          score -= advanced * 0.05;
        }
      }
      score -= (8 - heavy) * 0.04;
    }
    score += pawnStructure(board, bk, wk, piecesLeft > 10);
    // Лёгкие фигуры: чем больше клеток бьют, тем лучше. Полный перебор всех фигур на старте слишком дорогой.
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.type !== 'knight' && p.type !== 'bishop') continue;
      const n = rawMoves(board, p).length;
      score += (p.color === 'black' ? 1 : -1) * n * 0.012;
    }
    // Подвижность всех фигур считаем только когда фигур уже мало: на полной доске это слишком дорого.
    if (piecesLeft <= 10) {
      let blackMob = 0;
      let whiteMob = 0;
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        const n = rawMoves(board, p).length;
        if (p.color === 'black') blackMob += n;
        else whiteMob += n;
      }
      score += (blackMob - whiteMob) * 0.012;
    }
    // У белых один король: вести ближайшую пешку к превращению и не отпускать короля.
    if (wk && whiteLeft === 0) {
      let closest = 9;
      let blackQueens = 0;
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        if (p.color !== 'black') continue;
        if (p.type === 'queen') blackQueens += 1;
        if (p.type === 'pawn') {
          const dist = Math.min(p.z - 1, p.y - 1);
          if (dist < closest) closest = dist;
        }
      }
      if (closest < 9) score += (8 - closest) * 0.7;
      if (blackQueens) score += blackQueens * 1.4;
      score += (16 - legalMoves(board, wk).length) * 0.18;
      if (bk) {
        const gap = Math.abs(bk.z - wk.z) + Math.abs(bk.y - wk.y) + Math.abs(bk.x - wk.x);
        score += (18 - gap) * 0.05;
      }
    }
    return score;
  }

  // Пешки в кубе ходят по этажу и по ряду. Соседняя вертикаль здесь — соседняя буква.
  function pawnStructure(board, bk, wk, middlegame) {
    let score = 0;
    const pawns = [];
    for (let i = 0; i < board.pieces.length; i++) if (board.pieces[i].type === 'pawn') pawns.push(board.pieces[i]);
    for (let i = 0; i < pawns.length; i++) {
      const p = pawns[i];
      const sign = p.color === 'black' ? 1 : -1;
      let sameFile = 0;
      let neighbor = false;
      let blockedAhead = false;
      for (let j = 0; j < pawns.length; j++) {
        const q = pawns[j];
        if (q === p) continue;
        if (q.color === p.color && q.x === p.x) sameFile += 1;
        if (q.color === p.color && Math.abs(q.x - p.x) === 1) neighbor = true;
        if (q.color !== p.color && Math.abs(q.x - p.x) <= 1) {
          if (p.color === 'black' && q.z <= p.z && q.y <= p.y) blockedAhead = true;
          if (p.color === 'white' && q.z >= p.z && q.y >= p.y) blockedAhead = true;
        }
      }
      if (sameFile) score -= sign * 0.12;
      if (!neighbor) score -= sign * 0.08;
      if (!blockedAhead) {
        const progress = p.color === 'black' ? ((8 - p.z) + (8 - p.y)) : ((p.z - 1) + (p.y - 1));
        score += sign * (0.28 + progress * 0.04);
      }
      if (middlegame) {
        const king = p.color === 'black' ? bk : wk;
        if (king && Math.abs(p.x - king.x) <= 1) {
          const dz = p.color === 'black' ? king.z - p.z : p.z - king.z;
          const dy = p.color === 'black' ? king.y - p.y : p.y - king.y;
          if ((dz >= 1 && dz <= 2 && dy >= 0 && dy <= 2) || (dy >= 1 && dy <= 2 && dz >= 0 && dz <= 2)) score += sign * 0.08;
        }
      }
    }
    return score;
  }

  function otherColor(color) {
    return color === 'black' ? 'white' : 'black';
  }

  function capturedPiece(board, item) {
    if (item.move.enPassant && board.enPassant) {
      return findPiece(board, board.enPassant.victimZ, board.enPassant.victimY, board.enPassant.victimX);
    }
    const target = findPiece(board, item.move.z, item.move.y, item.move.x);
    if (target && target.color !== item.piece.color) return target;
    return null;
  }

  function captureIfLegal(board, piece, z, y, x) {
    if (piece.z === z && piece.y === y && piece.x === x) return null;
    if (!pieceControls(board, piece, z, y, x)) return null;
    const target = findPiece(board, z, y, x);
    let move = null;
    if (target && target.color !== piece.color) move = { z: z, y: y, x: x };
    else if (!target && board.enPassant && piece.type === 'pawn' && board.enPassant.z === z && board.enPassant.y === y && board.enPassant.x === x) {
      move = { z: z, y: y, x: x, enPassant: true };
    }
    if (!move) return null;
    const state = applyMove(board, piece, move);
    const king = getKing(board, piece.color);
    const ok = !!(king && !attacked(board, king.z, king.y, king.x, piece.color));
    undoMove(board, piece, state);
    return ok ? move : null;
  }

  function capturersOn(board, color, z, y, x) {
    const list = [];
    const pieces = board.pieces.slice();
    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i];
      if (piece.color !== color) continue;
      const move = captureIfLegal(board, piece, z, y, x);
      if (move) list.push({ piece: piece, move: move, value: VALUES[piece.type] || 0 });
    }
    list.sort((a, b) => a.value - b.value);
    return list;
  }

  // Сколько материала сторона выигрывает, если обе продолжают брать на этой клетке.
  function seeGain(board, color, z, y, x, depth) {
    if (depth > 16) return 0;
    const victim = findPiece(board, z, y, x);
    if (!victim || victim.color === color || victim.type === 'king') return 0;
    const caps = capturersOn(board, color, z, y, x);
    if (!caps.length) return 0;
    const item = caps[0];
    const victimValue = VALUES[victim.type] || 0;
    const state = applyMove(board, item.piece, item.move);
    const gain = victimValue - seeGain(board, otherColor(color), z, y, x, depth + 1);
    undoMove(board, item.piece, state);
    return gain > 0 ? gain : 0;
  }

  function moveSee(board, item) {
    const victim = capturedPiece(board, item);
    if (!victim) return 0;
    const victimValue = VALUES[victim.type] || 0;
    const state = applyMove(board, item.piece, item.move);
    const reply = seeGain(board, otherColor(item.piece.color), item.move.z, item.move.y, item.move.x, 0);
    undoMove(board, item.piece, state);
    return victimValue - reply;
  }

  function bestCaptureGain(board, color) {
    const foe = otherColor(color);
    let best = 0;
    const pieces = board.pieces.slice();
    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i];
      if (piece.color !== foe || piece.type === 'king') continue;
      if (!controls(board, piece.z, piece.y, piece.x, color)) continue;
      const gain = seeGain(board, color, piece.z, piece.y, piece.x, 0);
      if (gain > best) best = gain;
    }
    if (board.enPassant && controls(board, board.enPassant.z, board.enPassant.y, board.enPassant.x, color)) {
      const caps = capturersOn(board, color, board.enPassant.z, board.enPassant.y, board.enPassant.x);
      for (let i = 0; i < caps.length; i++) {
        if (!caps[i].move.enPassant) continue;
        const gain = moveSee(board, caps[i]);
        if (gain > best) best = gain;
      }
    }
    return best;
  }

  function isPromotionMove(item) {
    if (item.piece.type !== 'pawn') return false;
    if (item.piece.color === 'black') return item.move.z === 1 || item.move.y === 1;
    return item.move.z === 8 || item.move.y === 8;
  }

  function orderScore(board, item) {
    const target = findPiece(board, item.move.z, item.move.y, item.move.x);
    let score = 0;
    // Шах без взятия больше не ставится выше любого другого хода.
    if (item.givesCheck && target) score += 12000;
    else if (item.givesCheck) score += 400;
    if (target) score += 10000 + (VALUES[target.type] || 0) * 10 - (VALUES[item.piece.type] || 0);
    if (item.move.enPassant) score += 10009;
    if (isPromotionMove(item)) score += 8000;
    const dest = cellIndex(item.move.z, item.move.y, item.move.x);
    if (item.piece.type === 'knight') score += PST.knight[dest] * 20;
    else if (item.piece.type === 'bishop') score += PST.bishop[dest] * 20;
    else score += PST.queen[dest] * 8;
    if (typeof item.see === 'number') score += item.see * 12;
    const capture = item.move.enPassant || findPiece(board, item.move.z, item.move.y, item.move.x);
    if (!capture) score += historyScore[cellIndex(item.piece.z, item.piece.y, item.piece.x) * 512 + dest] || 0;
    // В конце партии шаг пешки вперёд смотрим раньше пустых ходов фигур.
    if (isEndgame(board) && pawnAdvances(item)) score += isPromotionMove(item) ? 900 : 700;
    const lead = materialOf(board, item.piece.color) - materialOf(board, otherColor(item.piece.color));
    if (lead >= 5 && pawnAdvances(item) && passedPawn(board, item.piece)) score += 500;
    // В середине партии шаг пешки смотрим раньше пустого хода фигуры. Это только порядок перебора, не оценка.
    if (evalFullMove >= 10 && evalFullMove <= 30 && pawnAdvances(item) && lead < 5) score += 90;
    return score;
  }

  function rememberHistory(item, depth) {
    const from = cellIndex(item.piece.z, item.piece.y, item.piece.x);
    const to = cellIndex(item.move.z, item.move.y, item.move.x);
    historyScore[from * 512 + to] += depth * depth;
  }

  function orderMoves(board, moves, ply, ttMove) {
    moves.sort((a, b) => orderScore(board, b) - orderScore(board, a));
    const killerRow = killers[ply] || [];
    // Сначала ход из таблицы, затем взятие с шахом, тихий шах, остальные взятия, потом тихие ходы.
    // Если король под шахом, все легальные ходы уже уводят его из-под удара.
    // Их всё равно ставим в начало перебора: сначала взятие, потом остальные уходы.
    const escaping = moves.length ? inCheck(board, moves[0].piece.color) : false;
    const buckets = [[], [], [], [], [], [], [], []];
    const endgame = isEndgame(board);
    const mover = moves.length ? moves[0].piece.color : board.turn;
    const lead = materialOf(board, mover) - materialOf(board, otherColor(mover));
    const gapBefore = kingGap(board);
    const foe = otherColor(mover);
    const foeMobBefore = lead >= 5 ? kingMobility(board, foe) : 0;
    const foeKingNow = lead >= 5 ? getKing(board, foe) : null;
    const huntersBefore = foeKingNow ? kingNetAttackers(board, mover, foeKingNow) : 0;
    for (let i = 0; i < moves.length; i++) {
      const item = moves[i];
      const key = moveKey(item);
      const capture = item.move.enPassant || findPiece(board, item.move.z, item.move.y, item.move.x);
      if (ttMove && key === ttMove) buckets[0].push(item);
      else if (escaping && capture) buckets[1].push(item);
      else if (escaping && item.piece.type !== 'king') buckets[2].push(item);
      else if (escaping) buckets[3].push(item);
      else if (lead >= 5 && (isPromotionMove(item) || (pawnAdvances(item) && passedPawn(board, item.piece)))) buckets[1].push(item);
      else if (lead >= 5) {
        // При перевесе сначала тихий ход, который отрезает поля королю, потом новая фигура к королю.
        // Пустой шах одним ферзём смотрим в самом конце: он часто только гоняет короля.
        const state = applyMove(board, item.piece, item.move);
        const tighter = kingMobility(board, foe) < foeMobBefore;
        const foeKing = getKing(board, foe);
        const huntersAfter = foeKing ? kingNetAttackers(board, mover, foeKing) : 0;
        const joined = huntersAfter > huntersBefore || pieceHitsKingNet(board, item.piece, foeKing);
        undoMove(board, item.piece, state);
        if (!item.givesCheck && !capture && tighter) buckets[2].push(item);
        else if (item.piece.type === 'king' && foeKingNow && (Math.abs(item.move.z - foeKingNow.z) + Math.abs(item.move.y - foeKingNow.y) + Math.abs(item.move.x - foeKingNow.x)) < gapBefore) buckets[3].push(item);
        else if (joined && !item.givesCheck) buckets[3].push(item);
        else if (capture) buckets[4].push(item);
        else if (item.givesCheck && tighter) buckets[5].push(item);
        else if (item.givesCheck) buckets[7].push(item);
        else if (endgame && pawnAdvances(item)) buckets[5].push(item);
        else if (evalFullMove >= 10 && evalFullMove <= 30 && pawnAdvances(item)) buckets[5].push(item);
        else if (killerRow.indexOf(key) !== -1) buckets[6].push(item);
        else buckets[6].push(item);
      }
      else if (capture && item.givesCheck) buckets[3].push(item);
      else if (capture) buckets[3].push(item);
      else if (item.givesCheck) buckets[4].push(item);
      else if (isPromotionMove(item)) buckets[4].push(item);
      else if (endgame && pawnAdvances(item)) buckets[5].push(item);
      else if (killerRow.indexOf(key) !== -1) buckets[6].push(item);
      else buckets[7].push(item);
    }
    // Под шахом и при перевесе уход королём смотрим ближе к центру, а не в угол.
    if (escaping && lead >= 5 && buckets[3].length > 1) {
      buckets[3].sort((a, b) => centerGap({ z: a.move.z, y: a.move.y, x: a.move.x }) - centerGap({ z: b.move.z, y: b.move.y, x: b.move.x }));
    }
    moves.length = 0;
    for (let b = 0; b < buckets.length; b++) {
      for (let i = 0; i < buckets[b].length; i++) moves.push(buckets[b][i]);
    }
  }

  let searchAborted = false;

  function inCheck(board, color) {
    const king = getKing(board, color);
    return !!(king && attacked(board, king.z, king.y, king.x, color));
  }

  function captureMoves(board, color) {
    return allMoves(board, color).filter((item) => item.move.enPassant || findPiece(board, item.move.z, item.move.y, item.move.x) || isPromotionMove(item));
  }

  function forcingMoves(board, color, includeChecks) {
    const moves = allMoves(board, color);
    if (includeChecks) markChecks(board, moves);
    const out = [];
    for (let i = 0; i < moves.length; i++) {
      const item = moves[i];
      const capture = item.move.enPassant || findPiece(board, item.move.z, item.move.y, item.move.x);
      if (capture || isPromotionMove(item) || (includeChecks && item.givesCheck)) out.push(item);
    }
    return out;
  }

  function winningCaptures(board, color) {
    const moves = captureMoves(board, color);
    const good = [];
    for (let i = 0; i < moves.length; i++) {
      const see = moveSee(board, moves[i]);
      if (see > 0) {
        moves[i].see = see;
        good.push(moves[i]);
      }
    }
    good.sort((a, b) => b.see - a.see);
    return good;
  }

  function quiesce(board, alpha, beta, maximizing, deadline, left, extra, checkLeft, qPly) {
    const plyQ = qPly || 0;
    const reps = repetitionCount(board);
    if (reps >= 3) return repetitionEval(board);
    const repeatedCheck = repeatedCheckScore(board, reps);
    if (repeatedCheck !== null) return repeatedCheck;
    const color = maximizing ? 'black' : 'white';
    const checked = inCheck(board, color);
    const stand = evaluate(board);
    if (Date.now() > deadline) {
      searchAborted = true;
      return stand;
    }
    // Тихий поиск не глубже 4. Под шахом даём ещё два полухода на уход, дальше время уже не держится.
    if (plyQ >= 4 && !checked) return stand;
    if (plyQ >= 6) return stand;
    let moves;
    let nextLeft = left;
    let nextExtra = extra || 0;
    let nextCheck = checkLeft || 0;
    if (checked) {
      moves = allMoves(board, color);
      if (!moves.length) return maximizing ? -1000 : 1000;
      markChecks(board, moves);
    } else if (left > 0) {
      moves = forcingMoves(board, color, nextCheck > 0);
      nextLeft = left - 1;
      if (nextCheck > 0) nextCheck -= 1;
    } else if (nextExtra > 0) {
      moves = winningCaptures(board, color);
      nextExtra -= 1;
      if (!moves.length) return stand;
    } else {
      return stand;
    }
    if (maximizing) {
      if (!checked) {
        if (stand >= beta) return stand;
        if (stand > alpha) alpha = stand;
      }
      moves.sort((a, b) => orderScore(board, b) - orderScore(board, a));
      let best = checked ? -Infinity : stand;
      let seenQuiet = 0;
      for (let i = 0; i < moves.length; i++) {
        if (Date.now() > deadline) { searchAborted = true; break; }
        const state = applyMove(board, moves[i].piece, moves[i].move);
        pathKeys.push(positionKey(board));
        const score = quiesce(board, alpha, beta, false, deadline, nextLeft, nextExtra, nextCheck, plyQ + 1);
        pathKeys.pop();
        undoMove(board, moves[i].piece, state);
        seenQuiet += 1;
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      // Обрыв до первого ответа не должен отдавать «бесконечность»: иначе корень принимает чужой ход за мат.
      if (checked && !seenQuiet) return stand;
      return best;
    }
    if (!checked) {
      if (stand <= alpha) return stand;
      if (stand < beta) beta = stand;
    }
    moves.sort((a, b) => orderScore(board, b) - orderScore(board, a));
    let best = checked ? Infinity : stand;
    let seenQuiet = 0;
    for (let i = 0; i < moves.length; i++) {
      if (Date.now() > deadline) { searchAborted = true; break; }
      const state = applyMove(board, moves[i].piece, moves[i].move);
      pathKeys.push(positionKey(board));
      const score = quiesce(board, alpha, beta, true, deadline, nextLeft, nextExtra, nextCheck, plyQ + 1);
      pathKeys.pop();
      undoMove(board, moves[i].piece, state);
      seenQuiet += 1;
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    if (checked && !seenQuiet) return stand;
    return best;
  }

  function passTurn(board) {
    const ep = board.enPassant;
    if (board.hashReady) xorSideHash(board);
    board.enPassant = null;
    board.turn = otherColor(board.turn);
    if (board.hashReady) xorSideHash(board);
    return ep;
  }

  function search(board, depth, alpha, beta, maximizing, deadline, qLeft, extra, quietLimit, ply, checkLeft, extLeft, nullOk) {
    if (Date.now() > deadline) {
      searchAborted = true;
      return evaluate(board);
    }
    const reps = repetitionCount(board);
    if (reps >= 3) return repetitionEval(board);
    const repeatedCheck = repeatedCheckScore(board, reps);
    if (repeatedCheck !== null) return repeatedCheck;
    const side = maximizing ? 'black' : 'white';
    const checked = inCheck(board, side);
    let extensions = extLeft || 0;
    // Пока король под шахом и счёт уже у края, добавляем полуход. Запас продлений маленький, иначе ход не уложится во время.
    if (checked && depth <= 1 && extensions > 0) {
      depth += 1;
      extensions -= 1;
    }
    if (depth === 0) return quiesce(board, alpha, beta, maximizing, deadline, qLeft, extra, checkLeft || 0, 0);
    // Пропуск хода: если даже без ответа позиция остаётся слишком хорошей, глубокий перебор не нужен.
    // В конце партии и под шахом так не делаем: там пропуск хода врёт.
    if (nullOk !== false && depth >= 3 && !checked) {
      let heavy = 0;
      let left = 0;
      for (let i = 0; i < board.pieces.length; i++) {
        const p = board.pieces[i];
        if (p.type === 'king') continue;
        left += 1;
        if (p.color === side && p.type !== 'pawn') heavy += 1;
      }
      if (left > 12 && heavy > 0) {
        const ep = passTurn(board);
        const score = search(board, depth - 3, alpha, beta, !maximizing, deadline, qLeft, extra, quietLimit, ply + 1, checkLeft, extensions, false);
        if (board.hashReady) xorSideHash(board);
        board.turn = otherColor(board.turn);
        board.enPassant = ep;
        if (board.hashReady) xorSideHash(board);
        if (maximizing && score >= beta) return score;
        if (!maximizing && score <= alpha) return score;
      }
    }
    const alphaOrig = alpha;
    const betaOrig = beta;
    let ttMove = null;
    // Если позиция уже встречалась, таблица прошлых оценок может спрятать повтор. Тогда считаем заново.
    if (board.hashReady && reps < 2) {
      const hit = tt.get(ttKey(board));
      if (hit && hit.depth >= depth) {
        if (hit.flag === 'exact') return hit.score;
        if (hit.flag === 'lower' && hit.score > alpha) alpha = hit.score;
        if (hit.flag === 'upper' && hit.score < beta) beta = hit.score;
        if (alpha >= beta) return hit.score;
      }
      if (hit && hit.move) ttMove = hit.move;
    }
    const color = maximizing ? 'black' : 'white';
    let moves = allMoves(board, color);
    if (!moves.length) {
      const king = getKing(board, color);
      if (king && attacked(board, king.z, king.y, king.x, color)) return maximizing ? -1000 - depth : 1000 + depth;
      return 0;
    }
    markChecks(board, moves);
    orderMoves(board, moves, ply, ttMove);
    if (quietLimit > 0 && moves.length > quietLimit) {
      const kept = [];
      let quiet = 0;
      for (let i = 0; i < moves.length; i++) {
        const item = moves[i];
        const capture = item.move.enPassant || findPiece(board, item.move.z, item.move.y, item.move.x);
        if (capture || item.givesCheck) kept.push(item);
        else if (quiet < quietLimit) { kept.push(item); quiet++; }
      }
      if (kept.length) moves = kept;
    }
    let bestMove = null;
    if (maximizing) {
      let best = -Infinity;
      let seen = 0;
      for (let i = 0; i < moves.length; i++) {
        const state = applyMove(board, moves[i].piece, moves[i].move);
        pathKeys.push(positionKey(board));
        const score = search(board, depth - 1, alpha, beta, false, deadline, qLeft, extra, quietLimit, ply + 1, checkLeft, extensions);
        pathKeys.pop();
        undoMove(board, moves[i].piece, state);
        seen += 1;
        if (score > best) { best = score; bestMove = moves[i]; }
        if (best > alpha) alpha = best;
        if (beta <= alpha || Date.now() > deadline) {
          if (beta <= alpha && !(moves[i].move.enPassant || findPiece(board, moves[i].move.z, moves[i].move.y, moves[i].move.x))) {
            rememberKiller(ply, moves[i]);
            rememberHistory(moves[i], depth);
          }
          break;
        }
      }
      if (Date.now() > deadline) searchAborted = true;
      // Если время кончилось до первого хода, нельзя вернуть «минус бесконечность».
      if (!seen || !Number.isFinite(best)) return evaluate(board);
      if (!searchAborted && board.hashReady && bestMove && reps < 2) storeTt(board, depth, best, alphaOrig, betaOrig, bestMove);
      return best;
    }
    let best = Infinity;
    let seen = 0;
    for (let i = 0; i < moves.length; i++) {
      const state = applyMove(board, moves[i].piece, moves[i].move);
      pathKeys.push(positionKey(board));
      const score = search(board, depth - 1, alpha, beta, true, deadline, qLeft, extra, quietLimit, ply + 1, checkLeft, extensions);
      pathKeys.pop();
      undoMove(board, moves[i].piece, state);
      seen += 1;
      if (score < best) { best = score; bestMove = moves[i]; }
      if (best < beta) beta = best;
      if (beta <= alpha || Date.now() > deadline) {
        if (beta <= alpha && !(moves[i].move.enPassant || findPiece(board, moves[i].move.z, moves[i].move.y, moves[i].move.x))) {
          rememberKiller(ply, moves[i]);
          rememberHistory(moves[i], depth);
        }
        break;
      }
    }
    if (Date.now() > deadline) searchAborted = true;
    // Обрыв на стороне соперника раньше возвращал «плюс бесконечность», и корень брал этот ход как лучший.
    if (!seen || !Number.isFinite(best)) return evaluate(board);
    if (!searchAborted && board.hashReady && bestMove && reps < 2) storeTt(board, depth, best, alphaOrig, betaOrig, bestMove);
    return best;
  }

  function storeTt(board, depth, score, alphaOrig, betaOrig, bestMove) {
    if (tt.size >= TT_LIMIT) tt.clear();
    let flag = 'exact';
    if (score <= alphaOrig) flag = 'upper';
    else if (score >= betaOrig) flag = 'lower';
    tt.set(ttKey(board), { depth: depth, score: score, flag: flag, move: moveKey(bestMove) });
  }

  function isReverse(item, last) {
    if (!last) return false;
    return item.piece.z === last.toZ && item.piece.y === last.toY && item.piece.x === last.toX && item.move.z === last.fromZ && item.move.y === last.fromY && item.move.x === last.fromX;
  }

  function markChecks(board, moves) {
    if (!moves.length) return;
    const foe = moves[0].piece.color === 'black' ? 'white' : 'black';
    const king = getKing(board, foe);
    for (let i = 0; i < moves.length; i++) {
      const state = applyMove(board, moves[i].piece, moves[i].move);
      moves[i].givesCheck = !!(king && attacked(board, king.z, king.y, king.x, foe));
      undoMove(board, moves[i].piece, state);
    }
  }

  function findMate(board, moves) {
    for (let i = 0; i < moves.length; i++) {
      const state = applyMove(board, moves[i].piece, moves[i].move);
      const king = getKing(board, 'white');
      const mate = !!(king && attacked(board, king.z, king.y, king.x, 'white') && allMoves(board, 'white').length === 0);
      undoMove(board, moves[i].piece, state);
      if (mate) return moves[i];
    }
    return null;
  }

  function whiteLoneKing(board) {
    let left = 0;
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color === 'white' && p.type !== 'king') left += 1;
    }
    return left === 0;
  }

  function findMateInTwo(board, moves, deadline) {
    return findForcedMate(board, moves, deadline, 2);
  }

  // Ищет форсированный мат чёрных за blacksLeft своих ходов. Если время вышло — null, дальше обычный поиск.
  function findForcedMate(board, moves, deadline, blacksLeft) {
    const ordered = moves.slice();
    markChecks(board, ordered);
    ordered.sort((a, b) => orderScore(board, b) - orderScore(board, a));
    for (let i = 0; i < ordered.length; i++) {
      if (Date.now() > deadline) return null;
      const state = applyMove(board, ordered[i].piece, ordered[i].move);
      const replies = allMoves(board, 'white');
      let forced = false;
      if (!replies.length) {
        const king = getKing(board, 'white');
        forced = !!(king && attacked(board, king.z, king.y, king.x, 'white'));
      } else if (blacksLeft > 1) {
        forced = true;
        for (let r = 0; r < replies.length && forced; r++) {
          const replyState = applyMove(board, replies[r].piece, replies[r].move);
          const nextMoves = allMoves(board, 'black');
          const deeper = blacksLeft === 2 ? findMate(board, nextMoves) : findForcedMate(board, nextMoves, deadline, blacksLeft - 1);
          undoMove(board, replies[r].piece, replyState);
          if (!deeper) forced = false;
        }
      }
      undoMove(board, ordered[i].piece, state);
      if (forced) return ordered[i];
    }
    return null;
  }

  function hangValue(board, color) {
    let worst = 0;
    const foe = color === 'black' ? 'white' : 'black';
    for (let i = 0; i < board.pieces.length; i++) {
      const p = board.pieces[i];
      if (p.color !== color || p.type === 'king') continue;
      if (controls(board, p.z, p.y, p.x, foe) && !controls(board, p.z, p.y, p.x, color)) {
        worst = Math.max(worst, VALUES[p.type] || 0);
      }
    }
    return worst;
  }

  // Белые следующим ходом ставят мат. Тихий шах поиск на малой глубине может не увидеть.
  function whiteMatesNow(board) {
    const replies = allMoves(board, 'white');
    for (let i = 0; i < replies.length; i++) {
      const state = applyMove(board, replies[i].piece, replies[i].move);
      const king = getKing(board, 'black');
      const mate = !!(king && attacked(board, king.z, king.y, king.x, 'black') && allMoves(board, 'black').length === 0);
      undoMove(board, replies[i].piece, state);
      if (mate) return true;
    }
    return false;
  }

  // Дебютный справочник. Ходы сняты с текущего расчёта «2 разряда», не выдуманы.
  // Пример N8g8-6f6 сюда не ставим: такого хода у коня в этой позиции нет.
  const OPENING_BOOK = [
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "8g8-6g7", fromZ: 8, fromY: 8, fromX: 2, z: 6, y: 7, x: 2 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6721.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight3221.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "6g7-6f5", fromZ: 6, fromY: 7, fromX: 2, z: 6, y: 5, x: 3 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1170.wknight1331.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "8g8-6g7", fromZ: 8, fromY: 8, fromX: 2, z: 6, y: 7, x: 2 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6721.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1331.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "6g7-6f5", fromZ: 6, fromY: 7, fromX: 2, z: 6, y: 5, x: 3 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1170.wknight3221.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "8g8-6g7", fromZ: 8, fromY: 8, fromX: 2, z: 6, y: 7, x: 2 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight1170.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wpawn4441.wqueen1150.wrook1110.wrook1180|334", bestMove: "7f7-5f5", fromZ: 7, fromY: 7, fromX: 3, z: 5, y: 5, x: 3 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn5531.bpawn7710.bpawn7720.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wpawn4441.wqueen1150.wrook1110.wrook1180|-", bestMove: "8g8-6g7", fromZ: 8, fromY: 8, fromX: 2, z: 6, y: 7, x: 2 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight1170.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2270.wpawn2280.wpawn4461.wqueen1150.wrook1110.wrook1180|336", bestMove: "8g8-6g7", fromZ: 8, fromY: 8, fromX: 2, z: 6, y: 7, x: 2 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6721.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2270.wpawn2280.wpawn4461.wqueen1150.wrook1110.wrook1180|-", bestMove: "6g7-6f5", fromZ: 6, fromY: 7, fromX: 2, z: 6, y: 5, x: 3 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight8820.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight1170.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2260.wpawn2270.wpawn2280.wpawn4451.wqueen1150.wrook1110.wrook1180|335", bestMove: "8g8-6g7", fromZ: 8, fromY: 8, fromX: 2, z: 6, y: 7, x: 2 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6721.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1120.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2260.wpawn2270.wpawn2280.wpawn4451.wqueen1150.wrook1110.wrook1180|-", bestMove: "6g7-6f5", fromZ: 6, fromY: 7, fromX: 2, z: 6, y: 5, x: 3 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6531.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight3221.wknight5371.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "8b8-6b7", fromZ: 8, fromY: 8, fromX: 7, z: 6, y: 7, x: 7 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6721.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight1170.wknight2351.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "6g7-6f5", fromZ: 6, fromY: 7, fromX: 2, z: 6, y: 5, x: 3 },
    { positionHash: "black|bbishop8830.bbishop8860.bking8840.bknight6531.bknight8870.bpawn7710.bpawn7720.bpawn7730.bpawn7740.bpawn7750.bpawn7760.bpawn7770.bpawn7780.bpawn7810.bpawn7820.bpawn7830.bpawn7840.bpawn7850.bpawn7860.bpawn7870.bpawn7880.bpawn8710.bpawn8720.bpawn8730.bpawn8740.bpawn8750.bpawn8760.bpawn8770.bpawn8780.bqueen8850.brook8810.brook8880.wbishop1130.wbishop1160.wking1140.wknight2351.wknight3271.wpawn1210.wpawn1220.wpawn1230.wpawn1240.wpawn1250.wpawn1260.wpawn1270.wpawn1280.wpawn2110.wpawn2120.wpawn2130.wpawn2140.wpawn2150.wpawn2160.wpawn2170.wpawn2180.wpawn2210.wpawn2220.wpawn2230.wpawn2240.wpawn2250.wpawn2260.wpawn2270.wpawn2280.wqueen1150.wrook1110.wrook1180|-", bestMove: "8b8-6b7", fromZ: 8, fromY: 8, fromX: 7, z: 6, y: 7, x: 7 },
  ];

  function openingBookMove(board, moves) {
    const key = positionKey(board);
    for (let i = 0; i < OPENING_BOOK.length; i++) {
      const row = OPENING_BOOK[i];
      if (row.positionHash !== key) continue;
      for (let m = 0; m < moves.length; m++) {
        const item = moves[m];
        if (item.piece.z === row.fromZ && item.piece.y === row.fromY && item.piece.x === row.fromX && item.move.z === row.z && item.move.y === row.y && item.move.x === row.x) return item;
      }
    }
    return null;
  }

  function chooseMove(snapshot, level, timeMs) {
    const board = {
      turn: 'black',
      enPassant: snapshot.enPassant || null,
      pieces: snapshot.pieces.map((p) => ({ type: p.type, color: p.color, z: p.z, y: p.y, x: p.x, hasMoved: !!p.hasMoved }))
    };
    rebuildOcc(board);
    hashBoard(board);
    tt.clear();
    killers.length = 0;
    historyScore.fill(0);
    pathKeys.length = 0;
    gameKeys = Array.isArray(snapshot.positionHistory) ? snapshot.positionHistory.slice() : [];
    const here = positionKey(board);
    if (!gameKeys.length || gameKeys[gameKeys.length - 1] !== here) gameKeys.push(here);
    evalFullMove = fullMoveFromHistory();
    const started = Date.now();
    const budget = Math.max(200, timeMs || 900);
    const deadline = started + budget;
    let moves = allMoves(board, 'black');
    if (!moves.length) return null;
    const last = snapshot.lastBlack || null;
    if (level >= 5) {
      const mate = findMate(board, moves);
      if (mate) return pack(mate);
    }
    // Первые ходы: если позиция есть в справочнике, отвечаем сразу и не считаем дерево.
    // Слабые уровни справочник не трогает: там ход и так выбирается проще.
    if (level >= 5 && gameKeys.length <= 20) {
      const book = openingBookMove(board, moves);
      if (book) return pack(book);
    }
    markChecks(board, moves);
    moves.forEach((item) => {
      item.score = orderScore(board, item);
      if (isReverse(item, last)) item.score -= 40;
    });
    moves.sort((a, b) => b.score - a.score);
    if (level <= 4) {
      const span = level === 1 ? moves.length : Math.max(1, Math.floor(moves.length * (level === 2 ? 0.5 : level === 3 ? 0.3 : 0.2)));
      return pack(moves[Math.floor(Math.random() * span)]);
    }
    if (level >= 5) {
      moves.forEach((item) => {
        if (Date.now() > deadline) return;
        const state = applyMove(board, item.piece, item.move);
        item.hang = hangValue(board, 'black');
        item.loss = bestCaptureGain(board, 'white');
        if (item.hang >= 3 && item.loss < item.hang) item.loss = item.hang;
        undoMove(board, item.piece, state);
        item.see = item.loss > 0 ? -item.loss : 0;
      });
      const scored = moves.filter((item) => typeof item.loss === 'number');
      if (scored.length) moves = scored;
      let bestLoss = Infinity;
      for (let i = 0; i < moves.length; i++) if (typeof moves[i].loss === 'number' && moves[i].loss < bestLoss) bestLoss = moves[i].loss;
      const pool = moves.slice();
      const safe = moves.filter((item) => item.loss === bestLoss);
      if (safe.length) moves = safe;
      // Под шахом самый «дешёвый» ответ часто только шаг короля. Если есть взятие или закрытие той же цены, оставляем и его.
      if (inCheck(board, 'black') && moves.length && moves.every((item) => item.piece.type === 'king')) {
        const extra = pool.filter((item) => item.piece.type !== 'king' && item.loss <= bestLoss + 1);
        if (extra.length) moves = moves.concat(extra);
      }
      const leadNow = materialOf(board, 'black') - materialOf(board, 'white');
      function repeatsKnown(item) {
        const state = applyMove(board, item.piece, item.move);
        const key = positionKey(board);
        let seen = 0;
        for (let k = 0; k < gameKeys.length; k++) if (gameKeys[k] === key) seen += 1;
        undoMove(board, item.piece, state);
        return seen >= 1;
      }
      // Второй заход в ту же позицию ещё не ничья, но круг из партии так и начинается.
      // Если самый «дешёвый» ход только возвращает старую позицию, берём другой ход ценой не больше пешки.
      // Когда чёрные сильно отстают, повтор оставляем: ничья тогда лучше поражения.
      if (leadNow > -3) {
        const fresh = moves.filter((item) => !repeatsKnown(item));
        if (fresh.length) moves = fresh;
        else {
          const wider = pool.filter((item) => item.loss <= bestLoss + 1 && !repeatsKnown(item));
          if (wider.length) moves = wider;
        }
      }
      const gapNow = kingGap(board);
      const kingMobilityBefore = kingMobility(board, 'white');
      moves.forEach((item) => {
        const taken = item.move.enPassant ? { type: 'pawn' } : findPiece(board, item.move.z, item.move.y, item.move.x);
        const captured = !!taken;
        const tradeValue = captured ? (VALUES[item.piece.type] || 0) - (VALUES[taken.type] || 0) : null;
        const state = applyMove(board, item.piece, item.move);
        const reps = repetitionCount(board) + 1;
        let score = evaluate(board) - (isReverse(item, last) ? 2 : 0);
        if (reps >= 3) score = repetitionEval(board);
        else if (reps >= 2) score -= leadNow >= 3 ? 2.2 : 0.7;
        if (item.givesCheck && reps >= 2) score -= 3;
        const foeKing = getKing(board, 'white');
        const mobAfter = foeKing ? legalMoves(board, foeKing).length : kingMobilityBefore;
        const tighter = leadNow >= 5 && mobAfter < kingMobilityBefore;
        // Тихий ход, который отсёк поля королю, не считаем пустым: это и есть сеть.
        if (!(tighter && !captured && !item.givesCheck)) {
          score -= idleLeadPenalty(leadNow, gapNow, item, captured, kingGap(board), item.givesCheck, tradeValue);
        }
        // Чужой штраф «−100» сюда не ставим: ферзь у нас = 9.
        // Тихий ход, который отсёк поля королю. Чужой бонус «+200» не ставим: ферзь у нас = 9.
        if (tighter && !item.givesCheck) score += 0.48;
        if (leadNow >= 5 && pawnAdvances(item) && passedPawn(board, item.piece)) score += 0.42;
        if (leadNow >= 5 && item.piece.type === 'king' && kingGap(board) < gapNow) score += 0.22;
        if (leadNow >= 5 && foeKing && kingNetAttackers(board, 'black', foeKing) >= 2 && (tighter || !item.givesCheck)) score += 0.18;
        // Шах без взятия и без сужения ходов чужого короля — пустой. Чужой штраф «−150» не ставим: ферзь = 9.
        if (leadNow >= 5 && item.givesCheck && !captured && mobAfter >= kingMobilityBefore) score -= 1.05;
        item.score = score;
        undoMove(board, item.piece, state);
      });
      moves.sort((a, b) => b.score - a.score);
      const whiteReplies = allMoves(board, 'white').length;
      if (whiteLoneKing(board) || whiteReplies <= 4) {
        const mateLimit = whiteLoneKing(board) ? 3 : 2;
        const mateDeadline = Date.now() + Math.min(260, Math.max(120, (timeMs || 900) - 540));
        let mateN = null;
        for (let depthMate = 2; depthMate <= mateLimit && !mateN; depthMate++) {
          mateN = findForcedMate(board, moves, mateDeadline, depthMate);
          if (Date.now() > mateDeadline) break;
        }
        if (mateN) return pack(mateN);
      }
    }
    // Под шахом ответов мало. Сначала выкидываем ход, после которого белые сразу матуют, если есть другой ответ.
    if (level >= 5 && inCheck(board, 'black') && moves.length <= 16) {
      const saved = [];
      let scanned = 0;
      for (let i = 0; i < moves.length; i++) {
        if (Date.now() > deadline) break;
        const state = applyMove(board, moves[i].piece, moves[i].move);
        const mate = whiteMatesNow(board);
        undoMove(board, moves[i].piece, state);
        scanned += 1;
        if (!mate) saved.push(moves[i]);
      }
      if (scanned === moves.length && saved.length) moves = saved;
    }
    let maxDepth = level >= 10 ? 5 : level >= 8 ? 4 : level >= 7 ? 3 : 2;
    // Свой король уже под шахом: один лишний слой, чтобы увидеть следующий шах, а не только уход.
    if (level >= 5 && inCheck(board, 'black') && maxDepth < 4) maxDepth += 1;
    const qLeft = level >= 8 ? 3 : 2;
    const extra = level >= 5 ? 3 : 0;
    let pieceCount = 0;
    for (let i = 0; i < board.pieces.length; i++) if (board.pieces[i].type !== 'king') pieceCount += 1;
    const checkLeft = level >= 5 && pieceCount <= 16 ? 1 : 0;
    const extLeft = level >= 5 ? 2 : 0;
    const quietLimit = 0;
    let best = moves[0];
    let completedDepth = 0;
    const kingMobilityBeforeRoot = kingMobility(board, 'white');
    for (let depth = 1; depth <= maxDepth; depth++) {
      if (Date.now() > deadline) break;
      searchAborted = false;
      let depthBest = null;
      let depthScore = -Infinity;
      let finished = 0;
      let alpha = -Infinity;
      for (let i = 0; i < moves.length; i++) {
        if (Date.now() > deadline && finished) break;
        const taken = moves[i].move.enPassant ? { type: 'pawn' } : findPiece(board, moves[i].move.z, moves[i].move.y, moves[i].move.x);
        const captured = !!taken;
        const tradeValue = captured ? (VALUES[moves[i].piece.type] || 0) - (VALUES[taken.type] || 0) : null;
        const leadNow = materialOf(board, 'black') - materialOf(board, 'white');
        const gapNow = kingGap(board);
        const state = applyMove(board, moves[i].piece, moves[i].move);
        pathKeys.push(positionKey(board));
        const afterKey = positionKey(board);
        let seenAfter = 0;
        for (let k = 0; k < gameKeys.length; k++) if (gameKeys[k] === afterKey) seenAfter += 1;
        const score = search(board, depth - 1, alpha, Infinity, false, deadline, qLeft, extra, quietLimit, 1, checkLeft, extLeft);
        const gapAfter = kingGap(board);
        const repeatScore = seenAfter >= 2 ? repetitionEval(board) : null;
        const mobAfter = (leadNow >= 5 && moves[i].givesCheck && !captured) ? kingMobility(board, 'white') : 0;
        pathKeys.pop();
        undoMove(board, moves[i].piece, state);
        finished++;
        let adjusted = score - (isReverse(moves[i], last) ? 2 : 0);
        if (repeatScore !== null) adjusted = repeatScore;
        else if (seenAfter >= 1) adjusted -= leadNow >= 3 ? 2.2 : 0.6;
        adjusted -= idleLeadPenalty(leadNow, gapNow, moves[i], captured, gapAfter, moves[i].givesCheck, tradeValue);
        if (leadNow >= 5 && moves[i].givesCheck && !captured && mobAfter >= kingMobilityBeforeRoot) adjusted -= 0.36;
        // Обрыв мог вернуть бесконечность. Такой ход нельзя считать лучшим.
        if (!Number.isFinite(adjusted)) continue;
        if (adjusted > depthScore) { depthScore = adjusted; depthBest = moves[i]; }
        if (adjusted > alpha) alpha = adjusted;
      }
      if (!searchAborted && depthBest && finished === moves.length) {
        best = depthBest;
        completedDepth = depth;
      } else if (depthBest && Number.isFinite(depthScore) && (depthScore >= 900 || finished >= Math.min(8, moves.length))) best = depthBest;
      else if (!completedDepth && depthBest && finished > 0) {
        // Слой не досчитан: берём лучший из уже проверенных ходов, а не первый в списке, который поиск даже не трогал.
        best = depthBest;
      }
      if (searchAborted || Date.now() > deadline) break;
    }
    return pack(best);
  }

  function pack(item) {
    return {
      fromZ: item.piece.z, fromY: item.piece.y, fromX: item.piece.x,
      z: item.move.z, y: item.move.y, x: item.move.x,
      castling: !!item.move.castling,
      rookFromX: item.move.rookFromX || 0,
      rookTargetX: item.move.rookTargetX || 0,
      enPassant: !!item.move.enPassant
    };
  }

  root.BezdnaAi = { chooseMove: chooseMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BezdnaAi;
})(typeof self !== 'undefined' ? self : global);

if (typeof self !== 'undefined' && typeof importScripts === 'function') {
  self.onmessage = function (event) {
    const data = event.data || {};
    try {
      const move = self.BezdnaAi.chooseMove(data.board, data.level || 5, data.timeMs || 900);
      self.postMessage({ id: data.id, move: move });
    } catch (err) {
      self.postMessage({ id: data.id, error: String(err && err.message ? err.message : err) });
    }
  };
}
