'use strict';

const ORDER = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
const PROMO = new Set(['queen', 'rook', 'bishop', 'knight']);

function pawnDelta(color) {
  return color === 'white' ? 1 : -1;
}

function onBoard(z, y, x) {
  return z >= 1 && y >= 1 && x >= 1 && z <= 8 && y <= 8 && x <= 8;
}

function findPiece(board, z, y, x) {
  return board.pieces.find((p) => p.z === z && p.y === y && p.x === x) || null;
}

function getKing(board, color) {
  return board.pieces.find((p) => p.type === 'king' && p.color === color) || null;
}

function createStartBoard() {
  const pieces = [];
  ORDER.forEach((type, i) => {
    pieces.push({ type, color: 'white', z: 1, y: 1, x: 8 - i, hasMoved: false });
  });
  for (let x = 1; x <= 8; x++) {
    for (let z = 1; z <= 2; z++) {
      for (let y = 1; y <= 2; y++) {
        if (z !== 1 || y !== 1) pieces.push({ type: 'pawn', color: 'white', z, y, x, hasMoved: false });
      }
    }
  }
  ORDER.forEach((type, i) => {
    pieces.push({ type, color: 'black', z: 8, y: 8, x: 8 - i, hasMoved: false });
  });
  for (let x = 1; x <= 8; x++) {
    for (let z = 7; z <= 8; z++) {
      for (let y = 7; y <= 8; y++) {
        if (z !== 8 || y !== 8) pieces.push({ type: 'pawn', color: 'black', z, y, x, hasMoved: false });
      }
    }
  }
  return { pieces, enPassant: null, turn: 'white' };
}

function cloneBoard(board) {
  return {
    turn: board.turn,
    enPassant: board.enPassant ? { ...board.enPassant } : null,
    pieces: board.pieces.map((p) => ({ ...p }))
  };
}

function pawnCaptureCells(z, y, x, color) {
  const d = pawnDelta(color);
  return [
    [z + d, y, x - 1],
    [z + d, y, x + 1],
    [z, y + d, x - 1],
    [z, y + d, x + 1],
    [z + d, y + d, x - 1],
    [z + d, y + d, x + 1],
    [z + d, y + d, x]
  ];
}

function getRawMoves(board, piece) {
  const res = [];
  const { z, y, x, type, color, hasMoved } = piece;
  const push = (nz, ny, nx) => {
    if (!onBoard(nz, ny, nx)) return false;
    const target = findPiece(board, nz, ny, nx);
    if (!target) {
      res.push({ z: nz, y: ny, x: nx });
      return true;
    }
    if (target.color !== color) {
      res.push({ z: nz, y: ny, x: nx });
      return false;
    }
    return false;
  };
  const ray = (dz, dy, dx) => {
    let nz = z;
    let ny = y;
    let nx = x;
    while (true) {
      nz += dz;
      ny += dy;
      nx += dx;
      if (!push(nz, ny, nx)) break;
    }
  };

  if (type === 'rook' || type === 'queen') {
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((d) => ray(...d));
  }
  if (type === 'bishop' || type === 'queen') {
    [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]].forEach((d) => ray(...d));
  }
  if (type === 'bishop' || type === 'queen') {
    [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]].forEach((d) => ray(...d));
  }
  if (type === 'king') {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dz || dy || dx) push(z + dz, y + dy, x + dx);
        }
      }
    }
  }
  if (type === 'knight') {
    const off = [[2, 1, 0], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [0, 1, 2]];
    off.forEach(([a, b, c]) => {
      [[a, b, c], [-a, b, c], [a, -b, c], [a, b, -c], [-a, -b, c], [-a, b, -c], [a, -b, -c], [-a, -b, -c]].forEach(([dz, dy, dx]) => {
        push(z + dz, y + dy, x + dx);
      });
    });
  }
  if (type === 'pawn') {
    const dz = pawnDelta(color);
    const dy = dz;
    if (!findPiece(board, z + dz, y, x)) {
      push(z + dz, y, x);
      if (!hasMoved && !findPiece(board, z + dz * 2, y, x)) push(z + dz * 2, y, x);
    }
    if (!findPiece(board, z, y + dy, x)) {
      push(z, y + dy, x);
      if (!hasMoved && !findPiece(board, z, y + dy * 2, x)) push(z, y + dy * 2, x);
    }
    if (!findPiece(board, z + dz, y + dy, x)) {
      push(z + dz, y + dy, x);
      if (!hasMoved && !findPiece(board, z + dz * 2, y + dy * 2, x)) push(z + dz * 2, y + dy * 2, x);
    }
    pawnCaptureCells(z, y, x, color).forEach(([nz, ny, nx]) => {
      const target = findPiece(board, nz, ny, nx);
      if (target && target.color !== color) push(nz, ny, nx);
    });
    if (board.enPassant) {
      pawnCaptureCells(z, y, x, color).forEach(([nz, ny, nx]) => {
        if (board.enPassant.z === nz && board.enPassant.y === ny && board.enPassant.x === nx && !findPiece(board, nz, ny, nx)) {
          res.push({ z: nz, y: ny, x: nx, enPassant: true });
        }
      });
    }
  }
  return res;
}

