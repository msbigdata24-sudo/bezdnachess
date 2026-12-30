/* Задачи Бездны: мат в 1 / в 2 / в 3. Проверено puzzle-search.py 13–14.12.2026.
   Плюс расстановка своей задачи из «ящика» (puzzleSetupMode). */
let puzzleMode = false;
let puzzleSetupMode = false;
let puzzleCurrent = null;
let puzzleWhiteMoves = 0;
let puzzleBusy = false;
let puzzleSetupSelected = null; // { type, color } | null
let puzzleSetupCells = null;
let puzzleSetupPreview = null; // { z, y, x } | null — жёлтый шарик
let puzzleSetupPreviewMesh = null;
let puzzleSetupLastTap = { t: 0, z: 0, y: 0, x: 0 };
const PUZZLE_SETUP_DOUBLE_MS = 420;
const PUZZLE_SOLVED_KEY = 'bezdna_puzzles_v1';
const PUZZLE_TYPE_NAMES = {
  king: 'король', queen: 'ферзь', rook: 'ладья',
  bishop: 'слон', knight: 'конь', pawn: 'пешка'
};

function puzzleSay(s) {
  if (s == null) return s;
  const str = String(s);
  if (window.bezdnaLang !== 'en') return str;
  if (typeof t === 'function') {
    const tr = t(str);
    if (tr !== str) return tr;
  }
  return puzzlePatternEn(str) || str;
}

