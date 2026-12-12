//! Offline extraction of forced finishes from the bundled manuals.
//! Only the exercise catalogue ships to the browser. Re-run with JADE_EXTRACT=1.
use super::*;
use std::collections::HashSet;

type Exercise = (String, String, String, Vec<Move>);
type Source = (String, String, String, Vec<usize>);

fn decode(layout: &str, turn: usize) -> Game {
    let board: Vec<_> = layout
        .chars()
        .map(|c| {
            if c == '.' {
                Value::Null
            } else {
                json!(format!(
                    "{}{}",
                    if c.is_uppercase() { "r" } else { "b" },
                    c.to_ascii_uppercase()
                ))
            }
        })
        .collect();
    let side = if layout.as_bytes()[turn].is_ascii_uppercase() {
        "r"
    } else {
        "b"
    };
    Game::new(json!({"board":board,"turn":side})).unwrap()
}
fn layout(p: &Position) -> String {
    p.board
        .iter()
        .map(|&c| {
            if c == 0 {
                '.'
            } else if side(c) == BLACK {
                (kind(c) as char).to_ascii_lowercase()
            } else {
                kind(c) as char
            }
        })
        .collect()
}

// Existential at the attacker's node, universal at the defender's. Budget
// exhaustion propagates as None and discards the entire candidate.
fn wins(p: Position, r: &Rules, left: usize, budget: &mut u32) -> Option<bool> {
    *budget = budget.checked_sub(1)?;
    let mut moves = p.moves(r);
    let defend = left.is_multiple_of(2);
    if moves.is_empty() {
        return Some(defend);
    }
    if left == 0 || insufficient(&p, r) {
        return Some(false);
    }
    order(&p, r, &mut moves, None);
    for mv in moves {
        if wins(p.after(mv, 0), r, left - 1, budget)? != defend {
            return Some(!defend);
        }
    }
    Some(defend)
}

fn proof(g: &Game, line: &[Move]) -> Option<()> {
    let mut left = line.len();
    let mut p = g.pos;
    let mut budget = 175_000;
    if !matches!(left, 1 | 3 | 5) || p.threatened(other(p.turn), &g.rules) {
        return None;
    }
    for &expected in line {
        let legal = p.moves(&g.rules);
        if !legal.contains(&expected) {
            return None;
        }
        if left % 2 == 1 {
            // The prescribed move must be the sole win within the budget.
            // Do not accept a long printed variation when a quicker win exists.
            let child = p.after(expected, 0);
            if !wins(child, &g.rules, left - 1, &mut budget)?
                || (left >= 3 && wins(child, &g.rules, left - 3, &mut budget)?)
            {
                return None;
            }
            for mv in legal.into_iter().filter(|&m| m != expected) {
                if wins(p.after(mv, 0), &g.rules, left - 1, &mut budget)? {
                    return None;
                }
            }
        }
        p = p.after(expected, 0);
        left -= 1;
    }
    (p.king(p.turn) != OFF && p.moves(&g.rules).is_empty() && p.threatened(p.turn, &g.rules))
        .then_some(())
}

#[test]
#[ignore = "regenerate or verify the graded exercise catalogue"]
fn journey_catalogue() {
    let path = "web/src/data/journey.json";
    if std::env::var_os("JADE_EXTRACT").is_none() {
        let entries: Vec<Exercise> = serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
        let mut unique = HashSet::new();
        let mut counts = [0; 3];
        for (book, title, start, moves) in entries {
            assert!(unique.insert(start.clone()));
            assert!(
                proof(&decode(&start, moves[0].0), &moves).is_some(),
                "{book} {title}"
            );
            counts[moves.len() / 2] += 1;
        }
        eprintln!("verified {counts:?}");
        assert!(counts.iter().all(|&n| n >= 30));
        return;
    }
    let mut sources: Vec<Source> =
        serde_json::from_slice(&std::fs::read("web/src/data/classics.json").unwrap()).unwrap();
    sources.shuffle(&mut rand::rngs::StdRng::seed_from_u64(20261212));
    let mut found = [0; 3];
    let mut entries: Vec<Exercise> = Vec::new();
    let mut seen = HashSet::new();
    for (book, title, start, flat) in sources {
        if found.iter().all(|&n| n == 366) {
            break;
        }
        let mut g = decode(&start, flat[0]);
        let line: Vec<_> = flat
            .as_chunks::<2>()
            .0
            .iter()
            .map(|&[a, b]| (a, b))
            .collect();
        for &m in &line {
            g.pos = g.pos.after(m, 0)
        }
        if g.pos.king(g.pos.turn) == OFF
            || !g.pos.threatened(g.pos.turn, &g.rules)
            || !g.pos.moves(&g.rules).is_empty()
        {
            continue;
        }
        g = decode(&start, flat[0]);
        for (i, &mv) in line.iter().enumerate() {
            let n = line.len() - i;
            if matches!(n, 1 | 3 | 5) && found[n / 2] < 366 {
                let position = layout(&g.pos);
                if !seen.contains(&position) && proof(&g, &line[i..]).is_some() {
                    seen.insert(position.clone());
                    found[n / 2] += 1;
                    entries.push((book.clone(), title.clone(), position, line[i..].to_vec()))
                }
            }
            g.pos = g.pos.after(mv, 0);
        }
    }
    eprintln!("extracted {found:?}");
    std::fs::write(path, serde_json::to_vec(&entries).unwrap()).unwrap();
}
