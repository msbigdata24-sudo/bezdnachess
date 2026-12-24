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
      score += sign * ((4.5 - Math.abs(p.z - 4.5)) + (4.5 - Math.abs(p.y - 4.5)) + (4.5 - Math.abs(p.x - 4.5))) * 0.03;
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
    const bk = getKing(board, 'black');
    const wk = getKing(board, 'white');
    if (bk && attacked(board, bk.z, bk.y, bk.x, 'black')) score -= 0.6;
    if (wk && attacked(board, wk.z, wk.y, wk.x, 'white')) score += 0.8;
    const whiteLeft = board.pieces.filter((p) => p.color === 'white' && p.type !== 'king').length;
    if (wk && whiteLeft <= 1) {
      score += (26 - legalMoves(board, wk).length) * 0.08;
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

  function orderScore(board, item) {
    const target = findPiece(board, item.move.z, item.move.y, item.move.x);
    let score = 0;
    if (target) score += (VALUES[target.type] || 0) * 10 - (VALUES[item.piece.type] || 0);
    if (item.move.enPassant) score += 8;
    if (item.piece.type === 'pawn') score += 0.2;
    if (item.givesCheck) score += 6;
    if (typeof item.see === 'number') score += item.see * 12;
    return score;
  }

  let searchAborted = false;

  function captureMoves(board, color) {
    return allMoves(board, color).filter((item) => item.move.enPassant || findPiece(board, item.move.z, item.move.y, item.move.x));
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

  function quiesce(board, alpha, beta, maximizing, deadline, left, extra) {
    const stand = evaluate(board);
    if (Date.now() > deadline) {
      searchAborted = true;
      return stand;
    }
    const color = maximizing ? 'black' : 'white';
    let moves;
    let nextLeft = left;
    let nextExtra = extra || 0;
    if (left > 0) {
      moves = captureMoves(board, color);
      nextLeft = left - 1;
    } else if (nextExtra > 0) {
      moves = winningCaptures(board, color);
      nextExtra -= 1;
      if (!moves.length) return stand;
    } else {
      return stand;
    }
    if (maximizing) {
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      moves.sort((a, b) => orderScore(board, b) - orderScore(board, a));
      let best = stand;
      for (let i = 0; i < moves.length; i++) {
        if (Date.now() > deadline) { searchAborted = true; break; }
        const state = applyMove(board, moves[i].piece, moves[i].move);
        const score = quiesce(board, alpha, beta, false, deadline, nextLeft, nextExtra);
        undoMove(board, moves[i].piece, state);
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    }
    if (stand <= alpha) return stand;
    if (stand < beta) beta = stand;
    moves.sort((a, b) => orderScore(board, b) - orderScore(board, a));
    let best = stand;
    for (let i = 0; i < moves.length; i++) {
      if (Date.now() > deadline) { searchAborted = true; break; }
      const state = applyMove(board, moves[i].piece, moves[i].move);
      const score = quiesce(board, alpha, beta, true, deadline, nextLeft, nextExtra);
      undoMove(board, moves[i].piece, state);
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  function search(board, depth, alpha, beta, maximizing, deadline, qLeft, extra, quietLimit, ply) {
    if (Date.now() > deadline) {
      searchAborted = true;
      return evaluate(board);
    }
    if (depth === 0) return quiesce(board, alpha, beta, maximizing, deadline, qLeft, extra);
    const alphaOrig = alpha;
    const betaOrig = beta;
    let ttMove = null;
    if (board.hashReady) {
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
    moves.sort((a, b) => orderScore(board, b) - orderScore(board, a));
    if (ttMove) {
      for (let i = 0; i < moves.length; i++) {
        if (moveKey(moves[i]) === ttMove) {
          const bestMove = moves[i];
          moves.splice(i, 1);
          moves.unshift(bestMove);
          break;
        }
      }
    }
    const killerRow = killers[ply] || [];
    if (killerRow.length) {
      moves.sort((a, b) => {
        const ak = killerRow.indexOf(moveKey(a));
        const bk = killerRow.indexOf(moveKey(b));
        if (ak === -1 && bk === -1) return 0;
        if (ak === -1) return 1;
        if (bk === -1) return -1;
        return ak - bk;
      });
    }
    if (ttMove) {
      for (let i = 0; i < moves.length; i++) {
        if (moveKey(moves[i]) === ttMove) {
          const bestMove = moves[i];
          moves.splice(i, 1);
          moves.unshift(bestMove);
          break;
        }
      }
    }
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
      for (let i = 0; i < moves.length; i++) {
        const state = applyMove(board, moves[i].piece, moves[i].move);
        const score = search(board, depth - 1, alpha, beta, false, deadline, qLeft, extra, quietLimit, ply + 1);
        undoMove(board, moves[i].piece, state);
        if (score > best) { best = score; bestMove = moves[i]; }
        if (best > alpha) alpha = best;
        if (beta <= alpha || Date.now() > deadline) {
          if (beta <= alpha && !(moves[i].move.enPassant || findPiece(board, moves[i].move.z, moves[i].move.y, moves[i].move.x))) rememberKiller(ply, moves[i]);
          break;
        }
      }
      if (Date.now() > deadline) searchAborted = true;
      if (!searchAborted && board.hashReady && bestMove) storeTt(board, depth, best, alphaOrig, betaOrig, bestMove);
      return best;
    }
    let best = Infinity;
    for (let i = 0; i < moves.length; i++) {
      const state = applyMove(board, moves[i].piece, moves[i].move);
      const score = search(board, depth - 1, alpha, beta, true, deadline, qLeft, extra, quietLimit, ply + 1);
      undoMove(board, moves[i].piece, state);
      if (score < best) { best = score; bestMove = moves[i]; }
      if (best < beta) beta = best;
      if (beta <= alpha || Date.now() > deadline) {
        if (beta <= alpha && !(moves[i].move.enPassant || findPiece(board, moves[i].move.z, moves[i].move.y, moves[i].move.x))) rememberKiller(ply, moves[i]);
        break;
      }
    }
    if (Date.now() > deadline) searchAborted = true;
    if (!searchAborted && board.hashReady && bestMove) storeTt(board, depth, best, alphaOrig, betaOrig, bestMove);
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
    for (let i = 0; i < moves.length; i++) {
      const state = applyMove(board, moves[i].piece, moves[i].move);
      const king = getKing(board, 'white');
      moves[i].givesCheck = !!(king && attacked(board, king.z, king.y, king.x, 'white'));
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
    const ordered = moves.slice().sort((a, b) => {
      const ap = a.piece.type === 'pawn' && (a.move.z === 1 || a.move.y === 1) ? 1 : 0;
      const bp = b.piece.type === 'pawn' && (b.move.z === 1 || b.move.y === 1) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return (b.givesCheck ? 1 : 0) - (a.givesCheck ? 1 : 0);
    });
    for (let i = 0; i < ordered.length; i++) {
      if (Date.now() > deadline) return null;
      const state = applyMove(board, ordered[i].piece, ordered[i].move);
      const replies = allMoves(board, 'white');
      let forced = replies.length > 0;
      for (let r = 0; r < replies.length && forced; r++) {
        const replyState = applyMove(board, replies[r].piece, replies[r].move);
        const mate = findMate(board, allMoves(board, 'black'));
        undoMove(board, replies[r].piece, replyState);
        if (!mate) forced = false;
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
    let moves = allMoves(board, 'black');
    if (!moves.length) return null;
    const last = snapshot.lastBlack || null;
    if (level >= 5) {
      const mate = findMate(board, moves);
      if (mate) return pack(mate);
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
        const state = applyMove(board, item.piece, item.move);
        item.hang = hangValue(board, 'black');
        item.loss = bestCaptureGain(board, 'white');
        if (item.hang >= 3 && item.loss < item.hang) item.loss = item.hang;
        undoMove(board, item.piece, state);
        item.see = item.loss > 0 ? -item.loss : 0;
      });
      let bestLoss = Infinity;
      for (let i = 0; i < moves.length; i++) if (moves[i].loss < bestLoss) bestLoss = moves[i].loss;
      const safe = moves.filter((item) => item.loss === bestLoss);
      if (safe.length) moves = safe;
      moves.forEach((item) => {
        const state = applyMove(board, item.piece, item.move);
        item.score = evaluate(board) - (isReverse(item, last) ? 2 : 0);
        undoMove(board, item.piece, state);
      });
      moves.sort((a, b) => b.score - a.score);
      if (whiteLoneKing(board)) {
        const mate2 = findMateInTwo(board, moves, Date.now() + Math.min(280, Math.max(120, (timeMs || 900) - 520)));
        if (mate2) return pack(mate2);
      }
    }
    const deadline = Date.now() + Math.max(200, timeMs || 900);
    const maxDepth = level >= 10 ? 5 : level >= 8 ? 4 : level >= 7 ? 3 : 2;
    const qLeft = level >= 8 ? 3 : 2;
    const extra = level >= 5 ? 3 : 0;
    const quietLimit = 0;
    let best = moves[0];
    for (let depth = 1; depth <= maxDepth; depth++) {
      if (Date.now() > deadline) break;
      searchAborted = false;
      let depthBest = null;
      let depthScore = -Infinity;
      let finished = 0;
      let alpha = -Infinity;
      for (let i = 0; i < moves.length; i++) {
        if (Date.now() > deadline && finished) break;
        const state = applyMove(board, moves[i].piece, moves[i].move);
        const score = search(board, depth - 1, alpha, Infinity, false, deadline, qLeft, extra, quietLimit, 1);
        undoMove(board, moves[i].piece, state);
        finished++;
        const adjusted = score - (isReverse(moves[i], last) ? 2 : 0);
        if (adjusted > depthScore) { depthScore = adjusted; depthBest = moves[i]; }
        if (adjusted > alpha) alpha = adjusted;
      }
      if (!searchAborted && depthBest && finished === moves.length) best = depthBest;
      else if (depthBest && (depthScore >= 900 || finished >= Math.min(8, moves.length))) best = depthBest;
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
