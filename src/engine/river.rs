// Small CPU self-play agent. Policy scores legal edges, value is relative to the mover.
use super::*;
use serde::Serialize;
const F: usize = 16;
const H: usize = 12;
type Input = [f32; F];
#[derive(Clone, Serialize, Deserialize)]
struct Head {
    w: [Input; H],
    v: [f32; H],
}
impl Head {
    fn forward(&self, x: &Input) -> ([f32; H], f32) {
        let mut h = [0.; H];
        let mut y = 0.;
        for (i, a) in h.iter_mut().enumerate() {
            *a = self.w[i]
                .iter()
                .zip(x)
                .map(|(a, b)| a * b)
                .sum::<f32>()
                .tanh();
            y += self.v[i] * *a;
        }
        (h, y)
    }
    #[cfg(test)]
    fn fit(&mut self, x: &Input, delta: f32) {
        let (h, _) = self.forward(x);
        for (i, &a) in h.iter().enumerate() {
            let d = delta * self.v[i] * (1. - a * a);
            self.v[i] += delta * a;
            for (w, n) in self.w[i].iter_mut().zip(x) {
                *w += d * n
            }
        }
    }
}
#[derive(Clone, Serialize, Deserialize)]
struct Model {
    pi: Head,
    value: Head,
}
fn state(p: &Position, r: &Rules) -> Input {
    let mut x = [0.; F];
    x[0] = 1.;
    for (i, &c) in p.board.iter().enumerate() {
        if c == 0 {
            continue;
        }
        let s = if side(c) == p.turn { 1. } else { -1. };
        let k = ALL
            .as_bytes()
            .iter()
            .position(|a| *a == kind(c))
            .unwrap_or(0);
        x[k + 1] += s * 0.4;
        let (f, y) = xy(i);
        let advance = if side(c) == BLACK { y } else { 9 - y };
        x[8] += s * (4 - (f - 4).abs()) as f32 * 0.04;
        x[9] += s * advance as f32 * 0.025;
        if advance > 4 {
            x[10] += s * 0.2
        }
        x[11] += 0.03;
        if kind(c) == b'P' && advance >= 5 {
            x[12] += s * 0.3
        }
    }
    x[13] = (evaluate(p, r) as f32 / 700.).tanh();
    x[14] = p.threatened(p.turn, r) as u8 as f32;
    x[15] = (p.king(p.turn) % 9 == 4) as u8 as f32;
    x
}
fn edge(p: &Position, r: &Rules, m: Move) -> Input {
    let mut x = [0.; F];
    x[0] = 1.;
    let c = p.board[m.0];
    let t = p.board[m.1];
    let (a, b) = xy(m.0);
    let (f, y) = xy(m.1);
    let k = ALL
        .as_bytes()
        .iter()
        .position(|a| *a == kind(c))
        .unwrap_or(0);
    x[1 + k] = 1.;
    x[8] = (t != 0) as u8 as f32;
    x[9] = (price(t, r) as f32 / 950.).min(2.);
    let child = p.after(m, 0);
    x[10] = child.threatened(other(p.turn), r) as u8 as f32;
    x[11] = (y - b) as f32 * forward(p.turn) as f32 / 5.;
    x[12] = ((a - 4).abs() - (f - 4).abs()) as f32 / 4.;
    // A piece that runs into a recapture is quite different from a free capture.
    x[13] = if child.attacked(m.1, p.turn, r, false) {
        (price(c, r) as f32 / 950.).min(1.)
    } else {
        0.
    };
    let (kx, ky) = xy(p.king(other(p.turn)).min(89));
    x[14] = 1. - ((kx - f).abs() + (ky - y).abs()) as f32 / 12.;
    x[15] = (kx == f || ky == y) as u8 as f32;
    x
}
fn logit(net: &Model, x: &Input) -> f32 {
    net.pi.forward(x).1 + 1.2 * x[9] + 0.45 * x[10]
}
struct Branch {
    m: Move,
    prior: f32,
    n: u32,
    total: f32,
    child: Option<Box<Node>>,
}
#[derive(Default)]
struct Node {
    edges: Vec<Branch>,
    n: u32,
}
impl Node {
    fn visit(&mut self, p: Position, r: &Rules, net: &Model, depth: u8) -> f32 {
        if depth >= 40 {
            return 0.;
        }
        if self.n == 0 {
            let moves = p.moves(r);
            if moves.is_empty() {
                return -1.;
            }
            if insufficient(&p, r) {
                return 0.;
            }
            self.n = 1;
            let mut norm = 0.;
            for m in moves {
                let x = edge(&p, r, m);
                let prior = (logit(net, &x)).clamp(-8., 8.).exp();
                norm += prior;
                self.edges.push(Branch {
                    m,
                    prior,
                    n: 0,
                    total: 0.,
                    child: None,
                })
            }
            for e in &mut self.edges {
                e.prior /= norm
            }
            let x = state(&p, r);
            return 0.68 * net.value.forward(&x).1.tanh() + 0.32 * x[13];
        }
        let bonus = 1.55 * (self.n as f32).sqrt();
        let score = |e: &Branch| e.total / e.n.max(1) as f32 + bonus * e.prior / (1 + e.n) as f32;
        let e = self
            .edges
            .iter_mut()
            .max_by(|a, b| score(a).total_cmp(&score(b)))
            .unwrap();
        let v =
            -e.child
                .get_or_insert_with(Default::default)
                .visit(p.after(e.m, 0), r, net, depth + 1);
        e.total += v;
        e.n += 1;
        self.n += 1;
        v
    }
}
pub(super) fn search(p: Position, r: &Rules, n: u32) -> HashMap<Move, (u32, f32)> {
    static NET: std::sync::OnceLock<Model> = std::sync::OnceLock::new();
    let net = NET.get_or_init(|| {
        serde_json::from_str(include_str!("../../models/river.json")).expect("river weights")
    });
    let mut root = Node::default();
    for _ in 0..=n {
        root.visit(p, r, net, 0);
    }
    root.edges
        .into_iter()
        .map(|e| (e.m, (e.n, e.total / e.n.max(1) as f32)))
        .collect()
}
#[cfg(test)]
mod learn {
    use super::*;
    type Sample = (Input, Vec<(Input, f32)>, f32);
    fn episode(net: &Model, seed: u64, sim: u32) -> (Vec<Sample>, bool) {
        let mut rng = rand::rngs::StdRng::seed_from_u64(seed);
        let mut g = Game::new(json!({})).unwrap();
        if !seed.is_multiple_of(3) {
            for p in &mut g.pos.board {
                if *p != 0 && kind(*p) != b'K' && rng.gen_bool(0.65) {
                    *p = 0
                }
            }
            if g.pos.threatened(BLACK, &g.rules) || g.pos.threatened(0, &g.rules) {
                g.pos = Position::start()
            }
        }
        let mut samples = Vec::new();
        for ply in 0..160 {
            let p = g.pos;
            let r = &g.rules;
            if g.outcome(&p.moves(r)).is_some() {
                break;
            }
            let mut root = Node::default();
            root.visit(p, r, net, 0);
            if root.edges.is_empty() {
                break;
            }
            let mut noise: Vec<f32> = root
                .edges
                .iter()
                .map(|_| -rng.gen_range(0.0001f32..1.).ln())
                .collect();
            let sum: f32 = noise.iter().sum();
            for (e, x) in root.edges.iter_mut().zip(noise.drain(..)) {
                e.prior = e.prior * 0.76 + 0.24 * x / sum
            }
            for _ in 0..sim {
                root.visit(p, r, net, 0);
            }
            let mut t = rng.gen_range(0..sim);
            let chosen = if ply < 26 || rng.gen_bool(0.10) {
                root.edges
                    .iter()
                    .find(|e| {
                        if t < e.n {
                            true
                        } else {
                            t -= e.n;
                            false
                        }
                    })
                    .unwrap()
            } else {
                root.edges.iter().max_by_key(|e| e.n).unwrap()
            };
            samples.push((
                state(&p, r),
                root.edges
                    .iter()
                    .map(|e| (edge(&p, r, e.m), e.n as f32 / sim as f32))
                    .collect(),
                if p.turn == 0 { 1. } else { -1. },
            ));
            g.play(chosen.m.0, chosen.m.1).unwrap();
        }
        let end = g.outcome(&g.pos.moves(&g.rules));
        let z = match end {
            Some("r") => 1.,
            Some("b") => -1.,
            _ => 0.,
        };
        for s in &mut samples {
            s.2 *= z
        }
        (samples, z != 0.)
    }
    fn fresh(rng: &mut rand::rngs::StdRng) -> Model {
        let mut init = || Head {
            w: std::array::from_fn(|_| std::array::from_fn(|_| rng.gen_range(-0.21..0.21))),
            v: std::array::from_fn(|_| rng.gen_range(-0.2..0.2)),
        };
        Model {
            pi: init(),
            value: init(),
        }
    }