function puzzlePatternEn(s) {
  let m = s.match(/^Мат в ([123]) ход(а)?\. (.+)$/);
  if (m) {
    const tail = {
      'Ферзь': 'Queen',
      'Ферзь, другой угол': 'Queen, other corner',
      'Ладья': 'Rook',
      'Ладья, другой угол': 'Rook, other corner',
      'Слон': 'Bishop',
      'Слон, другой угол': 'Bishop, other corner',
      'Угол 8a8': 'Corner 8a8',
      'Угол 1h1': 'Corner 1h1',
      'Угол 8h8': 'Corner 8h8',
      'Угол 1a1': 'Corner 1a1',
      'Угол 8a1': 'Corner 8a1',
      'Угол 1h8': 'Corner 1h8',
      'Два ферзя и ладья': 'Two queens and a rook',
      'Два ферзя и ладья (2)': 'Two queens and a rook (2)',
      'Ферзь на 8a8': 'Queen on 8a8',
      'Два ферзя и слон': 'Two queens and a bishop',
      'Два ферзя и конь': 'Two queens and a knight',
      'Ладья, у чёрных конь': 'Rook, Black has a knight',
      'Ферзь, у чёрных ладья': 'Queen, Black has a rook',
      'Слон, у чёрных пешка': 'Bishop, Black has a pawn',
      'Два ферзя': 'Two queens',
      'Ферзь, у чёрных пешка': 'Queen, Black has a pawn',
      'Зеркало, у чёрных пешка': 'Mirror, Black has a pawn'
    };
    return 'Mate in ' + m[1] + '. ' + (tail[m[3]] || m[3]);
  }
  m = s.match(/^Сложный мат в ([123])\. У чёрных (.+) \((\d+)\)$/);
  if (m) {
    const extra = {
      'пешка': 'a pawn',
      'конь': 'a knight',
      'слон': 'a bishop',
      'ладья': 'a rook',
      'пешка и пешка': 'a pawn and a pawn',
      'пешка и конь': 'a pawn and a knight'
    };
    return 'Hard mate in ' + m[1] + '. Black has ' + (extra[m[2]] || m[2]) + ' (' + m[3] + ')';
  }
  m = s.match(/^Сложный мат в 3\. Два ферзя и ладья \((\d+)\)$/);
  if (m) return 'Hard mate in 3. Two queens and a rook (' + m[1] + ')';
  m = s.match(/^Ключ (.+)\. Помех у чёрных: (\d+)\.$/);
  if (m) return 'Key ' + m[1] + '. Black has ' + m[2] + ' extra piece' + (m[2] === '1' ? '' : 's') + '.';
  m = s.match(/^Сначала (.+)\. Ответов у чёрных до (\d+)\.$/);
  if (m) return 'First ' + m[1] + '. Black has up to ' + m[2] + ' replies.';
  m = s.match(/^Ключ (.+)\. Дальше мат в два\.$/);
  if (m) return 'Key ' + m[1] + '. Then mate in two.';
  m = s.match(/^Нужен мат за ([123]) ход\(а\) белых\. $/);
  if (m) return 'Mate is needed in ' + m[1] + ' White move' + (m[1] === '1' ? '' : 's') + '. ';
  m = s.match(/^Своя задача \((.+)\)$/);
  if (m) {
    const n = m[1].match(/^мат в ([123])$/);
    return 'Your own puzzle (' + (n ? ('mate in ' + n[1]) : puzzleSay(m[1])) + ')';
  }
  return '';
}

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
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 6, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 8 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 8 }] },

  /* Серия 4 (14.12.2026): помехи у чёрных, два ферзя, мат в 2 с пешкой. Проверено puzzle-search.py. */
  { id: 'x1-r-bn', n: 1, group: 'x4', title: 'Мат в 1 ход. Ладья, у чёрных конь', hint: 'Ладья на 8h8. Чёрный конь на 3f3 не спасает.', key: '8h6 → 8h8',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 8, x: 7 }, { t: 'bishop', c: 'white', z: 7, y: 6, x: 7 }, { t: 'rook', c: 'white', z: 8, y: 6, x: 1 }, { t: 'knight', c: 'black', z: 3, y: 3, x: 3 }] },
  { id: 'x1-q-br', n: 1, group: 'x4', title: 'Мат в 1 ход. Ферзь, у чёрных ладья', hint: 'Ферзь на 7b7. Ладья чёрных на 5a5 далеко.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'rook', c: 'black', z: 5, y: 5, x: 8 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }] },
  { id: 'x1-b-bp', n: 1, group: 'x4', title: 'Мат в 1 ход. Слон, у чёрных пешка', hint: 'Слон на 7a7. Пешка на 4e4 не держит.', key: '1g1 → 7a7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 8, x: 7 }, { t: 'rook', c: 'white', z: 8, y: 7, x: 1 }, { t: 'bishop', c: 'white', z: 1, y: 1, x: 2 }, { t: 'pawn', c: 'black', z: 4, y: 4, x: 4 }] },
  { id: 'x1-2q', n: 1, group: 'x4', title: 'Мат в 1 ход. Два ферзя', hint: 'Два ферзя, но мат один: 3b3 на 7b7.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 1, y: 1, x: 1 }] },
  { id: 'x2-q-bp', n: 2, group: 'x4', title: 'Мат в 2 хода. Ферзь, у чёрных пешка', hint: 'Сначала король на 6c6. Пешка на 2b2 ходит, но мат всё равно.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 7 }] },
  { id: 'x2-q-bp2', n: 2, group: 'x4', title: 'Мат в 2 хода. Зеркало, у чёрных пешка', hint: 'Король на 3f3, затем ферзь на 2g2. Пешка на 8g7.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 8, y: 7, x: 2 }] },

  /* Сложные 36 (15.12.2026): h1/h2/h3. Проверено gen-hard-36.py + puzzle-search.py. */
  { id: 'h1-01', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных пешка (01)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 2 }] },
  { id: 'h1-02', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных пешка (02)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 3, y: 4, x: 5 }] },
  { id: 'h1-03', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных пешка (03)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 4, y: 2, x: 6 }] },
  { id: 'h1-04', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных пешка (04)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 2, y: 5, x: 3 }] },
  { id: 'h1-05', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных пешка (05)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 1, y: 3, x: 4 }] },
  { id: 'h1-06', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных конь (06)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'knight', c: 'black', z: 3, y: 3, x: 3 }] },
  { id: 'h1-07', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных конь (07)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'knight', c: 'black', z: 4, y: 5, x: 2 }] },
  { id: 'h1-08', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных конь (08)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'knight', c: 'black', z: 2, y: 4, x: 4 }] },
  { id: 'h1-09', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных слон (09)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'bishop', c: 'black', z: 3, y: 5, x: 5 }] },
  { id: 'h1-10', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных слон (10)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'bishop', c: 'black', z: 2, y: 2, x: 5 }] },
  { id: 'h1-11', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных ладья (11)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'rook', c: 'black', z: 1, y: 4, x: 4 }] },
  { id: 'h1-12', n: 1, group: 'h1', title: 'Сложный мат в 1. У чёрных ладья (12)', hint: 'Ключ 3b3 → 7b7. Помех у чёрных: 1.', key: '3b3 → 7b7',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 6, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'rook', c: 'black', z: 4, y: 1, x: 5 }] },
  { id: 'h2-01', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (01)', hint: 'Сначала 5c5 → 6c6. Ответов у чёрных до 8.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 2 }] },
  { id: 'h2-02', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (02)', hint: 'Сначала 5c5 → 6c6. Ответов у чёрных до 8.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 4, y: 2, x: 6 }] },
  { id: 'h2-03', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (03)', hint: 'Сначала 5c5 → 6c6. Ответов у чёрных до 6.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 1, y: 3, x: 4 }] },
  { id: 'h2-04', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка и пешка (04)', hint: 'Сначала 5c5 → 6c6. Ответов у чёрных до 11.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 2 }, { t: 'pawn', c: 'black', z: 3, y: 4, x: 5 }] },
  { id: 'h2-05', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка и пешка (05)', hint: 'Сначала 5c5 → 6c6. Ответов у чёрных до 11.', key: '5c5 → 6c6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 5, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'pawn', c: 'black', z: 4, y: 2, x: 6 }, { t: 'pawn', c: 'black', z: 2, y: 5, x: 3 }] },
  { id: 'h2-06', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (06)', hint: 'Сначала 4f4 → 3f3. Ответов у чёрных до 9.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 2 }] },
  { id: 'h2-07', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (07)', hint: 'Сначала 4f4 → 3f3. Ответов у чёрных до 8.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 4, y: 2, x: 6 }] },
  { id: 'h2-08', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (08)', hint: 'Сначала 4f4 → 3f3. Ответов у чёрных до 6.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 1, y: 3, x: 4 }] },
  { id: 'h2-09', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка и пешка (09)', hint: 'Сначала 4f4 → 3f3. Ответов у чёрных до 12.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 2 }, { t: 'pawn', c: 'black', z: 3, y: 4, x: 5 }] },
  { id: 'h2-10', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка и пешка (10)', hint: 'Сначала 4f4 → 3f3. Ответов у чёрных до 11.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 4, y: 2, x: 6 }, { t: 'pawn', c: 'black', z: 2, y: 5, x: 3 }] },
  { id: 'h2-11', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка и конь (11)', hint: 'Сначала 4f4 → 3f3. Ответов у чёрных до 6.', key: '4f4 → 3f3',
    pieces: [{ t: 'king', c: 'black', z: 1, y: 1, x: 1 }, { t: 'king', c: 'white', z: 4, y: 4, x: 3 }, { t: 'queen', c: 'white', z: 6, y: 6, x: 2 }, { t: 'pawn', c: 'black', z: 1, y: 3, x: 4 }, { t: 'knight', c: 'black', z: 3, y: 3, x: 3 }] },
  { id: 'h2-12', n: 2, group: 'h2', title: 'Сложный мат в 2. У чёрных пешка (12)', hint: 'Сначала 5f5 → 6f6. Ответов у чёрных до 8.', key: '5f5 → 6f6',
    pieces: [{ t: 'king', c: 'black', z: 8, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 5, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }, { t: 'pawn', c: 'black', z: 2, y: 2, x: 2 }] },
  { id: 'h3-01', n: 3, group: 'h3', title: 'Сложный мат в 3. Два ферзя и ладья (01)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }] },
  { id: 'h3-02', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных пешка (02)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'pawn', c: 'black', z: 1, y: 1, x: 4 }] },
  { id: 'h3-03', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных пешка (03)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'pawn', c: 'black', z: 2, y: 1, x: 3 }] },
  { id: 'h3-04', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных конь (04)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'knight', c: 'black', z: 1, y: 3, x: 5 }] },
  { id: 'h3-05', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных слон (05)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'bishop', c: 'black', z: 1, y: 4, x: 2 }] },
  { id: 'h3-06', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных ладья (06)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'rook', c: 'black', z: 2, y: 1, x: 5 }] },
  { id: 'h3-07', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных пешка (07)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'pawn', c: 'black', z: 1, y: 2, x: 6 }] },
  { id: 'h3-08', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных пешка (08)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'pawn', c: 'black', z: 3, y: 1, x: 2 }] },
  { id: 'h3-09', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных конь (09)', hint: 'Ключ 8h2 → 8b8. Дальше мат в два.', key: '8h2 → 8b8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 8 }, { t: 'king', c: 'white', z: 5, y: 6, x: 6 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 7 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 1 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 1 }, { t: 'knight', c: 'black', z: 2, y: 3, x: 1 }] },
  { id: 'h3-10', n: 3, group: 'h3', title: 'Сложный мат в 3. Два ферзя и ладья (10)', hint: 'Ключ 8a2 → 8g8. Дальше мат в два.', key: '8a2 → 8g8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 6, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 8 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 8 }] },
  { id: 'h3-11', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных пешка (11)', hint: 'Ключ 8a2 → 8g8. Дальше мат в два.', key: '8a2 → 8g8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 6, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 8 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 8 }, { t: 'pawn', c: 'black', z: 1, y: 1, x: 5 }] },
  { id: 'h3-12', n: 3, group: 'h3', title: 'Сложный мат в 3. У чёрных пешка (12)', hint: 'Ключ 8a2 → 8g8. Дальше мат в два.', key: '8a2 → 8g8',
    pieces: [{ t: 'king', c: 'black', z: 7, y: 8, x: 1 }, { t: 'king', c: 'white', z: 5, y: 6, x: 3 }, { t: 'queen', c: 'white', z: 3, y: 3, x: 2 }, { t: 'queen', c: 'white', z: 8, y: 2, x: 8 }, { t: 'rook', c: 'white', z: 8, y: 4, x: 8 }, { t: 'pawn', c: 'black', z: 2, y: 1, x: 6 }] },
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
  if (el) el.textContent = (window.bezdnaLang === 'en' ? 'Solved: ' : 'Решено: ') + `${solved.length}/${BEZDNA_PUZZLES.length}`;
  ['m1', 'm2', 'm3', 'x4', 'h1', 'h2', 'h3'].forEach((group) => {
    const box = document.getElementById('puzzle-grid-' + group);
    if (!box) return;
    box.innerHTML = '';
    BEZDNA_PUZZLES.filter((p) => p.group === group).forEach((p) => {
      const done = solved.includes(p.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-card';
      const movesRu = p.n === 1 ? 'Один ход белых.' : (p.n === 2 ? 'Два хода белых.' : 'Три хода белых.');
      const meta = window.bezdnaLang === 'en'
        ? `${p.pieces.length} pieces. ${puzzleSay(movesRu)}`
        : `${p.pieces.length} фигуры. ${movesRu}`;
      btn.innerHTML = `<b>${done ? '✓ ' : ''}${puzzleSay(p.title)}</b><div class="puzzle-meta">${meta}</div>`;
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

function puzzlePrepCommon() {
  if (typeof forceSkipIntro === 'function') forceSkipIntro();
  if (typeof endSpaceIntro === 'function') endSpaceIntro(false, true);
  if (typeof dismissDemoFirstTip === 'function') dismissDemoFirstTip();
  if (typeof completeQuickOnboarding === 'function') {
    try { completeQuickOnboarding(); } catch (e) {}
  }
  moveHistory = [];
  moveNumber = 1;
  const hist = document.getElementById('history-list');
  if (hist) hist.innerHTML = '';
  const modal = document.getElementById('result-modal');
  if (modal) modal.style.display = 'none';
}

function beginSolvePuzzle(puz) {
  puzzleSetupMode = false;
  puzzleSetupSelected = null;
  clearPuzzleSetupPreview();
  removePuzzleSetupCells();
  const bank = document.getElementById('puzzle-bank');
  if (bank) bank.classList.remove('open');
  updateSetupBankButtons();

  puzzleMode = true;
  puzzleCurrent = puz;
  puzzleWhiteMoves = 0;
  puzzleBusy = false;
  gameMode = 'pvp';
  gameEnded = false;
  turn = 'white';
  puzzlePlace(puz);
  showPage('game');
  closeMainMenu();
  puzzleAimCamera();
  const hud = document.getElementById('puzzle-hud');
  if (hud) {
    hud.classList.add('open');
    document.getElementById('puzzle-hud-title').textContent = puzzleSay(puz.title);
    const lim = (puz.n > 0)
      ? ('Нужен мат за ' + puz.n + ' ход(а) белых. ')
      : 'Лимита ходов нет. ';
    document.getElementById('puzzle-hud-hint').textContent = puzzleSay(lim) + puzzleSay(puz.hint || 'Белые ходят первыми.');
  }
  const info = document.getElementById('info');
  if (info) info.textContent = puzzleSay(puz.title);
  if (typeof updateTurnDisplay === 'function') updateTurnDisplay();
  if (typeof updateThreatHighlights === 'function') updateThreatHighlights();
}

function startPuzzle(id) {
  const puz = BEZDNA_PUZZLES.find((p) => p.id === id);
  if (!puz) return;
  puzzlePrepCommon();
  beginSolvePuzzle(puz);
}

function resetCurrentPuzzle() {
  if (!puzzleCurrent) return;
  puzzlePrepCommon();
  beginSolvePuzzle(puzzleCurrent);
}

function exitPuzzle() {
  puzzleMode = false;
  puzzleSetupMode = false;
  puzzleSetupSelected = null;
  puzzleCurrent = null;
  puzzleBusy = false;
  gameEnded = false;
  clearPuzzleSetupPreview();
  removePuzzleSetupCells();
  const hud = document.getElementById('puzzle-hud');
  if (hud) hud.classList.remove('open');
  const bank = document.getElementById('puzzle-bank');
  if (bank) bank.classList.remove('open');
  updateSetupBankButtons();
  puzzleClearBoard();
  if (typeof setupPieces === 'function') setupPieces();
  turn = 'white';
  if (typeof updateThreatHighlights === 'function') updateThreatHighlights();
  gameMode = 'ai';
  if (typeof setPlayCameraBehindWhite === 'function') setPlayCameraBehindWhite();
  showPage('rules');
}

function ensurePuzzleSetupCells() {
  if (puzzleSetupCells || typeof scene === 'undefined' || !scene) return;
  puzzleSetupCells = new THREE.Group();
  puzzleSetupCells.name = 'puzzleSetupCells';
  const geo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
  const mat = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide
  });
  for (let z = 1; z <= 8; z++) {
    for (let y = 1; y <= 8; y++) {
      for (let x = 1; x <= 8; x++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos(z, y, x));
        m.userData.setupCell = { z, y, x };
        puzzleSetupCells.add(m);
      }
    }
  }
  scene.add(puzzleSetupCells);
}

function removePuzzleSetupCells() {
  if (!puzzleSetupCells) return;
  if (typeof scene !== 'undefined' && scene) scene.remove(puzzleSetupCells);
  puzzleSetupCells = null;
}

function updateSetupBankButtons() {
  document.querySelectorAll('.puzzle-bank-btn').forEach((btn) => {
    const key = btn.getAttribute('data-setup') || '';
    const want = puzzleSetupSelected
      ? (puzzleSetupSelected.color + '-' + puzzleSetupSelected.type)
      : '';
    btn.classList.toggle('active', key === want);
  });
}

function selectSetupPiece(type, color) {
  if (!puzzleSetupMode) return;
  if (puzzleSetupSelected && puzzleSetupSelected.type === type && puzzleSetupSelected.color === color) {
    puzzleSetupSelected = null;
    clearPuzzleSetupPreview();
  } else {
    puzzleSetupSelected = { type, color };
  }
  updateSetupBankButtons();
  const info = document.getElementById('info');
  if (!info) return;
  if (!puzzleSetupSelected) {
    info.textContent = puzzleSay('Фигура не выбрана. Кликни фигуру на доске, чтобы снять.');
    return;
  }
  const side = puzzleSetupSelected.color === 'white' ? 'бел' : 'чёрн';
  const name = PUZZLE_TYPE_NAMES[puzzleSetupSelected.type] || puzzleSetupSelected.type;
  info.textContent = window.bezdnaLang === 'en'
    ? ('In hand: ' + puzzleSay(name) + ' (' + puzzleSay(side) + '). Click for a yellow orb, double-click to place.')
    : ('В руке: ' + name + ' (' + side + '). Клик — жёлтый шарик, двойной клик — поставить.');
}

function startPuzzleSetup() {
  puzzlePrepCommon();
  puzzleMode = false;
  puzzleSetupMode = true;
  puzzleCurrent = null;
  puzzleBusy = false;
  puzzleSetupSelected = null;
  clearPuzzleSetupPreview();
  puzzleSetupLastTap = { t: 0, z: 0, y: 0, x: 0 };
  gameMode = 'pvp';
  gameEnded = true;
  turn = 'white';
  puzzleClearBoard();
  ensurePuzzleSetupCells();
  showPage('game');
  closeMainMenu();
  puzzleAimCamera();
  const hud = document.getElementById('puzzle-hud');
  if (hud) hud.classList.remove('open');
  const bank = document.getElementById('puzzle-bank');
  if (bank) bank.classList.add('open');
  updateSetupBankButtons();
  const info = document.getElementById('info');
  if (info) {
    info.textContent = puzzleSay('Выбери фигуру в ящике. Клик — жёлтый шарик на клетке, двойной клик — поставить.');
  }
  if (typeof updateTurnDisplay === 'function') updateTurnDisplay();
  if (typeof clearHL === 'function') clearHL();
  selected = null;
}

function clearPuzzleSetup() {
  if (!puzzleSetupMode) return;
  clearPuzzleSetupPreview();
  puzzleClearBoard();
  const info = document.getElementById('info');
  if (info) info.textContent = puzzleSay('Доска очищена. Ставь фигуры заново.');
}

function clearPuzzleSetupPreview() {
  if (puzzleSetupPreviewMesh) {
    if (typeof scene !== 'undefined' && scene) scene.remove(puzzleSetupPreviewMesh);
    if (puzzleSetupPreviewMesh.geometry) puzzleSetupPreviewMesh.geometry.dispose();
    if (puzzleSetupPreviewMesh.material) puzzleSetupPreviewMesh.material.dispose();
    puzzleSetupPreviewMesh = null;
  }
  puzzleSetupPreview = null;
}

function showPuzzleSetupPreview(z, y, x) {
  puzzleSetupPreview = { z, y, x };
  if (!puzzleSetupPreviewMesh) {
    const geo = new THREE.SphereGeometry(0.24, 20, 20);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffcc33,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.95
    });
    puzzleSetupPreviewMesh = new THREE.Mesh(geo, mat);
    puzzleSetupPreviewMesh.name = 'puzzleSetupPreview';
  }
  if (typeof scene !== 'undefined' && scene && !puzzleSetupPreviewMesh.parent) {
    scene.add(puzzleSetupPreviewMesh);
  }
  if (typeof pos === 'function') {
    puzzleSetupPreviewMesh.position.copy(pos(z, y, x));
  }
}

