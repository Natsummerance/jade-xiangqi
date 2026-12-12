//! Xiangqi on a 9 by 10 board, with public positions separated from the blind deal.
//! Square 0 is Black's left corner as viewed from Red, square 89 the lower right.
use crate::time::Instant;
#[cfg(target_arch = "wasm32")]
use crate::time::WorkerTime;
use rand::{seq::SliceRandom, Rng, SeedableRng};
use serde::Deserialize;
use serde_json::{json, Value};
use std::{collections::HashMap, time::Duration};

#[cfg(target_arch = "wasm32")]
use crate::game_rng;
#[cfg(not(target_arch = "wasm32"))]
use rand::thread_rng as game_rng;

mod river;
mod tactics;
type Move = (usize, usize);
const BLACK: u8 = 32;
const MASK: u8 = 64;
const EMPTY: u8 = 0;
const OFF: usize = 90;
const MATE: i32 = 1_000_000;
const ALL: &str = "KABNRCP";
const ADJ: [(i8, i8); 8] = [
    (1, 0),
    (-1, 0),
    (0, 1),
    (0, -1),
    (1, 1),
    (1, -1),
    (-1, 1),
    (-1, -1),
];
const KNIGHT: [(i8, i8); 8] = [
    (1, 2),
    (2, 1),
    (-1, 2),
    (-2, 1),
    (1, -2),
    (2, -1),
    (-1, -2),
    (-2, -1),
];
const BACK: &[u8] = b"RNBAKABNR";

fn kind(p: u8) -> u8 {
    (p & 31) + b'@'
}
fn side(p: u8) -> u8 {
    p & BLACK
}
fn other(s: u8) -> u8 {
    s ^ BLACK
}
fn label(s: u8) -> &'static str {
    if s == BLACK {
        "b"
    } else {
        "r"
    }
}
fn home(y: i8, s: u8) -> bool {
    (y < 5) == (s == BLACK)
}
fn forward(s: u8) -> i8 {
    if s == BLACK {
        1
    } else {
        -1
    }
}
fn xy(i: usize) -> (i8, i8) {
    ((i % 9) as i8, (i / 9) as i8)
}
fn square(x: i8, y: i8) -> Option<usize> {
    if (0..9).contains(&x) && (0..10).contains(&y) {
        Some((y * 9 + x) as usize)
    } else {
        None
    }
}
fn code(p: u8) -> Option<String> {
    if p == EMPTY {
        return None;
    }
    let mut out = format!("{}{}", label(side(p)), kind(p) as char);
    if p & MASK != 0 {
        out.push('?');
    }
    Some(out)
}

#[derive(Clone, Copy, Default, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
enum Zone {
    #[default]
    Auto,
    All,
    Palace,
    Home,
    Away,
}

#[derive(Clone, Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
struct PieceSpec {
    #[serde(rename = "move")]
    movement: Option<char>,
    zone: Zone,
    range: Option<u8>,
    leap: bool,
    backward: bool,
    vectors: Vec<[i8; 2]>,
}

#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
struct RuleInput {
    facing: Option<bool>,
    check: Option<bool>,
    pieces: HashMap<char, PieceSpec>,
}

#[derive(Clone)]
struct Rules {
    pieces: [PieceSpec; 26],
    facing: bool,
    check: bool,
    flip: bool,
    hidden: bool,
}