    // Play both colours from identical, previously unseen opening seeds.
    // Both players share handcrafted priors, leaf mixing and the same simulation budget.
    #[test]
    #[ignore = "opt-in paired policy benchmark"]
    fn paired_river() {
        if std::env::var_os("JADE_ARENA").is_none() {
            return;
        }
        let before = fresh(&mut rand::rngs::StdRng::seed_from_u64(20261208));
        let after: Model = serde_json::from_str(include_str!("../../models/river.json")).unwrap();
        let mut results = [0usize; 3];
        let seeds = if std::env::var("JADE_ARENA").as_deref() == Ok("holdout") {
            910000..910100
        } else {
            810000..810050
        };
        for seed in seeds {
            let mut rng = rand::rngs::StdRng::seed_from_u64(seed);
            let mut initial = Game::new(json!({})).unwrap();
            for _ in 0..10 {
                let mv = *initial.pos.moves(&initial.rules).choose(&mut rng).unwrap();
                initial.play(mv.0, mv.1).unwrap();
            }
            for color in [0, BLACK] {
                let mut g = initial.clone();
                for _ in 0..160 {
                    if g.outcome(&g.pos.moves(&g.rules)).is_some() {
                        break;
                    }
                    let net = if g.pos.turn == color { &after } else { &before };
                    let mut tree = Node::default();
                    for _ in 0..=80 {
                        tree.visit(g.pos, &g.rules, net, 0);
                    }
                    let mv = tree.edges.iter().max_by_key(|e| e.n).unwrap().m;
                    g.play(mv.0, mv.1).unwrap();
                }
                let score = match g.outcome(&g.pos.moves(&g.rules)) {
                    Some("draw") | None => 1,
                    Some(w) if w == label(color) => 2,
                    _ => 0,
                };
                results[score] += 1;
            }
        }
        eprintln!(
            "Trained vs initial weights W/D/L = {}/{}/{}",
            results[2], results[1], results[0]
        );
    }