function isSquareAttacked(board, z, y, x, color) {
  return board.pieces.some((p) => p.color !== color && getRawMoves(board, p).some((m) => m.z === z && m.y === y && m.x === x));
}

function getValidMoves(board, piece) {
  const valid = [];
  for (const move of getRawMoves(board, piece)) {
    const next = cloneBoard(board);
    applyRaw(next, piece, move, null);
    const king = getKing(next, piece.color);
    if (!king || !isSquareAttacked(next, king.z, king.y, king.x, piece.color)) valid.push(move);
  }
  return valid;
}

function getCastlingMoves(board, king) {
  if (king.hasMoved) return [];
  const startZ = king.color === 'white' ? 1 : 8;
  const startY = king.color === 'white' ? 1 : 8;
  if (king.z !== startZ || king.y !== startY || king.x !== 4) return [];
  const moves = [];
  const rookA = findPiece(board, startZ, startY, 8);
  if (rookA && !rookA.hasMoved && rookA.type === 'rook' && rookA.color === king.color) {
    let clear = true;
    for (let cx = 5; cx <= 7; cx++) if (findPiece(board, startZ, startY, cx)) clear = false;
    if (clear && !isSquareAttacked(board, startZ, startY, 4, king.color) && !isSquareAttacked(board, startZ, startY, 5, king.color) && !isSquareAttacked(board, startZ, startY, 6, king.color)) {
      moves.push({ z: startZ, y: startY, x: 6, castling: true, rookFromX: 8, rookTargetX: 5 });
    }
  }
  const rookH = findPiece(board, startZ, startY, 1);
  if (rookH && !rookH.hasMoved && rookH.type === 'rook' && rookH.color === king.color) {
    let clear = true;
    for (let cx = 2; cx <= 3; cx++) if (findPiece(board, startZ, startY, cx)) clear = false;
    if (clear && !isSquareAttacked(board, startZ, startY, 4, king.color) && !isSquareAttacked(board, startZ, startY, 3, king.color) && !isSquareAttacked(board, startZ, startY, 2, king.color)) {
      moves.push({ z: startZ, y: startY, x: 2, castling: true, rookFromX: 1, rookTargetX: 3 });
    }
  }
  return moves;
}

function getAllMoves(board, piece) {
  return piece.type === 'king' ? getValidMoves(board, piece).concat(getCastlingMoves(board, piece)) : getValidMoves(board, piece);
}

function needsPromotion(piece, z, y) {
  if (!piece || piece.type !== 'pawn') return false;
  if (piece.color === 'white') return z === 8 || y === 8;
  return z === 1 || y === 1;
}

