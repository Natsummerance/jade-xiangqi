//! Bounded checking-line proof. The defender may interpose, capture, or
//! counter-check. Every legal defence must lose before a line is accepted.
use super::*;

impl Game {
    pub(super) fn forcing_line(&self, ms: u64, max_steps: u8) -> Option<Vec<Move>> {
        if self.config["variant"] != "standard"
            || self.config["rules"] != json!({})
            || self.rules.hidden
        {
            return None;
        }
        let deadline = Instant::now() + Duration::from_millis(ms);
        let mut state = self.clone();
        let attacker = state.pos.turn;
        for steps in (1..=max_steps).step_by(2) {
            let Some(result) = state.prove_checks(attacker, steps, deadline) else {
                break;
            };
            if result.is_some() {
                return result;
            }
        }
        None
    }

    // None on the outside means timeout; the caller cannot count it as a
    // refutation or as a win. The representative line is the longest defence.
    fn prove_checks(
        &mut self,
        attacker: u8,
        left: u8,
        limit: Instant,
    ) -> Option<Option<Vec<Move>>> {
        if Instant::now() >= limit {
            return None;
        }
        let mut moves = self.pos.moves(&self.rules);
        if let Some(winner) = self.outcome(&moves) {
            return Some((winner == label(attacker)).then(Vec::new));
        }
        if left == 0 {
            return Some(None);
        }
        let attack = self.pos.turn == attacker;
        let mut longest = None::<Vec<Move>>;
        if attack {
            moves.retain(|&m| {
                let child = self.pos.after(m, 0);
                child.threatened(child.turn, &self.rules)
            });
        }
        order(&self.pos, &self.rules, &mut moves, None);
        for mv in moves {
            let child = self.pos.after(mv, 0);
            let previous = self.pos;
            self.history.push(History {
                before: previous,
                mv,
                revealed: 0,
                gave_check: attack || child.threatened(child.turn, &self.rules),
            });
            self.pos = child;
            let result = self.prove_checks(attacker, left - 1, limit);
            self.pos = previous;
            self.history.pop();
            if let Some(mut line) = result? {
                line.insert(0, mv);
                if attack {
                    return Some(Some(line));
                }
                if longest.as_ref().is_none_or(|v| v.len() < line.len()) {
                    longest = Some(line)
                }
            } else if !attack {
                return Some(None);
            }
        }
        Some(longest)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn check_proof_and_search_do_not_read_a_solution() {
        let mut g = Game::new(json!({"mode":"pvp"})).unwrap();
        assert!(g.forcing_line(40, 3).is_none());
        let mut board = vec![Value::Null; 90];
        for (square, piece) in [(4, "bK"), (86, "rK"), (28, "rR"), (16, "rR"), (21, "bA")] {
            board[square] = json!(piece)
        }
        g = Game::new(json!({"variant":"standard","board":board})).unwrap();
        let before = g.view();
        assert_eq!(g.forcing_line(100, 5), Some(vec![(28, 1)]));
        let result = g.forecast(55, 3);
        assert_eq!(result["lines"][0]["forcedWinPlies"], 1);
        assert_eq!(result["lines"][0]["pv"], json!([[28, 1]]));
        assert_eq!(before, g.view());
    }
    #[test]
    fn capture_frontier_preserves_legal_captures_and_stalemate() {
        let mut g = Game::new(json!({})).unwrap();
        for n in 0..80 {
            let all = g.pos.moves(&g.rules);
            let cut = g.pos.generate(&g.rules, true);
            assert_eq!(cut.is_empty(), all.is_empty());
            let captures = |moves: &[Move]| {
                moves
                    .iter()
                    .copied()
                    .filter(|&m| capture(&g.pos, m) != 0)
                    .collect::<Vec<_>>()
            };
            assert_eq!(captures(&all), captures(&cut));
            if all.is_empty() {
                break;
            }
            g.pos = g.pos.after(all[(17 * n + 1) % all.len()], 0)
        }
    }
}