    #[test]
    #[ignore = "explicit training run"]
    fn train_river() {
        if std::env::var_os("JADE_TRAIN").is_none() {
            return;
        }
        let mut rng = rand::rngs::StdRng::seed_from_u64(20261208);
        let mut net = fresh(&mut rng);
        let mut runs = vec![];
        for generation in 0..64 {
            let mut samples = Vec::new();
            let mut decisive = 0;
            std::thread::scope(|scope| {
                let agent = &net;
                let handles: Vec<_> = (0..6)
                    .map(|j| {
                        scope.spawn(move || {
                            (0..10)
                                .map(|i| episode(agent, 100000 + generation * 60 + j * 10 + i, 80))
                                .collect::<Vec<_>>()
                        })
                    })
                    .collect();
                for h in handles {
                    for (s, win) in h.join().unwrap() {
                        samples.extend(s);
                        decisive += win as usize;
                    }
                }
            });
            samples.shuffle(&mut rng);
            let mut loss = 0.;
            let mut policy = 0.;
            for (x, pi, z) in &samples {
                let val = net.value.forward(x).1.tanh();
                loss += (val - z).powi(2);
                net.value.fit(x, 0.004 * (z - val) * (1. - val * val));
                let pred: Vec<_> = pi
                    .iter()
                    .map(|(a, _)| logit(&net, a).clamp(-8., 8.).exp())
                    .collect();
                let total: f32 = pred.iter().sum();
                for ((a, target), pred) in pi.iter().zip(pred) {
                    let prob = pred / total;
                    policy -= target * prob.ln();
                    net.pi.fit(a, 0.003 * (target - prob));
                }
            }
            let report = json!({"generation":generation+1,"games":60,"decisive":decisive,"positions":samples.len(),"mse":loss/samples.len()as f32,"policy_ce":policy/samples.len()as f32});
            eprintln!("{report}");
            runs.push(report);
            std::fs::write("models/river.json", serde_json::to_vec(&net).unwrap()).unwrap();
            std::fs::write(
                "models/training.json",
                serde_json::to_vec_pretty(&runs).unwrap(),
            )
            .unwrap();
        }
    }
}