function kingsWouldTouch(z, y, x, color) {
  const other = pieces.find((p) => p.userData.type === 'king' && p.userData.color !== color);
  if (!other) return false;
  const dz = Math.abs(other.userData.z - z);
  const dy = Math.abs(other.userData.y - y);
  const dx = Math.abs(other.userData.x - x);
  return Math.max(dz, dy, dx) <= 1;
}

/** Проверка: нельзя ставить короля рядом с чужим / под бой. */
function canPlaceSetupPiece(type, color, z, y, x) {
  if (type !== 'king') return { ok: true };
  if (kingsWouldTouch(z, y, x, color)) {
    return {
      ok: false,
      msg: puzzleSay('Так нельзя: короли рядом — оба под боем. Оставь между ними хотя бы одну клетку.')
    };
  }
  // Временно убрать своего короля с доски (если уже стоит), проверить удар по клетке
  const ownKings = pieces.filter((p) => p.userData.type === 'king' && p.userData.color === color);
  const saved = ownKings.slice();
  saved.forEach((k) => {
    pieces = pieces.filter((p) => p !== k);
  });
  let underFire = false;
  if (typeof isSquareAttacked === 'function') {
    underFire = isSquareAttacked(z, y, x, color);
  }
  saved.forEach((k) => {
    pieces.push(k);
  });
  if (underFire) {
    return {
      ok: false,
      msg: puzzleSay('Так нельзя: король окажется под боем. Выбери другую клетку.')
    };
  }
  return { ok: true };
}