impl Rules {
    fn new(input: &Value, variant: &str) -> Result<Self, String> {
        let input: RuleInput =
            serde_json::from_value(input.clone()).map_err(|e| format!("Invalid rules: {e}"))?;
        let mut pieces: [PieceSpec; 26] = std::array::from_fn(|_| PieceSpec::default());
        for c in ALL.chars() {
            pieces[c as usize - 65].movement = Some(c);
        }
        for (c, mut p) in input.pieces {
            if !c.is_ascii_uppercase() {
                return Err("Piece keys must be A–Z".into());
            }
            let m = p
                .movement
                .or(pieces[c as usize - 65].movement)
                .ok_or_else(|| format!("Missing movement for {c}"))?;
            if !"KABNRCPQDSV".contains(m) || !(1..=9).contains(&p.range.unwrap_or(9)) {
                return Err(format!("Invalid move or range for {c}"));
            }
            if (m == 'V' && p.vectors.is_empty())
                || p.vectors.len() > 32
                || p.vectors.iter().any(|[x, y]| {
                    !(-8..=8).contains(x) || !(-9..=9).contains(y) || (*x == 0 && *y == 0)
                })
            {
                return Err(format!("Invalid vectors for {c}"));
            }
            p.vectors.sort_unstable();
            p.vectors.dedup();
            p.movement = Some(m);
            pieces[c as usize - 65] = p;
        }
        Ok(Self {
            pieces,
            facing: input.facing.unwrap_or(true),
            check: input.check.unwrap_or(true),
            flip: variant == "flip",
            hidden: matches!(variant, "hidden" | "flip"),
        })
    }
    fn get(&self, p: u8) -> &PieceSpec {
        &self.pieces[(kind(p) - 65) as usize]
    }
    fn zone(&self, p: u8, x: i8, y: i8) -> bool {
        let spec = self.get(p);
        let zone = match spec.zone {
            Zone::Auto => match spec.movement {
                Some('K') => Zone::Palace,
                Some('A' | 'B') if self.hidden && p & MASK == 0 => Zone::All,
                Some('A') => Zone::Palace,
                Some('B') => Zone::Home,
                _ => Zone::All,
            },
            z => z,
        };
        match zone {
            Zone::Home => home(y, side(p)),
            Zone::Away => !home(y, side(p)),
            Zone::Palace => (3..=5).contains(&x) && if side(p) == BLACK { y <= 2 } else { y >= 7 },
            _ => true,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
struct Position {
    board: [u8; 90],
    turn: u8,
    kings: [usize; 2],
}

impl Position {
    fn start() -> Self {
        let mut board = [0; 90];
        for s in [0, BLACK] {
            let offset = |i: usize| if s == BLACK { i } else { 89 - i };
            for (i, c) in BACK.iter().enumerate() {
                board[offset(i)] = (c - b'@') | s;
            }
            for i in [19, 25] {
                board[offset(i)] = (b'C' - b'@') | s;
            }
            for i in (27..=35).step_by(2) {
                board[offset(i)] = (b'P' - b'@') | s;
            }
        }
        Self {
            board,
            turn: 0,
            kings: [85, 4],
        }
    }
    fn king(&self, s: u8) -> usize {
        self.kings[(s >> 5) as usize]
    }
    fn after(&self, m: Move, reveal: u8) -> Self {
        let (from, to) = m;
        let p = self.board[from];
        let target = self.board[to];
        let mut next = *self;
        if kind(target) == b'K' {
            next.kings[(side(target) >> 5) as usize] = OFF;
        }
        if kind(p) == b'K' {
            next.kings[(side(p) >> 5) as usize] = to;
        }
        next.board[from] = EMPTY;
        next.board[to] = if p & MASK != 0 && reveal != 0 {
            reveal
        } else {
            p & !MASK
        };
        next.turn = other(self.turn);
        next
    }

    // Geometric attack test, including pins by facing generals. No deck access here.
    fn threatened(&self, s: u8, rules: &Rules) -> bool {
        let king = self.king(s);
        if king == OFF {
            return true;
        }
        self.attacked(king, s, rules, true)
    }
    fn attacked(&self, king: usize, s: u8, rules: &Rules, general: bool) -> bool {
        let (kx, ky) = xy(king);
        let opp = other(s);
        for (i, &p) in self.board.iter().enumerate() {
            if p == EMPTY || side(p) != opp || (p & MASK != 0 && rules.flip) {
                continue;
            }
            let (x, y) = xy(i);
            let (dx, dy) = (kx - x, ky - y);
            let (ax, ay) = (dx.abs(), dy.abs());
            if general
                && rules.facing
                && kind(p) == b'K'
                && dx == 0
                && self.between(i, king, 9) == 0
            {
                return true;
            }
            if !rules.check {
                continue;
            }
            let spec = rules.get(p);
            let hits = match spec.movement {
                Some('P') => {
                    (dx == 0 && (dy == forward(opp) || (spec.backward && ay == 1)))
                        || (ax == 1 && dy == 0 && !home(y, opp))
                }
                Some('K') => ax + ay == 1,
                Some('A') => ax == 1 && ay == 1,
                Some('S') => ax.max(ay) == 1,
                Some('N') => {
                    ax * ay == 2
                        && (spec.leap || self.board[square(x + dx / 2, y + dy / 2).unwrap()] == 0)
                }
                Some('B') => ax == 2 && ay == 2 && (spec.leap || self.board[(i + king) / 2] == 0),
                Some('V') => spec.vectors.contains(&[dx, dy * forward(opp)]),
                Some(m) => {
                    let straight = ax == 0 || ay == 0;
                    let diag = ax == ay;
                    if !((straight && m != 'D') || (diag && (m == 'Q' || m == 'D')))
                        || ax.max(ay) > spec.range.unwrap_or(9) as i8
                    {
                        continue;
                    }
                    let stride = (dx.signum() + 9 * dy.signum()).unsigned_abs() as usize;
                    if m == 'C' {
                        self.between(i, king, stride) == 1
                    } else {
                        spec.leap || self.between(i, king, stride) == 0
                    }
                }
                None => false,
            };
            if hits && rules.zone(p, kx, ky) {
                return true;
            }
        }
        false
    }
    fn between(&self, i: usize, j: usize, stride: usize) -> usize {
        let mut pos = i.min(j) + stride;
        let mut n = 0;
        while pos < i.max(j) {
            n += usize::from(self.board[pos] != 0);
            pos += stride;
        }
        n
    }

    fn moves(&self, rules: &Rules) -> Vec<Move> {
        self.generate(rules, false)
    }
    // Quiescence only needs the captures, plus proof of at least one
    // legal move so a trapped general is never mistaken for a quiet leaf.
    fn generate(&self, rules: &Rules, tactical: bool) -> Vec<Move> {
        let mut out = Vec::with_capacity(if tactical { 10 } else { 64 });
        if self.kings.contains(&OFF) {
            return out;
        }
        for (i, &p) in self.board.iter().enumerate() {
            if p == EMPTY || side(p) != self.turn {
                continue;
            }
            let (x, y) = xy(i);
            let spec = rules.get(p);
            let mut emit = |a: i8, b: i8| {
                let Some(j) = square(a, b) else {
                    return;
                };
                if tactical && self.board[j] == 0 && !out.is_empty() {
                    return;
                }
                if (self.board[j] != 0 && side(self.board[j]) == self.turn) || !rules.zone(p, a, b)
                {
                    return;
                }
                if !self.after((i, j), 0).threatened(self.turn, rules) {
                    out.push((i, j));
                }
            };
            if rules.flip && p & MASK != 0 {
                if !self.threatened(self.turn, rules) {
                    out.push((i, i));
                }
                continue;
            }
            match spec.movement {
                Some('K') => {
                    for &(dx, dy) in &ADJ[..4] {
                        emit(x + dx, y + dy);
                    }
                }
                Some('A') => {
                    for &(dx, dy) in &ADJ[4..] {
                        emit(x + dx, y + dy);
                    }
                }
                Some('S') => {
                    for (dx, dy) in ADJ {
                        emit(x + dx, y + dy);
                    }
                }
                Some('P') => {
                    emit(x, y + forward(self.turn));
                    if spec.backward {
                        emit(x, y - forward(self.turn));
                    }
                    if !home(y, self.turn) {
                        emit(x - 1, y);
                        emit(x + 1, y);
                    }
                }
                Some('B') => {
                    for &(dx, dy) in &ADJ[4..] {
                        if spec.leap || square(x + dx, y + dy).is_some_and(|j| self.board[j] == 0) {
                            emit(x + 2 * dx, y + 2 * dy);
                        }
                    }
                }
                Some('N') => {
                    for (dx, dy) in KNIGHT {
                        if spec.leap
                            || square(x + dx / 2, y + dy / 2).is_some_and(|j| self.board[j] == 0)
                        {
                            emit(x + dx, y + dy);
                        }
                    }
                }
                Some('V') => {
                    for &[dx, dy] in &spec.vectors {
                        emit(x + dx, y + dy * forward(self.turn));
                    }
                }
                Some(m) => {
                    let dirs = match m {
                        'D' => &ADJ[4..],
                        'Q' => &ADJ[..],
                        _ => &ADJ[..4],
                    };
                    for &(dx, dy) in dirs {
                        let mut screen = false;
                        for d in 1..=spec.range.unwrap_or(9) as i8 {
                            let (a, b) = (x + d * dx, y + d * dy);
                            let Some(j) = square(a, b) else {
                                break;
                            };
                            let occupied = self.board[j] != 0;
                            if m == 'C' {
                                if screen == occupied {
                                    emit(a, b);
                                }
                                if occupied {
                                    if screen {
                                        break;
                                    }
                                    screen = true;
                                }
                            } else {
                                emit(a, b);
                                if occupied && !spec.leap {
                                    break;
                                }
                            }
                        }
                    }
                }
                _ => {}
            }
        }
        out
    }
}

#[derive(Clone)]
struct History {
    before: Position,
    mv: Move,
    revealed: u8,
    gave_check: bool,
}
impl History {
    fn captured(&self) -> u8 {
        if self.mv.0 == self.mv.1 {
            0
        } else {
            self.before.board[self.mv.1]
        }
    }
    fn view(&self) -> Value {
        let (from, to) = self.mv;
        json!({"from":from,"to":to,"piece":code(self.before.board[from]),"captured":code(self.captured()),
               "revealed":code(self.revealed),"check":self.gave_check})
    }
}

#[derive(Clone)]
pub struct Game {
    pos: Position,
    rules: Rules,
    config: Value,
    deal: [u8; 90],
    history: Vec<History>,
}

// Defensive pieces confined to their home half cannot check the opposing general.
// Only adjudicate ordinary palace/river positions, after checking for stalemate.
fn insufficient(p: &Position, r: &Rules) -> bool {
    !r.hidden
        && r.check
        && r.facing
        && p.board.iter().enumerate().all(|(i, &c)| {
            if c == 0 {
                return true;
            }
            let (x, y) = xy(i);
            let k = kind(c);
            matches!(k, b'K' | b'A' | b'B')
                && r.get(c).movement == Some(k as char)
                && home(y, side(c))
                && (k == b'B' || ((3..=5).contains(&x) && !(3..=6).contains(&y)))
        })
}
impl Game {
    pub fn new(mut config: Value) -> Result<Self, String> {
        if !config.is_object() {
            return Err("Configuration must be an object".into());
        }
        if config["variant"].is_null() {
            config["variant"] = json!("standard");
        }
        let variant = config["variant"].as_str().unwrap_or("");
        if !matches!(variant, "standard" | "hidden" | "flip" | "custom") {
            return Err("Unknown variant".into());
        }
        let input = if config["rules"].is_null() {
            json!({})
        } else {
            config["rules"].clone()
        };
        let rules = Rules::new(&input, variant)?;
        let mut pos = Position::start();
        if !config["board"].is_null() {
            if rules.hidden {
                return Err("Hidden games use the standard starting layout".into());
            }
            let board = config["board"]
                .as_array()
                .filter(|v| v.len() == 90)
                .ok_or_else(|| "Board must have 90 intersections".to_string())?;
            pos.kings = [OFF; 2];
            for (i, c) in board.iter().enumerate() {
                if c.is_null() {
                    pos.board[i] = 0;
                    continue;
                }
                let v = c.as_str().unwrap_or("").as_bytes();
                if v.len() != 2 || !matches!(v[0], b'r' | b'b') || !v[1].is_ascii_uppercase() {
                    return Err(format!("Invalid piece on square {i}"));
                }
                let s = if v[0] == b'r' { 0 } else { BLACK };
                let p = (v[1] - b'@') | s;
                if rules.get(p).movement.is_none() {
                    return Err(format!("Missing definition for {}", v[1] as char));
                }
                if kind(p) == b'K' {
                    if pos.king(s) != OFF {
                        return Err("Exactly one general per side is required".into());
                    }
                    pos.kings[(s >> 5) as usize] = i;
                }
                pos.board[i] = p;
            }
            if pos.kings.contains(&OFF) {
                return Err("Exactly one general per side is required".into());
            }
        }
        pos.turn = match config.get("turn").and_then(Value::as_str) {
            Some("b") => BLACK,
            Some("r") | None => 0,
            _ => return Err("Turn must be r or b".into()),
        };
        let mut deal = [0; 90];
        if rules.hidden {
            let mut bag = initial_bag();
            bag.shuffle(&mut game_rng());
            for (i, p) in pos.board.iter_mut().enumerate() {
                if *p != 0 && kind(*p) != b'K' {
                    *p |= MASK;
                    deal[i] = bag.pop().unwrap();
                }
            }
        }
        config["rules"] = input;
        Ok(Self {
            pos,
            rules,
            config,
            deal,
            history: Vec::new(),
        })
    }
    // Only the browser worker persists the private deal. Never include this
    // in view(), postMessage responses or exported records.
    #[cfg(target_arch = "wasm32")]
    pub(crate) fn checkpoint(&self) -> Value {
        let moves: Vec<Move> = self.history.iter().map(|h| h.mv).collect();
        json!({"moves": moves, "deal": self.deal.as_slice()})
    }

    #[cfg(target_arch = "wasm32")]
    pub(crate) fn restore(&mut self, data: &Value) -> Option<()> {
        let saved: Vec<u8> = serde_json::from_value(data["deal"].clone()).ok()?;
        let deal: [u8; 90] = saved.try_into().ok()?;
        let mut bag = deal;
        let mut expected = self.deal;
        if expected
            .iter()
            .zip(deal)
            .any(|(&a, b)| (a == 0) != (b == 0))
        {
            return None;
        }
        expected.sort_unstable();
        bag.sort_unstable();
        if bag != expected {
            return None;
        }
        self.deal = deal;
        // Replay with the same legality checker rather than trusting a board
        // or history from client storage. This rebuilds exact undo snapshots.
        let moves: Vec<Move> = serde_json::from_value(data["moves"].clone()).ok()?;
        for (from, to) in moves {
            self.play(from, to).ok()?;
        }
        Some(())
    }

    fn outcome(&self, moves: &[Move]) -> Option<&'static str> {
        if moves.is_empty() {
            return Some(label(other(self.pos.turn)));
        }
        if self.config["variant"] == "standard"
            && self.config["rules"] == json!({})
            && insufficient(&self.pos, &self.rules)
        {
            return Some("draw");
        }
        let mut quiet = 0;
        let mut occurrences = 1;
        for (idx, h) in self.history.iter().enumerate().rev() {
            if h.captured() != 0 || h.revealed != 0 {
                break;
            }
            quiet += 1;
            if h.before == self.pos {
                occurrences += 1;
                if occurrences >= 3 {
                    let checks = |s| {
                        self.history[idx..]
                            .iter()
                            .filter(|h| h.before.turn == s)
                            .all(|h| h.gave_check)
                    };
                    return Some(match (checks(0), checks(BLACK)) {
                        (true, false) => "b",
                        (false, true) => "r",
                        _ => "draw",
                    });
                }
            }
            if quiet >= 120 {
                return Some("draw");
            }
        }
        None
    }
    pub fn view(&self) -> Value {
        let mut moves = self.pos.moves(&self.rules);
        let winner = self.outcome(&moves);
        if winner.is_some() {
            moves.clear();
        }
        json!({
            "variant":self.config["variant"],"rules":self.config["rules"],
            "turn":label(self.pos.turn),"winner":winner,
            "drawReason":if winner==Some("draw"){Some(if insufficient(&self.pos,&self.rules){"material"}else if self.history.iter().rev().take_while(|h|h.captured()==0 && h.revealed==0).count()>=120{"quiet"}else{"repetition"})}else{None},
            "check":self.pos.king(self.pos.turn)!=OFF && self.pos.threatened(self.pos.turn,&self.rules),
            "legal":moves,"board":self.pos.board.iter().copied().map(code).collect::<Vec<_>>(),
            "history":self.history.iter().map(History::view).collect::<Vec<_>>()
        })
    }
    pub fn play(&mut self, from: usize, to: usize) -> Result<(), String> {
        let moves = self.pos.moves(&self.rules);
        if self.outcome(&moves).is_some() {
            return Err("Game over".into());
        }
        let mv = (from, to);
        if !moves.contains(&mv) {
            return Err("Illegal move".into());
        }
        let revealed = if self.pos.board[from] & MASK != 0 {
            self.deal[from]
        } else {
            0
        };
        let next = self.pos.after(mv, revealed);
        self.history.push(History {
            before: self.pos,
            mv,
            revealed,
            gave_check: next.threatened(next.turn, &self.rules),
        });
        self.pos = next;
        Ok(())
    }
    pub fn undo(&mut self) -> bool {
        if let Some(h) = self.history.pop() {
            self.pos = h.before;
            true
        } else {
            false
        }
    }
    pub fn forecast(&self, ms: u64, count: usize) -> Value {
        let pos = self.pos;
        let moves = pos.moves(&self.rules);
        if self.outcome(&moves).is_some() {
            return json!({"lines":[]});
        }
        if self.rules.hidden {
            return json!({"method":"public-sampling","lines":self.best(2).map(|m|json!([{"mv":m}])).unwrap_or(json!([]))});
        }
        let start = Instant::now();
        let limit = start + Duration::from_millis(ms.clamp(15, 1600));
        let proof = self.forcing_line((ms / 6).clamp(1, 45), if ms < 40 { 3 } else { 5 });
        let visits = if self.config["variant"] == "standard" {
            river::search(pos, &self.rules, (ms as u32 * 2).clamp(32, 960))
        } else {
            HashMap::new()
        };
        let mut search = Search {
            rules: &self.rules,
            hypothetical: [0; 90],
            table: HashMap::new(),
            limit,
            visits: 0,
            extension: 2,
            killers: [[None; 2]; 24],
            orthodox: self.config["variant"] == "standard" && self.config["rules"] == json!({}),
        };
        let mut rank: Vec<_> = moves
            .iter()
            .map(|&m| (m, -evaluate(&pos.after(m, 0), &self.rules), None))
            .collect();
        let mut depth = 0;
        'depth: for d in 1..=6 {
            let mut next = Vec::new();
            for &(m, _, _) in &rank {
                let child = pos.after(m, 0);
                let Some(v) = search.negamax(&child, d - 1, 1, -MATE, MATE) else {
                    break 'depth;
                };
                let reply = search.table.get(&child).map(|entry| entry.best);
                next.push((m, -v, reply));
            }
            depth = d;
            rank = next;
            rank.sort_by_key(|(m, v, _)| std::cmp::Reverse((*v, visits.get(m).map(|a| a.0))));
            if rank[0].1 >= MATE - 2 {
                break;
            }
        }
        rank.sort_by_key(|(m, v, _)| std::cmp::Reverse((*v, visits.get(m).map(|a| a.0))));
        if let Some(pv) = proof.as_ref() {
            if let Some(i) = rank.iter().position(|x| x.0 == pv[0]) {
                rank.remove(i);
                rank.insert(0, (pv[0], MATE - pv.len() as i32, pv.get(1).copied()));
            }
        }
        let lines: Vec<_> = rank
            .into_iter()
            .take(count.clamp(1, 12))
            .map(|(m, score, reply)| {
                let (n, q) = visits.get(&m).copied().unwrap_or_default();
                let verified = proof.as_ref().filter(|line| line[0] == m);
                let child = self.pos.after(m, 0);
                let mut pv = vec![m];
                if let Some(line) = verified {
                    pv.clone_from(line)
                } else if let Some(counter) = reply {
                    pv.push(counter);
                    let next = child.after(counter, 0);
                    if depth >= 3 {
                        if let Some(entry) = search.table.get(&next) {
                            if next.moves(&self.rules).contains(&entry.best) {
                                pv.push(entry.best)
                            }
                        }
                    }
                }
                json!({"mv":m,"score":score,"reply":reply,"visits":n,"value":q,
                    "pv":pv,"check":child.threatened(child.turn,&self.rules),
                    "forcedWinPlies":verified.map(|v|v.len())})
            })
            .collect();
        json!({"method":"river+negamax","lines":lines,"depth":depth,"nodes":search.visits,"ms":start.elapsed().as_millis()})
    }
    pub fn best(&self, level: u8) -> Option<Move> {
        let moves = self.pos.moves(&self.rules);
        if self.outcome(&moves).is_some() {
            return None;
        }
        if level >= 3 {
            let (ms, plies) = match level {
                3 => (9, 3),
                4 => (35, 5),
                _ => (80, 7),
            };
            if let Some(line) = self.forcing_line(ms, plies) {
                return line.first().copied();
            }
        }
        // A covered capture discards an unknown piece. Only public reveals
        // may be subtracted from the prior when sampling possible worlds.
        let mut bag = initial_bag();
        for h in self.history.iter().filter(|h| h.revealed != 0) {
            if let Some(i) = bag.iter().position(|&p| p == h.revealed) {
                bag.swap_remove(i);
            }
        }
        choose(
            self.pos,
            &self.rules,
            moves,
            level.clamp(1, 5),
            bag,
            self.config["variant"] == "standard" && self.config["rules"] == json!({}),
        )
    }
}
fn initial_bag() -> Vec<u8> {
    Position::start()
        .board
        .into_iter()
        .filter(|&p| p != 0 && kind(p) != b'K')
        .collect()
}

fn price(p: u8, rules: &Rules) -> i32 {
    if p == 0 {
        return 0;
    }
    if p & MASK != 0 {
        // Its colour is unknown. Value only the right to move this cover,
        // not a full piece that could just as well belong to the opponent.
        return 34;
    }
    if kind(p) == b'K' {
        return 20_000;
    }
    match rules.get(p).movement {
        Some('R') => 950,
        Some('C') => 460,
        Some('N') => 430,
        Some('P') => 100,
        Some('A' | 'B') => {
            if rules.hidden {
                270
            } else {
                210
            }
        }
        Some('Q') => 1400,
        Some('D') => 530,
        Some('S') => 360,
        Some('V') => 100 + rules.get(p).vectors.len() as i32 * 37,
        _ => 230,
    }
}

fn evaluate(pos: &Position, rules: &Rules) -> i32 {
    let mut score = 0;
    let mut guards = [0; 2];
    let mut rooks = [0; 2];
    let mut cannons = [0; 2];
    let mut horses = [0; 2];
    let mut count = 0;
    for (i, &p) in pos.board.iter().enumerate() {
        if p == 0 {
            continue;
        }
        let s = side(p);
        let own = (s >> 5) as usize;
        let mut value = price(p, rules);
        if p & MASK == 0 {
            let (x, y) = xy(i);
            let advance = i32::from(if s == BLACK { y } else { 9 - y });
            let center = i32::from(4 - (x - 4).abs());
            let space = advance.min(9 - advance);
            let bonus = match rules.get(p).movement {
                Some('P') if advance >= 5 => {
                    75 + center * 8 + if advance == 9 { -38 } else { (advance - 5) * 7 }
                }
                Some('P') => advance * 4 + center,
                Some('N') => {
                    horses[own] += 1;
                    // A blocked horse loses both exits behind that leg.
                    let legs = ADJ[..4]
                        .iter()
                        .filter(|&&(a, b)| {
                            square(x + a, y + b).is_some_and(|sq| pos.board[sq] == 0)
                        })
                        .count() as i32;
                    center * 6 + space * 4 + (legs - 2) * 9 + if advance > 0 { 10 } else { -10 }
                }
                Some('R') => {
                    rooks[own] += 1;
                    center * 3 + space * 3 + if advance > 0 { 12 } else { -10 }
                }
                Some('C') => {
                    cannons[own] += 1;
                    center * 5 + if (2..=5).contains(&advance) { 7 } else { 0 }
                }
                Some('A' | 'B') => {
                    guards[own] += 1;
                    center * 2
                }
                Some('K') => center * 4 - advance * 5,
                _ => center * 3 + space * 2,
            };
            value += bonus;
        }
        count += 1;
        score += if s == 0 { value } else { -value };
    }
    for j in 0..2 {
        let cover = if rooks[1 - j] > 0 { guards[j] * 8 } else { 0 };
        let screens = if count < 14 {
            horses[j] * 23 - cannons[j] * 32
        } else {
            0
        };
        score += if j == 0 {
            cover + screens
        } else {
            -cover - screens
        };
    }
    if pos.turn == 0 {
        score
    } else {
        -score
    }
}

fn capture(pos: &Position, m: Move) -> u8 {
    if m.0 == m.1 {
        0
    } else {
        pos.board[m.1]
    }
}
fn order(pos: &Position, rules: &Rules, moves: &mut [Move], first: Option<Move>) {
    moves.sort_unstable_by_key(|&m| {
        if first == Some(m) {
            return i32::MIN;
        }
        let target = capture(pos, m);
        let p = pos.board[m.0];
        if target != 0 {
            return price(p, rules) - 32 * price(target, rules);
        }
        let (x, y) = xy(m.1);
        let (_, old) = xy(m.0);
        i32::from((x - 4).abs() + (y - 4).abs() - (y - old) * forward(pos.turn))
    });
}

#[derive(Clone, Copy)]
enum Bound {
    Upper,
    Lower,
    Exact,
}
#[derive(Clone, Copy)]
struct Entry {
    depth: i8,
    bound: Bound,
    score: i32,
    best: Move,
}

struct Search<'a> {
    rules: &'a Rules,
    // Sampled from public information. Never aliases Game::deal.
    hypothetical: [u8; 90],
    table: HashMap<Position, Entry>,
    limit: Instant,
    visits: usize,
    extension: i8,
    killers: [[Option<Move>; 2]; 24],
    orthodox: bool,
}

