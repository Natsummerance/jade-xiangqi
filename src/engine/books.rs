use super::*;
use std::collections::HashSet;
type Line = (String, String, String, Vec<usize>);

fn valid((_, _, board, moves): &Line) -> bool {
    if board.len() != 90
        || moves.len() < 2
        || moves.len() % 2 != 0
        || moves.iter().any(|&i| i >= 90)
    {
        return false;
    }
    let pieces: Vec<_> = board
        .chars()
        .map(|c| {
            if c == '.' {
                Value::Null
            } else {
                json!(format!(
                    "{}{}",
                    if c.is_uppercase() { 'r' } else { 'b' },
                    c.to_ascii_uppercase()
                ))
            }
        })
        .collect();
    let turn = if board.as_bytes()[moves[0]].is_ascii_uppercase() {
        "r"
    } else {
        "b"
    };
    let Ok(mut g) = Game::new(json!({"variant":"standard","board":pieces,"turn":turn})) else {
        return false;
    };
    moves
        .as_chunks::<2>()
        .0
        .iter()
        .all(|pair| g.play(pair[0], pair[1]).is_ok())
}

#[test]
#[ignore = "batch validation of classic lines"]
fn import_books() {
    let dest = "web/src/data/classics.json";
    let path = std::env::var("JADE_IMPORT").ok();
    let lines: Vec<Line> =
        serde_json::from_slice(&std::fs::read(path.as_deref().unwrap_or(dest)).unwrap()).unwrap();
    let total = lines.len();
    let mut seen = HashSet::new();
    let mut ok: Vec<_> = lines
        .into_iter()
        .filter(|line| seen.insert((line.2.clone(), line.3.clone())) && valid(line))
        .collect();
    ok.sort_by(|a, b| (&a.0, &a.1).cmp(&(&b.0, &b.1)));
    eprintln!("Kept {} of {} lines", ok.len(), total);
    if path.is_some() {
        std::fs::write(dest, serde_json::to_vec(&ok).unwrap()).unwrap()
    } else {
        assert_eq!(ok.len(), total)
    }
}
