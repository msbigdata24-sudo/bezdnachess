// Разбор выгрузки архива или папки входящие.
// Запуск из папки игры:
//   node Партии/разобрать-архив.cjs путь-к-файлу.json
//   node Партии/разобрать-архив.cjs
// Без пути читает все .txt и .pgn из Партии/входящие.

const fs = require('fs');
const path = require('path');
const Rules = require('../server/bezdna-rules.js');

const VALUES = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 100 };

function letter(x) { return String.fromCharCode(96 + (9 - x)); }
function fmt(z, y, x) { return String(z) + letter(x) + String(y); }
function L(letterChar) { return 9 - (letterChar.charCodeAt(0) - 96); }

function parseTextMove(text) {
  const clean = String(text || '').replace(/^\d+\./, '').replace(/^[KQRBN]/, '').replace(/[+#]$/, '').replace(/=([QRBN])$/, '');
  const m = clean.match(/^(\d)([a-h])(\d)[x-](\d)([a-h])(\d)$/i);
  if (!m) return null;
  return { from: { z: +m[1], y: +m[3], x: L(m[2]) }, to: { z: +m[4], y: +m[6], x: L(m[5]) }, promotedTo: 'queen' };
}

function movesFromText(raw) {
  const tokens = String(raw || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const moves = [];
  for (const token of tokens) {
    if (/^\d+\.?$/.test(token) || token === '*' || token === '1-0' || token === '0-1' || token === '1/2-1/2') continue;
    const parsed = parseTextMove(token);
    if (parsed) moves.push(parsed);
  }
  return moves;
}

function canMove(board, color, from, to) {
  const probe = Rules.cloneBoard(board);
  probe.turn = color;
  return Rules.applyClientMove(probe, { from, to, promotedTo: 'queen' }).ok;
}

function losingTakes(board, color) {
  const foe = color === 'white' ? 'black' : 'white';
  const takes = [];
  for (const victim of board.pieces.filter((p) => p.color === color && p.type !== 'king')) {
    const takers = board.pieces.filter((p) => p.color === foe && canMove(board, foe, { z: p.z, y: p.y, x: p.x }, { z: victim.z, y: victim.y, x: victim.x }));
    if (!takers.length) continue;
    takers.sort((a, b) => VALUES[a.type] - VALUES[b.type]);
    const taker = takers[0];
    const after = Rules.cloneBoard(board);
    after.turn = foe;
    Rules.applyClientMove(after, { from: { z: taker.z, y: taker.y, x: taker.x }, to: { z: victim.z, y: victim.y, x: victim.x }, promotedTo: 'queen' });
    const recapture = after.pieces.some((p) => p.color === color && canMove(after, color, { z: p.z, y: p.y, x: p.x }, { z: victim.z, y: victim.y, x: victim.x }));
    if (!recapture || VALUES[taker.type] < VALUES[victim.type]) {
      takes.push(victim.type + ' ' + fmt(victim.z, victim.y, victim.x));
    }
  }
  return takes;
}

function reviewGame(game) {
  const board = Rules.createStartBoard();
  let illegal = 0;
  let hangs = 0;
  const hangLines = [];
  const moves = Array.isArray(game.moves) ? game.moves : [];
  for (let i = 0; i < moves.length; i++) {
    const mv = moves[i];
    const side = board.turn;
    const payload = mv.from && mv.to ? { from: mv.from, to: mv.to, promotedTo: mv.promotedTo || 'queen' } : mv;
    const applied = Rules.applyClientMove(board, payload);
    if (!applied.ok) {
      illegal += 1;
      hangLines.push('ход ' + (i + 1) + ' правила не приняли: ' + applied.error);
      break;
    }
    const lost = losingTakes(board, side);
    if (lost.length) {
      hangs += 1;
      hangLines.push('ход ' + (i + 1) + ' ' + side + ': сразу можно забрать ' + lost.join(', '));
    }
  }
  return {
    id: game.id || game.name || 'партия',
    source: game.source || '',
    mode: game.mode || '',
    result: game.result || '',
    moves: moves.length,
    illegal,
    hangs,
    hangLines
  };
}

function loadJson(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.games)) return data.games;
  return [data];
}

function loadIncoming(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((name) => /\.(txt|pgn)$/i.test(name))
    .map((name) => ({
      id: name,
      source: 'file',
      moves: movesFromText(fs.readFileSync(path.join(dir, name), 'utf8'))
    }));
}

const input = process.argv[2];
const games = input ? loadJson(path.resolve(input)) : loadIncoming(path.join(__dirname, 'входящие'));
const reports = games.map(reviewGame);
const byMode = {};
let hangGames = 0;
let illegalGames = 0;
let moveSum = 0;
for (const row of reports) {
  byMode[row.mode || row.source || 'без режима'] = (byMode[row.mode || row.source || 'без режима'] || 0) + 1;
  moveSum += row.moves;
  if (row.hangs) hangGames += 1;
  if (row.illegal) illegalGames += 1;
}

const lines = [];
lines.push('партий: ' + reports.length);
lines.push('средняя длина: ' + (reports.length ? (moveSum / reports.length).toFixed(1) : '0'));
lines.push('с непринятым ходом: ' + illegalGames);
lines.push('с немедленной потерей материала: ' + hangGames);
lines.push('по режимам: ' + JSON.stringify(byMode));
lines.push('');
for (const row of reports) {
  lines.push(row.id + ' | ходов ' + row.moves + ' | срывов ' + row.hangs + ' | ошибок записи ' + row.illegal);
  row.hangLines.slice(0, 8).forEach((line) => lines.push('  ' + line));
}

const outDir = path.join(__dirname, 'разбор');
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
const outFile = path.join(outDir, 'разбор-' + stamp + '.txt');
fs.writeFileSync(outFile, lines.join('\n'), 'utf8');
console.log(lines.join('\n'));
console.log('файл: ' + outFile);