function setupKingsLegal() {
  const wk = pieces.find((p) => p.userData.type === 'king' && p.userData.color === 'white');
  const bk = pieces.find((p) => p.userData.type === 'king' && p.userData.color === 'black');
  if (!wk || !bk) return { ok: true };
  if (kingsWouldTouch(wk.userData.z, wk.userData.y, wk.userData.x, 'white')) {
    return { ok: false, msg: puzzleSay('Короли стоят рядом — оба под боем. Раздвинь их.') };
  }
  if (typeof isSquareAttacked === 'function') {
    if (isSquareAttacked(wk.userData.z, wk.userData.y, wk.userData.x, 'white')) {
      return { ok: false, msg: puzzleSay('Белый король под боем. Поправь расстановку.') };
    }
    if (isSquareAttacked(bk.userData.z, bk.userData.y, bk.userData.x, 'black')) {
      return { ok: false, msg: puzzleSay('Чёрный король под боем. Поправь расстановку.') };
    }
  }
  return { ok: true };
}

function removeSetupPieceAt(z, y, x) {
  const existing = typeof find === 'function' ? find(z, y, x) : null;
  if (!existing) return false;
  scene.remove(existing);
  pieces = pieces.filter((p) => p !== existing);
  return true;
}

function placeSetupPiece(type, color, z, y, x) {
  removeSetupPieceAt(z, y, x);
  if (type === 'king') {
    pieces.filter((p) => p.userData.type === 'king' && p.userData.color === color).forEach((k) => {
      scene.remove(k);
    });
    pieces = pieces.filter((p) => !(p.userData.type === 'king' && p.userData.color === color));
  }
  const p = createPiece(type, color, z, y, x);
  p.userData.hasMoved = true;
  scene.add(p);
  pieces.push(p);
}

