/* Задачи Бездны: мат в 1 / в 2 / в 3. Проверено puzzle-search.py 13–14.12.2026. */
let puzzleMode = false;
let puzzleCurrent = null;
let puzzleWhiteMoves = 0;
let puzzleBusy = false;
const PUZZLE_SOLVED_KEY = 'bezdna_puzzles_v1';

const BEZDNA_PUZZLES = [
  { id: 'm1-q', n: 1, group: 'm1', title: 'Мат в 1 ход. Ферзь', hint: 'Ферзь идёт на 7b7. Белый король на 6c6 держит эту клетку.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }] },
  { id: 'm1-q2', n: 1, group: 'm1', title: 'Мат в 1 ход. Ферзь, другой угол', hint: 'Зеркало: ферзь на 2g2.', key: '6g6 → 2g2',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 3, y: 3, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }] },
  { id: 'm1-r', n: 1, group: 'm1', title: 'Мат в 1 ход. Ладья', hint: 'Ладья на 8h8. Слон и король режут уходы.', key: '8h6 → 8h8',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 8, x: 7 }, { t: 'bishop', c: 'white', z: 7, y: 6, x: 7 }, { t: 'rook', c: 'white', z: 8, y: 6, x: 1 }] },
  { id: 'm1-r2', n: 1, group: 'm1', title: 'Мат в 1 ход. Ладья, другой угол', hint: 'Ладья на 1a1.', key: '1a3 → 1a1',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 3, y: 1, x: 2 }, { t: 'bishop', c: 'white', z: 2, y: 3, x: 2 }, { t: 'rook', c: 'white', z: 1, y: 3, x: 8 }] },
  { id: 'm1-b', n: 1, group: 'm1', title: 'Мат в 1 ход. Слон', hint: 'Слон на 7a7. Ладья режет этаж.', key: '1g1 → 7a7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 8, x: 7 }, { t: 'rook', c: 'white', z: 8, y: 7, x: 1 }, { t: 'bishop', c: 'white', z: 1, y: 1, x: 2 }] },
  { id: 'm1-b2', n: 1, group: 'm1', title: 'Мат в 1 ход. Слон, другой угол', hint: 'Слон на 2h2.', key: '8b8 → 2h2',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 3, y: 1, x: 2 }, { t: 'rook', c: 'white', z: 1, y: 2, x: 8 }, { t: 'bishop', c: 'white', z: 8, y: 8, x: 7 }] },

  { id: 'm2-8a8', n: 2, group: 'm2', title: 'Мат в 2 хода. Угол 8a8', hint: 'Сначала король на 6c6. Потом ферзь на 7b7, что бы ни ответил чёрный.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }] },
  { id: 'm2-1h1', n: 2, group: 'm2', title: 'Мат в 2 хода. Угол 1h1', hint: 'Король на 3f3, затем ферзь на 2g2.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }] },
  { id: 'm2-8h8', n: 2, group: 'm2', title: 'Мат в 2 хода. Угол 8h8', hint: 'Король на 6f6, затем ферзь на 7g7.', key: '5f5 → 6f6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 5, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }] },
  { id: 'm2-1a1', n: 2, group: 'm2', title: 'Мат в 2 хода. Угол 1a1', hint: 'Король на 3c3, затем ферзь на 2b2.', key: '4c4 → 3c3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 8 }, { t: 'king', c: 'white', z: 4, y: 4, x: 6 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 7 }] },
  { id: 'm2-8a1', n: 2, group: 'm2', title: 'Мат в 2 хода. Угол 8a1', hint: 'Король на 6c3, затем ферзь на 7b2.', key: '5c4 → 6c3',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 1, x: 8 }, { t: 'king', c: 'white', z: 5, y: 4, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 6, x: 7 }] },
  { id: 'm2-1h8', n: 2, group: 'm2', title: 'Мат в 2 хода. Угол 1h8', hint: 'Король на 3f6, затем ферзь на 2g7.', key: '4f5 → 3f6',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 8, x: 1 }, { t: 'king', c: 'white', z: 4, y: 5, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 3, x: 2 }] },

  { id: 'm3-2q-r', n: 3, group: 'm3', title: 'Мат в 3 хода. Два ферзя и ладья', hint: 'Ферзь с 8h2 на 8b8. Дальше мат в два, что бы ни ответил чёрный.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }] },
  { id: 'm3-2q-r2', n: 3, group: 'm3', title: 'Мат в 3 хода. Два ферзя и ладья (2)', hint: 'Ферзь с 8h2 на 8b8.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 2, y: 2, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 7, y: 5, x: 1 }] },
  { id: 'm3-2q-r3', n: 3, group: 'm3', title: 'Мат в 3 хода. Ферзь на 8a8', hint: 'Ферзь с 1h1 на 8a8.', key: '1h1 → 8a8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 1, y: 1, x: 1 }, { t: 'queen', c: 'white', z: 1, y: 8, x: 1 }, { t: 'rook', c: 'white', z: 6, y: 4, x: 8 }] },
  { id: 'm3-2q-b', n: 3, group: 'm3', title: 'Мат в 3 хода. Два ферзя и слон', hint: 'Ферзь с 8h2 на 8b8. Слон режет поля.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'bishop', c: 'white', z: 8, y: 4, x: 1 }] },
  { id: 'm3-2q-n', n: 3, group: 'm3', title: 'Мат в 3 хода. Два ферзя и конь', hint: 'Ферзь с 8h2 на 8b8. Конь в поддержке.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'knight', c: 'white', z: 7, y: 5, x: 3 }] },
  { id: 'm3-2q-r-8h8', n: 3, group: 'm3', title: 'Мат в 3 хода. Угол 8h8', hint: 'Зеркало: ферзь с 8a2 на 8g8.', key: '8a2 → 8g8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 6, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 8 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 8 }] }
];

function getPuzzleSolved() {
  try {
    return JSON.parse(localStorage.getItem(PUZZLE_SOLVED_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

function markPuzzleSolved(id) {
  const prev = getPuzzleSolved();
  if (prev.includes(id)) return;
  prev.push(id);
  try { localStorage.setItem(PUZZLE_SOLVED_KEY, JSON.stringify(prev)); } catch (e) {}
}

function renderPuzzleList() {
  const solved = getPuzzleSolved();
  const el = document.getElementById('rules-progress');
  if (el) el.textContent = `Решено: ${solved.length}/${BEZDNA_PUZZLES.length}`;
  ['m1', 'm2', 'm3'].forEach((group) => {
    const box = document.getElementById('puzzle-grid-' + group);
    if (!box) return;
    box.innerHTML = '';
    BEZDNA_PUZZLES.filter((p) => p.group === group).forEach((p) => {
      const done = solved.includes(p.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-card';
      const movesRu = p.n === 1 ? 'Один ход белых.' : (p.n === 2 ? 'Два хода белых.' : 'Три хода белых.');
      btn.innerHTML = `<b>${done ? '✓ ' : ''}${p.title}</b><div class="puzzle-meta">${p.pieces.length} фигуры. ${movesRu}</div>`;
      btn.onclick = () => startPuzzle(p.id);
      box.appendChild(btn);
    });
  });
}

function puzzleClearBoard() {
  if (typeof pieces === 'undefined' || !scene) return;
  pieces.forEach((p) => scene.remove(p));
  pieces = [];
  if (typeof clearHL === 'function') clearHL();
  selected = null;
}

function puzzlePlace(puz) {
  puzzleClearBoard();
  puz.pieces.forEach((d) => {
    const p = createPiece(d.t, d.c, d.z, d.y, d.x);
    p.userData.hasMoved = true;
    scene.add(p);
    pieces.push(p);
  });
}

function puzzleAimCamera() {
  if (!camera || !controls) return;
  camera.position.set(13, 11, 13);
  controls.target.set(0, 0, 0);
  controls.enabled = true;
  controls.update();
}

function startPuzzle(id) {
  const puz = BEZDNA_PUZZLES.find((p) => p.id === id);
  if (!puz) return;
  if (typeof forceSkipIntro === 'function') forceSkipIntro();
  if (typeof endSpaceIntro === 'function') endSpaceIntro(false, true);
  if (typeof dismissDemoFirstTip === 'function') dismissDemoFirstTip();
  if (typeof completeQuickOnboarding === 'function') {
    try { completeQuickOnboarding(); } catch (e) {}
  }
  puzzleMode = true;
  puzzleCurrent = puz;
  puzzleWhiteMoves = 0;
  puzzleBusy = false;
  gameMode = 'pvp';
  gameEnded = false;
  turn = 'white';
  moveHistory = [];
  moveNumber = 1;
  const hist = document.getElementById('history-list');
  if (hist) hist.innerHTML = '';
  const modal = document.getElementById('result-modal');
  if (modal) modal.style.display = 'none';
  puzzlePlace(puz);
  showPage('game');
  closeMainMenu();
  puzzleAimCamera();
  const hud = document.getElementById('puzzle-hud');
  if (hud) {
    hud.classList.add('open');
    document.getElementById('puzzle-hud-title').textContent = puz.title;
    document.getElementById('puzzle-hud-hint').textContent = 'Белые ходят. ' + puz.hint;
  }
  const info = document.getElementById('info');
  if (info) info.textContent = puz.title;
  if (typeof updateTurnDisplay === 'function') updateTurnDisplay();
  if (typeof updateThreatHighlights === 'function') updateThreatHighlights();
}

function resetCurrentPuzzle() {
  if (puzzleCurrent) startPuzzle(puzzleCurrent.id);
}

function exitPuzzle() {
  puzzleMode = false;
  puzzleCurrent = null;
  puzzleBusy = false;
  gameEnded = false;
  const hud = document.getElementById('puzzle-hud');
  if (hud) hud.classList.remove('open');
  puzzleClearBoard();
  if (typeof setupPieces === 'function') setupPieces();
  turn = 'white';
  gameMode = 'ai';
  if (typeof setPlayCameraBehindWhite === 'function') setPlayCameraBehindWhite();
  showPage('rules');
}

function puzzleWin() {
  gameEnded = true;
  if (puzzleCurrent) markPuzzleSolved(puzzleCurrent.id);
  const hint = document.getElementById('puzzle-hud-hint');
  if (hint) hint.textContent = 'Мат. Задача решена.';
  const info = document.getElementById('info');
  if (info) info.textContent = '🏆 МАТ. Задача решена.';
}

function puzzleFail(msg) {
  gameEnded = true;
  const hint = document.getElementById('puzzle-hud-hint');
  if (hint) hint.textContent = msg || 'Это не мат в срок. Нажми «Сначала».';
}

function puzzleOnMate() {
  const mover = turn === 'white' ? 'black' : 'white';
  if (mover === 'white') puzzleWhiteMoves++;
  gameEnded = true;
  if (turn === 'black' && puzzleCurrent && puzzleWhiteMoves <= puzzleCurrent.n) puzzleWin();
  else puzzleFail('Мат есть, но не в заданное число ходов.');
}

function puzzleOnStalemate() {
  gameEnded = true;
  puzzleFail('Пат. Это ничья, не мат. Нажми «Сначала».');
}

function puzzleAfterMove() {
  if (!puzzleMode || gameEnded || puzzleBusy) return;
  const mover = turn === 'white' ? 'black' : 'white';
  if (mover === 'white') puzzleWhiteMoves++;
  if (puzzleCurrent && puzzleWhiteMoves > puzzleCurrent.n) {
    puzzleFail('Ходы кончились, мата нет.');
    return;
  }
  if (turn === 'black' && !gameEnded) {
    puzzleBusy = true;
    setTimeout(() => {
      puzzleBusy = false;
      puzzlePlayBlack();
    }, 380);
  }
}

function puzzlePlayBlack() {
  if (!puzzleMode || gameEnded || turn !== 'black') return;
  const opts = [];
  pieces.filter((p) => p.userData.color === 'black').forEach((p) => {
    getAllMoves(p).forEach((m) => opts.push({ piece: p, move: m }));
  });
  if (!opts.length) {
    puzzleFail('У чёрных нет хода.');
    return;
  }
  makeMove(opts[0].piece, opts[0].move);
}

window.startPuzzle = startPuzzle;
window.resetCurrentPuzzle = resetCurrentPuzzle;
window.exitPuzzle = exitPuzzle;
window.renderPuzzleList = renderPuzzleList;
window.puzzleOnMate = puzzleOnMate;
window.puzzleOnStalemate = puzzleOnStalemate;
window.puzzleAfterMove = puzzleAfterMove;
window.BEZDNA_PUZZLES = BEZDNA_PUZZLES;
