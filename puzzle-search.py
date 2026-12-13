"""Поиск матов в Бездне. Ходы как в index.html getRawMoves / getValidMoves / isCheckmate."""
from __future__ import annotations

from itertools import product

LETTERS = "abcdefgh"


def coord(z, y, x):
    return f"{z}{LETTERS[8 - x]}{y}"


def parse(s):
    z = int(s[0])
    x = 9 - (ord(s[1].lower()) - 96)
    y = int(s[2:])
    return z, y, x


# piece: (type, color, z, y, x, hasMoved)
def key(p):
    return (p[2], p[3], p[4])


def find(board, z, y, x):
    for p in board:
        if p[2] == z and p[3] == y and p[4] == x:
            return p
    return None


def kings(board, color):
    return [p for p in board if p[0] == "king" and p[1] == color]


def pawn_delta(color):
    return 1 if color == "white" else -1


def raw_moves(board, p):
    typ, color, z, y, x, moved = p
    res = []

    def push(nz, ny, nx):
        if not (1 <= nz <= 8 and 1 <= ny <= 8 and 1 <= nx <= 8):
            return False
        t = find(board, nz, ny, nx)
        if not t:
            res.append((nz, ny, nx))
            return True
        if t[1] != color:
            res.append((nz, ny, nx))
            return False
        return False

    def ray(dz, dy, dx):
        nz, ny, nx = z, y, x
        while True:
            nz += dz
            ny += dy
            nx += dx
            if not push(nz, ny, nx):
                break

    if typ in ("rook", "queen"):
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
            ray(*d)
    if typ in ("bishop", "queen"):
        for d in (
            (1, 1, 0),
            (1, -1, 0),
            (-1, 1, 0),
            (-1, -1, 0),
            (1, 0, 1),
            (1, 0, -1),
            (-1, 0, 1),
            (-1, 0, -1),
            (0, 1, 1),
            (0, 1, -1),
            (0, -1, 1),
            (0, -1, -1),
        ):
            ray(*d)
    if typ == "bishop":
        for d in (
            (1, 1, 1),
            (1, 1, -1),
            (1, -1, 1),
            (1, -1, -1),
            (-1, 1, 1),
            (-1, 1, -1),
            (-1, -1, 1),
            (-1, -1, -1),
        ):
            ray(*d)
    if typ == "queen":
        for d in (
            (1, 1, 1),
            (1, 1, -1),
            (1, -1, 1),
            (1, -1, -1),
            (-1, 1, 1),
            (-1, 1, -1),
            (-1, -1, 1),
            (-1, -1, -1),
        ):
            ray(*d)
    if typ == "king":
        for dz, dy, dx in product((-1, 0, 1), repeat=3):
            if dz or dy or dx:
                push(z + dz, y + dy, x + dx)
    if typ == "knight":
        offs = ((2, 1, 0), (1, 2, 0), (2, 0, 1), (0, 2, 1), (1, 0, 2), (0, 1, 2))
        for a, b, c in offs:
            for signs in product((-1, 1), repeat=3):
                push(z + a * signs[0], y + b * signs[1], x + c * signs[2])
    if typ == "pawn":
        d = pawn_delta(color)
        if not find(board, z + d, y, x):
            push(z + d, y, x)
            if not moved and not find(board, z + d * 2, y, x):
                push(z + d * 2, y, x)
        if not find(board, z, y + d, x):
            push(z, y + d, x)
            if not moved and not find(board, z, y + d * 2, x):
                push(z, y + d * 2, x)
        if not find(board, z + d, y + d, x):
            push(z + d, y + d, x)
            if not moved and not find(board, z + d * 2, y + d * 2, x):
                push(z + d * 2, y + d * 2, x)
        caps = (
            (z + d, y, x - 1),
            (z + d, y, x + 1),
            (z, y + d, x - 1),
            (z, y + d, x + 1),
            (z + d, y + d, x - 1),
            (z + d, y + d, x + 1),
            (z + d, y + d, x),
        )
        for nz, ny, nx in caps:
            t = find(board, nz, ny, nx)
            if t and t[1] != color:
                if 1 <= nz <= 8 and 1 <= ny <= 8 and 1 <= nx <= 8:
                    res.append((nz, ny, nx))
    # unique
    seen = set()
    out = []
    for m in res:
        if m not in seen:
            seen.add(m)
            out.append(m)
    return out


def attacked(board, z, y, x, color):
    for p in board:
        if p[1] == color:
            continue
        if (z, y, x) in raw_moves(board, p):
            return True
    return False


def apply_move(board, p, dest):
    nz, ny, nx = dest
    nxt = []
    for q in board:
        if q is p:
            continue
        if q[2] == nz and q[3] == ny and q[4] == nx:
            continue
        nxt.append(q)
    typ, color, z, y, x, moved = p
    nxt.append((typ, color, nz, ny, nx, True))
    return nxt


def valid_moves(board, p):
    color = p[1]
    out = []
    for m in raw_moves(board, p):
        nxt = apply_move(board, p, m)
        k = kings(nxt, color)
        if not k:
            continue
        kz, ky, kx = k[0][2], k[0][3], k[0][4]
        if not attacked(nxt, kz, ky, kx, color):
            out.append(m)
    return out


def all_moves(board, color):
    ms = []
    for p in list(board):
        if p[1] != color:
            continue
        for m in valid_moves(board, p):
            ms.append((p, m))
    return ms


def in_check(board, color):
    k = kings(board, color)
    if not k:
        return False
    return attacked(board, k[0][2], k[0][3], k[0][4], color)


def is_mate(board, color):
    if not in_check(board, color):
        return False
    return len(all_moves(board, color)) == 0


def is_stale(board, color):
    if in_check(board, color):
        return False
    return len(all_moves(board, color)) == 0


def occupied(board):
    return {(p[2], p[3], p[4]) for p in board}


def empty_cells(board):
    occ = occupied(board)
    for z, y, x in product(range(1, 9), repeat=3):
        if (z, y, x) not in occ:
            yield z, y, x


def show(board):
    return " ".join(f"{p[1][0]}{p[0][0].upper()}{coord(p[2], p[3], p[4])}" for p in board)


def mate_in_1(board):
    hits = []
    for p, m in all_moves(board, "white"):
        nxt = apply_move(board, p, m)
        if is_mate(nxt, "black"):
            hits.append((p, m, nxt))
    return hits


def unique_key_move(hits):
    """Prefer puzzles with few mating moves."""
    return hits


def search_qk():
    """K+Q vs K, BK in corner."""
    bk = ("king", "black", 8, 8, 8, True)
    found = []
    for wz, wy, wx in product(range(1, 5), range(1, 5), range(1, 5)):
        wk = ("king", "white", wz, wy, wx, True)
        if abs(wz - 8) <= 1 and abs(wy - 8) <= 1 and abs(wx - 8) <= 1:
            continue
        for qz, qy, qx in empty_cells([bk, wk]):
            if (qz, qy, qx) in ((wz, wy, wx), (8, 8, 8)):
                continue
            board = [bk, wk, ("queen", "white", qz, qy, qx, True)]
            if in_check(board, "black"):
                continue
            hits = mate_in_1(board)
            if len(hits) == 1:
                p, m, _ = hits[0]
                found.append((board, p, m))
                if len(found) >= 3:
                    return found
    return found


if __name__ == "__main__":
    found = search_qk()
    print("qk unique mate in 1:", len(found))
    for board, p, m in found:
        print(show(board), "->", coord(*p[2:5]), coord(*m))