function puzzleSetupHitCell(e) {
  const coords = getEventCoords(e);
  mouse.x = (coords.x / window.innerWidth) * 2 - 1;
  mouse.y = -(coords.y / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const pieceHits = raycaster.intersectObjects(pieces, true);
  if (pieceHits.length) {
    let obj = pieceHits[0].object;
    while (obj.parent && !obj.userData.type) obj = obj.parent;
    if (obj && obj.userData && obj.userData.type) {
      return {
        kind: 'piece',
        z: obj.userData.z,
        y: obj.userData.y,
        x: obj.userData.x,
        type: obj.userData.type,
        color: obj.userData.color
      };
    }
  }

  ensurePuzzleSetupCells();
  if (!puzzleSetupCells) return null;
  const cellHits = raycaster.intersectObjects(puzzleSetupCells.children, false);
  if (!cellHits.length || !cellHits[0].object.userData.setupCell) return null;
  const cell = cellHits[0].object.userData.setupCell;
  return { kind: 'cell', z: cell.z, y: cell.y, x: cell.x };
}

function confirmSetupPlace(z, y, x) {
  if (!puzzleSetupSelected) {
    const info = document.getElementById('info');
    if (info) info.textContent = puzzleSay('Сначала выбери фигуру в ящике внизу.');
    return;
  }
  const check = canPlaceSetupPiece(
    puzzleSetupSelected.type,
    puzzleSetupSelected.color,
    z, y, x
  );
  if (!check.ok) {
    const info = document.getElementById('info');
    if (info) info.textContent = check.msg;
    if (typeof audioEnabled !== 'undefined' && audioEnabled && typeof playError === 'function') {
      playError();
    } else if (typeof audioEnabled !== 'undefined' && audioEnabled && typeof playClick === 'function') {
      playClick();
    }
    return;
  }
  placeSetupPiece(puzzleSetupSelected.type, puzzleSetupSelected.color, z, y, x);
  clearPuzzleSetupPreview();
  puzzleSetupLastTap = { t: 0, z: 0, y: 0, x: 0 };
  if (typeof audioEnabled !== 'undefined' && audioEnabled && typeof playClick === 'function') playClick();
  const info = document.getElementById('info');
  if (info) {
    info.textContent = window.bezdnaLang === 'en'
      ? ('Placed on ' + formatCoord(z, y, x) + '. Next: click for an orb, double-click to place.')
      : ('Поставлено на ' + formatCoord(z, y, x) + '. Дальше: клик — шарик, двойной клик — поставить.');
  }
}

function handlePuzzleSetupClick(e) {
  if (!puzzleSetupMode || !camera || !raycaster || !mouse) return;
  const hit = puzzleSetupHitCell(e);
  if (!hit) {
    const info = document.getElementById('info');
    if (info) info.textContent = puzzleSay('Кликни по клетке внутри куба.');
    return;
  }

  // Без фигуры в руке — одиночный клик снимает фигуру с доски
  if (!puzzleSetupSelected) {
    if (hit.kind === 'piece') {
      clearPuzzleSetupPreview();
      removeSetupPieceAt(hit.z, hit.y, hit.x);
      if (typeof audioEnabled !== 'undefined' && audioEnabled && typeof playClick === 'function') playClick();
      const info = document.getElementById('info');
      if (info) {
        const name = PUZZLE_TYPE_NAMES[hit.type] || hit.type;
        info.textContent = window.bezdnaLang === 'en'
          ? ('Removed: ' + puzzleSay(name) + ' from ' + formatCoord(hit.z, hit.y, hit.x))
          : ('Снято: ' + name + ' с ' + formatCoord(hit.z, hit.y, hit.x));
      }
      return;
    }
    const info = document.getElementById('info');
    if (info) info.textContent = puzzleSay('Сначала выбери фигуру в ящике внизу.');
    return;
  }

  const now = Date.now();
  const sameAsLast =
    puzzleSetupLastTap.z === hit.z &&
    puzzleSetupLastTap.y === hit.y &&
    puzzleSetupLastTap.x === hit.x &&
    now - puzzleSetupLastTap.t < PUZZLE_SETUP_DOUBLE_MS;
  const sameAsPreview =
    puzzleSetupPreview &&
    puzzleSetupPreview.z === hit.z &&
    puzzleSetupPreview.y === hit.y &&
    puzzleSetupPreview.x === hit.x;

  // Двойной тап / быстрый второй клик по той же клетке с шариком — поставить
  if (sameAsLast && sameAsPreview) {
    confirmSetupPlace(hit.z, hit.y, hit.x);
    return;
  }

  showPuzzleSetupPreview(hit.z, hit.y, hit.x);
  puzzleSetupLastTap = { t: now, z: hit.z, y: hit.y, x: hit.x };
  if (typeof audioEnabled !== 'undefined' && audioEnabled && typeof playClick === 'function') playClick();
  const info = document.getElementById('info');
  if (info) {
    info.textContent = window.bezdnaLang === 'en'
      ? ('Orb on ' + formatCoord(hit.z, hit.y, hit.x) + '. Double-click, or click again quickly, to place it here.')
      : ('Шарик на ' + formatCoord(hit.z, hit.y, hit.x) + '. Двойной клик (или ещё раз быстро) — поставить сюда.');
  }
}

function handlePuzzleSetupDblClick(e) {
  if (!puzzleSetupMode || !camera || !raycaster || !mouse) return;
  if (e.target && e.target.closest && e.target.closest('#puzzle-bank, #main-menu, #menu-drawer, button, select, a')) {
    return;
  }
  e.preventDefault();
  const hit = puzzleSetupHitCell(e);
  if (!hit || !puzzleSetupSelected) return;
  if (
    puzzleSetupPreview &&
    puzzleSetupPreview.z === hit.z &&
    puzzleSetupPreview.y === hit.y &&
    puzzleSetupPreview.x === hit.x
  ) {
    confirmSetupPlace(hit.z, hit.y, hit.x);
  } else {
    showPuzzleSetupPreview(hit.z, hit.y, hit.x);
    const info = document.getElementById('info');
    if (info) {
      info.textContent = puzzleSay('Сначала кликни клетку (жёлтый шарик), потом двойной клик по ней.');
    }
  }
}

function snapshotBoardPieces() {
  return pieces.map((p) => ({
    t: p.userData.type,
    c: p.userData.color,
    z: p.userData.z,
    y: p.userData.y,
    x: p.userData.x
  }));
}

function beginPuzzleFromSetup() {
  if (!puzzleSetupMode) return;
  const wk = pieces.filter((p) => p.userData.type === 'king' && p.userData.color === 'white').length;
  const bk = pieces.filter((p) => p.userData.type === 'king' && p.userData.color === 'black').length;
  if (wk !== 1 || bk !== 1) {
    const info = document.getElementById('info');
    if (info) info.textContent = puzzleSay('Нужен ровно один белый король и один чёрный король.');
    alert(puzzleSay('Поставь по одному королю каждой стороны, потом жми «Начать».'));
    return;
  }
  const legal = setupKingsLegal();
  if (!legal.ok) {
    const info = document.getElementById('info');
    if (info) info.textContent = legal.msg;
    alert(legal.msg);
    return;
  }
  clearPuzzleSetupPreview();
  const nEl = document.getElementById('puzzle-setup-n');
  const n = nEl ? parseInt(nEl.value, 10) : 3;
  const snap = snapshotBoardPieces();
  const nLabel = n > 0 ? ('мат в ' + n) : 'без лимита ходов';
  const puz = {
    id: 'custom-' + Date.now(),
    n: Number.isFinite(n) ? n : 3,
    group: 'custom',
    title: 'Своя задача (' + nLabel + ')',
    hint: 'Позиция с твоей расстановки.',
    key: '',
    pieces: snap,
    custom: true
  };
  puzzlePrepCommon();
  beginSolvePuzzle(puz);
}

function puzzleWin() {
  gameEnded = true;
  if (puzzleCurrent && !puzzleCurrent.custom && BEZDNA_PUZZLES.some((p) => p.id === puzzleCurrent.id)) {
    markPuzzleSolved(puzzleCurrent.id);
  }
  const hint = document.getElementById('puzzle-hud-hint');
  if (hint) hint.textContent = puzzleSay('Мат. Задача решена.');
  const info = document.getElementById('info');
  if (info) info.textContent = puzzleSay('🏆 МАТ. Задача решена.');
}

function puzzleFail(msg) {
  gameEnded = true;
  const hint = document.getElementById('puzzle-hud-hint');
  if (hint) hint.textContent = puzzleSay(msg || 'Это не мат в срок. Нажми «Сначала».');
}

function puzzleOnMate() {
  const mover = turn === 'white' ? 'black' : 'white';
  if (mover === 'white') puzzleWhiteMoves++;
  gameEnded = true;
  const limit = puzzleCurrent ? puzzleCurrent.n : 0;
  const inTime = !limit || puzzleWhiteMoves <= limit;
  if (turn === 'black' && inTime) puzzleWin();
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
  if (puzzleCurrent && puzzleCurrent.n > 0 && puzzleWhiteMoves > puzzleCurrent.n) {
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
window.startPuzzleSetup = startPuzzleSetup;
window.selectSetupPiece = selectSetupPiece;
window.clearPuzzleSetup = clearPuzzleSetup;
window.beginPuzzleFromSetup = beginPuzzleFromSetup;
window.handlePuzzleSetupClick = handlePuzzleSetupClick;
window.handlePuzzleSetupDblClick = handlePuzzleSetupDblClick;
window.BEZDNA_PUZZLES = BEZDNA_PUZZLES;

document.addEventListener('dblclick', function (e) {
  if (typeof puzzleSetupMode === 'undefined' || !puzzleSetupMode) return;
  if (typeof handlePuzzleSetupDblClick === 'function') handlePuzzleSetupDblClick(e);
});