function applyRaw(board, pieceRef, move, promotedTo) {
  const piece = findPiece(board, pieceRef.z, pieceRef.y, pieceRef.x);
  if (!piece) return false;
  const fromZ = piece.z;
  const fromY = piece.y;
  const fromX = piece.x;
  if (move.enPassant && board.enPassant) {
    board.pieces = board.pieces.filter((p) => !(p.z === board.enPassant.victimZ && p.y === board.enPassant.victimY && p.x === board.enPassant.victimX));
  } else {
    board.pieces = board.pieces.filter((p) => !(p !== piece && p.z === move.z && p.y === move.y && p.x === move.x));
  }
  piece.z = move.z;
  piece.y = move.y;
  piece.x = move.x;
  piece.hasMoved = true;
  if (move.castling) {
    const rook = findPiece(board, fromZ, fromY, move.rookFromX);
    if (rook) {
      rook.x = move.rookTargetX;
      rook.hasMoved = true;
    }
  }
  if (needsPromotion(piece, piece.z, piece.y)) {
    piece.type = PROMO.has(promotedTo) ? promotedTo : 'queen';
  }
  const doubled = piece.type === 'pawn' && (Math.abs(piece.z - fromZ) === 2 || Math.abs(piece.y - fromY) === 2);
  if (doubled) {
    board.enPassant = {
      z: (fromZ + piece.z) / 2,
      y: (fromY + piece.y) / 2,
      x: (fromX + piece.x) / 2,
      victimZ: piece.z,
      victimY: piece.y,
      victimX: piece.x
    };
  } else {
    board.enPassant = null;
  }
  board.turn = board.turn === 'white' ? 'black' : 'white';
  return true;
}

function sameMove(a, b) {
  return a.z === b.z && a.y === b.y && a.x === b.x && !!a.castling === !!b.castling && !!a.enPassant === !!b.enPassant;
}

function applyClientMove(board, payload) {
  if (!payload || !payload.from || !payload.to) return { ok: false, error: 'bad_move' };
  const from = payload.from;
  const to = payload.to;
  const piece = findPiece(board, from.z, from.y, from.x);
  if (!piece) return { ok: false, error: 'no_piece' };
  if (piece.color !== board.turn) return { ok: false, error: 'wrong_side' };
  const legal = getAllMoves(board, piece).find((m) => m.z === to.z && m.y === to.y && m.x === to.x);
  if (!legal) return { ok: false, error: 'illegal' };
  let promotedTo = null;
  if (needsPromotion(piece, to.z, to.y)) {
    promotedTo = PROMO.has(payload.promotedTo) ? payload.promotedTo : null;
    if (!promotedTo) return { ok: false, error: 'need_promotion' };
  }
  applyRaw(board, piece, legal, promotedTo);
  return { ok: true, move: legal, promotedTo };
}

function hasAnyMove(board, color) {
  return board.pieces.filter((p) => p.color === color).some((p) => getAllMoves(board, p).length > 0);
}

function isCheckmate(board, color) {
  const king = getKing(board, color);
  if (!king || !isSquareAttacked(board, king.z, king.y, king.x, color)) return false;
  return !hasAnyMove(board, color);
}

function isStalemate(board, color) {
  const king = getKing(board, color);
  if (!king || isSquareAttacked(board, king.z, king.y, king.x, color)) return false;
  return !hasAnyMove(board, color);
}

function positionKey(board) {
  const parts = board.pieces.map((p) => (p.color === 'black' ? 'b' : 'w') + p.type + p.z + p.y + p.x + (p.hasMoved ? '1' : '0'));
  parts.sort();
  const ep = board.enPassant ? (board.enPassant.z + '' + board.enPassant.y + '' + board.enPassant.x) : '-';
  return (board.turn || '') + '|' + parts.join('.') + '|' + ep;
}

function positionResult(board) {
  const side = board.turn;
  if (isCheckmate(board, side)) return side === 'white' ? 'black' : 'white';
  if (isStalemate(board, side)) return 'draw';
  return null;
}

module.exports = {
  createStartBoard,
  applyClientMove,
  positionResult,
  positionKey,
  cloneBoard
};