impl Search<'_> {
    fn next(&self, pos: &Position, m: Move) -> Position {
        pos.after(m, self.hypothetical[m.0])
    }
    // Fail-soft negamax. A checked leaf must consider evasions, not stand pat.
    fn negamax(
        &mut self,
        pos: &Position,
        depth: i8,
        ply: i32,
        mut alpha: i32,
        beta: i32,
    ) -> Option<i32> {
        self.visits += 1;
        if self.visits.is_multiple_of(64) && Instant::now() >= self.limit {
            return None;
        }
        if pos.king(pos.turn) == OFF {
            return Some(ply - MATE);
        }
        let alpha_in = alpha;
        let mut first = None;
        if depth > 0 {
            if let Some(e) = self.table.get(pos) {
                first = Some(e.best);
                if e.depth >= depth
                    && (matches!(e.bound, Bound::Exact)
                        || (matches!(e.bound, Bound::Lower) && e.score >= beta)
                        || (matches!(e.bound, Bound::Upper) && e.score <= alpha))
                {
                    return Some(e.score);
                }
            }
        }
        let checked = depth <= 0 && pos.threatened(pos.turn, self.rules);
        let mut moves = pos.generate(self.rules, depth <= 0 && !checked);
        if moves.is_empty() {
            return Some(ply - MATE);
        }
        if self.orthodox && insufficient(pos, self.rules) {
            return Some(0);
        }
        let mut score = -MATE;
        if depth <= 0 {
            let static_score = evaluate(pos, self.rules);
            if depth <= -self.extension {
                return Some(static_score - if checked { 45 } else { 0 });
            }
            if !checked {
                score = static_score;
                if score >= beta {
                    return Some(score);
                }
                alpha = alpha.max(score);
                moves.retain(|&m| capture(pos, m) != 0);
                if moves.is_empty() {
                    return Some(score);
                }
            }
        }
        order(pos, self.rules, &mut moves, first);
        let slot = (ply as usize).min(self.killers.len() - 1);
        if depth > 0 {
            let mut at = usize::from(first == Some(moves[0]));
            while at < moves.len() && capture(pos, moves[at]) != 0 {
                at += 1
            }
            for killer in self.killers[slot].into_iter().flatten() {
                if let Some(offset) = moves[at..].iter().position(|&m| m == killer) {
                    moves.swap(at, at + offset);
                    at += 1;
                }
            }
        }
        let mut best = moves[0];
        for (i, m) in moves.into_iter().enumerate() {
            let child = self.next(pos, m);
            // Principal variation search. Only reopen a full window when a
            // later candidate beats the incumbent without proving a cutoff.
            let val = if depth >= 2 && i > 0 && alpha + 1 < beta {
                let probe = -self.negamax(&child, depth - 1, ply + 1, -alpha - 1, -alpha)?;
                if probe > alpha && probe < beta {
                    -self.negamax(&child, depth - 1, ply + 1, -beta, -alpha)?
                } else {
                    probe
                }
            } else {
                -self.negamax(&child, depth - 1, ply + 1, -beta, -alpha)?
            };
            if val > score {
                score = val;
                best = m;
            }
            alpha = alpha.max(score);
            if alpha >= beta {
                if depth > 0 && capture(pos, m) == 0 && self.killers[slot][0] != Some(m) {
                    self.killers[slot] = [Some(m), self.killers[slot][0]]
                }
                break;
            }
        }
        if depth > 0 && self.table.len() < 50_000 && score.abs() < MATE - 100 {
            let bound = if score <= alpha_in {
                Bound::Upper
            } else if score >= beta {
                Bound::Lower
            } else {
                Bound::Exact
            };
            self.table.insert(
                *pos,
                Entry {
                    depth,
                    bound,
                    score,
                    best,
                },
            );
        }
        Some(score)
    }
}

fn choose(
    pos: Position,
    rules: &Rules,
    mut moves: Vec<Move>,
    level: u8,
    mut bag: Vec<u8>,
    orthodox: bool,
) -> Option<Move> {
    if level == 1 {
        let mut rng = game_rng();
        if rng.gen_bool(0.65) {
            return moves.choose(&mut rng).copied();
        }
        moves.shuffle(&mut rng);
        return moves
            .into_iter()
            .max_by_key(|&m| price(capture(&pos, m), rules));
    }
    // A repeatable root sampling schedule keeps hints independent of the hidden deal.
    let seed = pos.board.iter().fold(97 + u64::from(pos.turn), |h, p| {
        h.wrapping_mul(131).wrapping_add(u64::from(*p))
    });
    let mut rng = rand::rngs::StdRng::seed_from_u64(seed);
    let covered = pos.board.iter().any(|p| p & MASK != 0);
    let (ms, depth, extension, worlds) = match level {
        2 => (95, 1, 0, 4),
        3 => (330, 3, 2, 6),
        4 => (800, 4, 3, 10),
        _ => (1550, 6, 4, 16),
    };
    let limit = Instant::now() + Duration::from_millis(ms);
    let mut search = Search {
        rules,
        hypothetical: [0; 90],
        table: HashMap::new(),
        limit,
        visits: 0,
        extension,
        killers: [[None; 2]; 24],
        orthodox,
    };
    order(&pos, rules, &mut moves, None);
    let mut best = moves[0];
    let priors = if !covered && level >= 4 && !rules.hidden {
        river::search(pos, rules, if level == 5 { 1536 } else { 384 })
    } else {
        HashMap::new()
    };
    if let Some((&m, _)) = priors.iter().max_by_key(|(m, (v, _))| (*v, **m)) {
        best = m
    }
    if covered {
        // Complete each sample for every move or discard it. Partially evaluated
        // worlds would bias the decision towards the first move in the list.

        for d in 1..=depth.min(3) {
            let mut sum = vec![0_i64; moves.len()];
            for sample in 0..worlds {
                bag.shuffle(&mut rng);
                let mut identities = bag.iter();
                for (i, p) in pos.board.iter().enumerate() {
                    if p & MASK != 0 {
                        search.hypothetical[i] = *identities.next()?;
                    }
                }
                search.table.clear();
                search.extension = if d == 1 { 0 } else { 1 };
                for (i, &m) in moves.iter().enumerate() {
                    let child = search.next(&pos, m);
                    let Some(v) = search.negamax(&child, d - 1, 1, -MATE, MATE) else {
                        return Some(best);
                    };
                    sum[i] -= i64::from(v);
                }
                if d == 1 || sample > 0 {
                    best = moves[(0..moves.len()).max_by_key(|&i| sum[i]).unwrap()];
                }
            }
        }
    } else {
        let sparse = pos.board.iter().filter(|&&p| p != 0).count() <= 6;
        let depth = depth + if level >= 4 && sparse { 1 } else { 0 };
        for d in 1..=depth {
            let mut value = -MATE;
            let mut candidate = best;
            order(&pos, rules, &mut moves, Some(best));
            for &m in &moves {
                let child = search.next(&pos, m);
                // Keep tactical mate scores exact. The learned prior breaks near ties.
                let bias = priors
                    .get(&m)
                    .map_or(0, |(n, q)| ((1. + *n as f32).ln() * 1.8 + q * 3.) as i32);
                let Some(v) = search.negamax(&child, d - 1, 1, -MATE, (-value + bias).min(MATE))
                else {
                    return Some(best);
                };
                let score = if v.abs() >= MATE - 100 { -v } else { -v + bias };
                if score > value {
                    value = score;
                    candidate = m;
                }
                if value >= MATE - 1 {
                    return Some(candidate);
                }
            }
            best = candidate;
            if value >= MATE - 100 {
                break;
            }
        }
    }
    Some(best)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture(pieces: &[(usize, &str)], turn: &str, rules: Value) -> Game {
        let mut board = vec![None; 90];
        for &(i, p) in pieces {
            board[i] = Some(p);
        }
        Game::new(json!({"variant":"custom","board":board,"turn":turn,"rules":rules})).unwrap()
    }
    fn perft(p: Position, rules: &Rules, depth: usize) -> usize {
        let moves = p.moves(rules);
        if depth == 1 {
            return moves.len();
        }
        moves
            .into_iter()
            .map(|m| perft(p.after(m, 0), rules, depth - 1))
            .sum()
    }
    #[test]
    fn opening_tree() {
        let x = Game::new(json!({})).unwrap();
        for (i, expected) in [44, 1920, 79666].into_iter().enumerate() {
            assert_eq!(perft(x.pos, &x.rules, i + 1), expected);
        }
    }
    #[test]
    #[ignore = "full perft regression, run with cargo test --release -- --ignored"]
    fn opening_depth_four() {
        let x = Game::new(json!({})).unwrap();
        assert_eq!(perft(x.pos, &x.rules, 4), 3_290_240);
    }
    #[test]
    fn illegal_actions_do_not_mutate_and_undo_is_exact() {
        let mut g = Game::new(json!({})).unwrap();
        let old = g.view();
        for (a, b) in [
            (0, 9),
            (54, 54),
            (54, 36),
            (91, usize::MAX),
            (55, 56),
            (81, 9),
        ] {
            assert!(g.play(a, b).is_err());
        }
        assert_eq!(g.view(), old);
        g.play(70, 67).unwrap();
        assert_eq!(g.view()["turn"], "b");
        assert!(g.undo());
        assert!(!g.undo());
        assert_eq!(g.view(), old);
    }
    #[test]
    fn pinned_horse_and_flying_generals() {
        let pieces = [(4, "bK"), (85, "rK"), (40, "rN")];
        let g = fixture(&pieces, "r", json!({}));
        assert!(!g.pos.moves(&g.rules).iter().any(|m| m.0 == 40));
        let g = fixture(&pieces, "r", json!({"facing":false}));
        assert_eq!(
            g.pos.moves(&g.rules).iter().filter(|m| m.0 == 40).count(),
            8
        );
    }
    #[test]
    fn mate_in_one_and_stalemate() {
        // Black's side exits are guarded. The second rook can close the net.
        let mut g = fixture(
            &[(4, "bK"), (84, "rK"), (9, "rR"), (28, "rR")],
            "r",
            json!({}),
        );
        let a = g.best(3).unwrap();
        g.play(a.0, a.1).unwrap();
        assert_eq!(g.view()["winner"], "r");
        assert!(g.best(3).is_none());
        assert!(g.undo());
        assert_eq!(g.view()["winner"], Value::Null);
        let trapped = fixture(&[(4, "bK"), (84, "rK"), (14, "rR")], "b", json!({}));
        assert_eq!(trapped.view()["check"], false);
        assert_eq!(trapped.view()["winner"], "r");
    }
    #[test]
    fn quiet_material_and_forecast() {
        let mut g = Game::new(json!({})).unwrap();
        let f = g.forecast(85, 5);
        assert_eq!(f["lines"].as_array().unwrap().len(), 5);
        for line in f["lines"].as_array().unwrap() {
            assert!(g.view()["legal"].as_array().unwrap().contains(&line["mv"]))
        }
        for c in &mut g.pos.board {
            if !matches!(kind(*c), b'K' | b'B' | b'A') {
                *c = 0
            }
        }
        g.pos.board[85] = 0;
        g.pos.board[76] = b'K' - 64;
        g.pos.kings[0] = 76;
        g.pos.board[4] = 0;
        g.pos.board[3] = BLACK | (b'K' - 64);
        g.pos.kings[1] = 3;
        assert_eq!(g.view()["drawReason"], "material");
        g.pos.board[60] = b'P' - 64;
        assert!(g.view()["winner"].is_null());
    }
    #[test]
    fn threefold_draw() {
        let mut g = Game::new(json!({})).unwrap();
        for _ in 0..2 {
            for (a, b) in [(82, 65), (1, 20), (65, 82), (20, 1)] {
                g.play(a, b).unwrap();
            }
        }
        assert_eq!(g.view()["winner"], "draw");
        assert_eq!(g.view()["legal"], json!([]));
        assert!(g.undo());
        assert_eq!(g.view()["winner"], Value::Null);
    }
    #[test]
    fn concealed_deal_does_not_leak_and_first_move_changes_owner() {
        let mut g = Game::new(json!({"variant":"hidden"})).unwrap();
        let mut bag = initial_bag();
        let mut actual: Vec<_> = g.deal.iter().copied().filter(|&p| p != 0).collect();
        bag.sort_unstable();
        actual.sort_unstable();
        assert_eq!(bag, actual);
        let old = g.view();
        assert_eq!(old["board"][54], "rP?");
        assert_eq!(old["board"][4], "bK");
        assert_eq!(old["board"][85], "rK");
        let other = g
            .deal
            .iter()
            .position(|&p| code(p).as_deref() == Some("bC"))
            .unwrap();
        g.deal.swap(54, other);
        assert_eq!(g.view(), old);
        assert!(g.play(54, 55).is_err());
        g.play(54, 45).unwrap();
        assert_eq!(g.view()["board"][45], "bC");
        assert_eq!(g.view()["history"][0]["revealed"], "bC");
        assert!(g.pos.moves(&g.rules).contains(&(45, 46)));
        assert!(g.undo());
        assert_eq!(g.view(), old);
        g.play(54, 45).unwrap();
        assert_eq!(g.view()["board"][45], "bC");
    }
    #[test]
    fn flip_in_place_and_relaxed_advisors() {
        let mut g = Game::new(json!({"variant":"flip"})).unwrap();
        assert!(g.play(54, 45).is_err());
        let other = g
            .deal
            .iter()
            .position(|&p| code(p).as_deref() == Some("bA"))
            .unwrap();
        g.deal.swap(54, other);
        g.play(54, 54).unwrap();
        let v = g.view();
        assert_eq!(v["history"][0]["captured"], Value::Null);
        assert_eq!(v["board"][54], "bA");
        assert!(g.pos.moves(&g.rules).contains(&(54, 46)));
        let mut g = Game::new(json!({"variant":"hidden"})).unwrap();
        let other = g
            .deal
            .iter()
            .position(|&p| code(p).as_deref() == Some("bB"))
            .unwrap();
        g.deal.swap(54, other);
        g.play(54, 45).unwrap();
        assert!(g.pos.moves(&g.rules).contains(&(45, 65)));
        g.pos.board[29] = 0; // Vacate the friendly pawn on the destination.
        assert!(g.pos.moves(&g.rules).contains(&(45, 29)));
    }
    #[test]
    fn custom_movement_and_validation() {
        let pieces = [(4, "bK"), (84, "rK"), (45, "rX"), (40, "rR"), (41, "rP")];
        let g = fixture(
            &pieces,
            "r",
            json!({"pieces":{"X":{"move":"V","vectors":[[1,3],[-1,2],[1,3]]},
                                                "R":{"leap":true,"range":2},"P":{"backward":true}}}),
        );
        let legal = g.pos.moves(&g.rules);
        assert!(legal.contains(&(45, 19)));
        assert!(legal.contains(&(40, 42)));
        assert!(!legal.contains(&(40, 43)));
        assert!(legal.contains(&(41, 50)));
        assert_eq!(legal.iter().filter(|m| m.0 == 45).count(), 1);
        for bad in [
            json!({"board":[]}),
            json!({"variant":"bad"}),
            json!({"board":vec![Value::Null;90]}),
            json!({"rules":{"pieces":{"a":{"move":"S"}}}}),
            json!({"rules":{"pieces":{"X":{"move":"V","vectors":[[0,0]]}}}}),
        ] {
            assert!(Game::new(bad).is_err());
        }
    }
    #[test]
    fn search_is_legal_and_does_not_mutate() {
        for variant in ["standard", "hidden", "flip"] {
            let g = Game::new(json!({"variant":variant})).unwrap();
            let before = g.view();
            for level in 1..=3 {
                let m = g.best(level).unwrap();
                assert!(g.pos.moves(&g.rules).contains(&m));
                assert_eq!(before, g.view());
            }
        }
    }

    // A side with no legal moves loses under Xiangqi rules, including stalemate.
    fn red_forces_win(pos: Position, rules: &Rules, remaining: u8, mate_only: bool) -> bool {
        let moves = pos.moves(rules);
        if moves.is_empty() {
            return pos.turn == BLACK && (!mate_only || pos.threatened(BLACK, rules));
        }
        if remaining == 0 {
            return false;
        }
        let next = |m| red_forces_win(pos.after(m, 0), rules, remaining - 1, mate_only);
        if pos.turn == 0 {
            moves.into_iter().any(next)
        } else {
            moves.into_iter().all(next)
        }
    }

    fn library() -> Value {
        serde_json::from_str(include_str!("../web/src/data/library.json")).unwrap()
    }
    #[test]
    fn opening_library_replays_from_start() {
        for opening in library()["openings"].as_array().unwrap() {
            let mut g = Game::new(json!({})).unwrap();
            let moves: Vec<Move> = serde_json::from_value(opening["moves"].clone()).unwrap();
            for (from, to) in moves {
                g.play(from, to)
                    .unwrap_or_else(|_| panic!("{} failed at {from} → {to}", opening["name"]));
            }
            assert_eq!(g.view()["winner"], Value::Null);
        }
    }
    #[test]
    fn studies_have_unique_first_moves_and_exact_mate_distances() {
        for entry in library()["studies"].as_array().unwrap() {
            let ps: Vec<(usize, &str)> = serde::Deserialize::deserialize(&entry["at"]).unwrap();
            let par = entry["par"].as_u64().unwrap() as u8;
            let g = fixture(&ps, "r", json!({}));
            assert!(!g.pos.threatened(BLACK, &g.rules));
            assert!(!g.pos.threatened(0, &g.rules));
            if par > 1 {
                assert!(!red_forces_win(g.pos, &g.rules, par * 2 - 3, false));
            }
            let solutions = g
                .pos
                .moves(&g.rules)
                .into_iter()
                .filter(|&m| red_forces_win(g.pos.after(m, 0), &g.rules, par * 2 - 2, false))
                .collect::<Vec<_>>();
            assert_eq!(solutions.len(), 1, "{}", entry["name"]);
            assert_eq!(g.best(4), Some(solutions[0]), "{}", entry["name"]);
            assert!(red_forces_win(
                g.pos.after(solutions[0], 0),
                &g.rules,
                par * 2 - 2,
                true
            ));
        }
    }

    #[test]
    fn evaluation_is_symmetric_and_rewards_central_advanced_soldiers() {
        let start = Game::new(json!({})).unwrap();
        assert_eq!(evaluate(&start.pos, &start.rules), 0);
        let a = fixture(&[(3, "bK"), (86, "rK"), (13, "rP")], "r", json!({}));
        let b = fixture(&[(3, "bK"), (86, "rK"), (76, "bP")], "b", json!({}));
        assert!(evaluate(&a.pos, &a.rules) > 200);
        assert_eq!(evaluate(&a.pos, &a.rules), evaluate(&b.pos, &b.rules));
    }
    #[test]
    fn reversible_playouts_do_not_lose_information() {
        let mut rng = rand::rngs::StdRng::seed_from_u64(7);
        for variant in ["standard", "hidden", "flip"] {
            let mut g = Game::new(json!({"variant":variant})).unwrap();
            let start = g.view();
            for _ in 0..125 {
                let legal = g.pos.moves(&g.rules);
                if g.outcome(&legal).is_some() {
                    break;
                }
                let &(a, b) = legal.choose(&mut rng).unwrap();
                let before = g.pos;
                g.play(a, b).unwrap();
                assert_eq!(side(before.board[a]), before.turn);
                assert_eq!(g.pos.turn, other(before.turn));
                if before.board[a] & MASK == 0 {
                    assert!(!g.pos.threatened(before.turn, &g.rules));
                }
            }
            while g.undo() {}
            assert_eq!(g.view(), start);
        }
    }
}

#[cfg(test)]
mod books;

#[cfg(test)]
mod journey;
