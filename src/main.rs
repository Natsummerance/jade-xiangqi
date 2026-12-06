mod engine;
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    routing::post,
    Json, Router,
};
use engine::Game;
use serde_json::{json, Value};
use std::{
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tower_http::services::ServeDir;

struct Match {
    game: Game,
    config: Value,
    mode: String,
    side: String,
    level: u8,
    paused: bool,
    rev: u64,
    session: u64,
    ready: Instant,
    clock: [u64; 2],
    since: Instant,
    resigned: Option<String>,
}
type Shared = Arc<Mutex<Match>>;
fn index(v: &Value) -> usize {
    if v["turn"] == "b" {
        1
    } else {
        0
    }
}
impl Match {
    fn new(c: Value, rev: u64) -> Result<Self, String> {
        let mode = c["mode"].as_str().unwrap_or("pve");
        let side = c["side"].as_str().unwrap_or("r");
        if !matches!(mode, "pve" | "pvp" | "cvc") || !matches!(side, "r" | "b") {
            return Err("invalid mode or side".into());
        }
        let game = Game::new(c.clone())?;
        Ok(Self {
            game,
            mode: mode.into(),
            side: side.into(),
            level: c["level"].as_u64().unwrap_or(2).clamp(1, 5) as u8,
            config: c,
            paused: false,
            rev,
            session: rev,
            ready: Instant::now() + Duration::from_millis(1900),
            since: Instant::now(),
            clock: [0; 2],
            resigned: None,
        })
    }
    fn cpu(&self, v: &Value) -> bool {
        self.mode == "cvc" || (self.mode == "pve" && v["turn"] != self.side)
    }
    fn elapsed(&self, v: &Value) -> [u64; 2] {
        let mut times = self.clock;
        if self.rev != 1 && !self.paused && v["winner"].is_null() && self.resigned.is_none() {
            times[index(v)] += self.since.elapsed().as_millis() as u64;
        }
        times
    }
    fn snapshot(&self) -> Value {
        let mut v = self.game.view();
        v["clock"] = json!(self.elapsed(&v));
        v["cpu"] = json!(self.cpu(&v));
        v["mode"] = json!(self.mode);
        v["side"] = json!(self.side);
        v["level"] = json!(self.level);
        v["paused"] = json!(self.paused);
        v["rev"] = json!(self.rev);
        v["session"] = json!(self.session);
        v["config"] = self.config.clone();
        if let Some(side) = &self.resigned {
            v["winner"] = json!(side);
            v["legal"] = json!([]);
        }
        v
    }
    fn changed(&mut self) {
        self.since = Instant::now();
        self.rev += 1;
        self.ready =
            self.since + Duration::from_millis(if self.mode == "cvc" { 2900 } else { 2050 });
    }
    fn act(&mut self, c: &Value) -> Result<Value, String> {
        let action = c["action"].as_str().unwrap_or("state");
        if action == "state" {
            if c["since"].as_u64() == Some(self.rev) {
                return Ok(json!({"same":true}));
            }
            return Ok(self.snapshot());
        }
        if c.get("rev").is_some() && c["rev"].as_u64() != Some(self.rev) {
            return Err("stale".into());
        }
        let v = self.snapshot();
        let times = self.elapsed(&v);
        match action {
            "start" => {
                *self = Self::new(c["config"].clone(), self.rev + 1)?;
                return Ok(self.snapshot());
            }
            "undo" => {
                if !self.game.undo() {
                    return Err("empty".into());
                }
                if self.mode == "pve" && self.game.view()["turn"] != self.side {
                    self.game.undo();
                }
                self.resigned = None;
                if self.mode == "cvc" {
                    self.paused = true
                }
            }
            _ if !v["winner"].is_null() => return Err("over".into()),
            "pause" => {
                self.paused = c["paused"].as_bool().ok_or("paused")?;
            }
            _ if self.paused => return Err("paused".into()),
            "resign" if !self.cpu(&v) => {
                self.resigned = Some(if v["turn"] == "r" { "b" } else { "r" }.into())
            }
            "move" if !self.cpu(&v) => {
                let coord = |k: &str| {
                    c[k].as_u64()
                        .filter(|n| *n < 90)
                        .map(|n| n as usize)
                        .ok_or("coordinate")
                };
                self.game.play(coord("from")?, coord("to")?)?;
            }
            _ => return Err("invalid action or computer turn".into()),
        }
        self.clock = times;
        self.changed();
        Ok(self.snapshot())
    }
}
type Reply = Result<Json<Value>, (StatusCode, Json<Value>)>;
fn err(s: impl Into<String>) -> (StatusCode, Json<Value>) {
    (StatusCode::BAD_REQUEST, Json(json!({"error":s.into()})))
}
async fn api(State(s): State<Shared>, headers: HeaderMap, Json(c): Json<Value>) -> Reply {
    let host = headers
        .get("host")
        .and_then(|x| x.to_str().ok())
        .unwrap_or_default();
    if !matches!(host.split(':').next(), Some("127.0.0.1" | "localhost"))
        || headers
            .get("origin")
            .is_some_and(|h| *h != format!("http://{host}"))
    {
        return Err(err("local origin only"));
    }
    if c["action"] == "hint" {
        let (game, rev) = {
            let m = s.lock().unwrap();
            let v = m.snapshot();
            if m.mode != "pve" || m.cpu(&v) || m.paused || !v["winner"].is_null() {
                return Err(err("hint unavailable"));
            }
            (m.game.clone(), m.rev)
        };
        let mv = tokio::task::spawn_blocking(move || game.best(4))
            .await
            .map_err(|_| err("search"))?;
        return Ok(Json(json!({"hint":mv,"rev":rev})));
    }
    let result = s.lock().unwrap().act(&c);
    result.map(Json).map_err(err)
}
async fn computer(s: Shared) {
    loop {
        tokio::time::sleep(Duration::from_millis(100)).await;
        let (game, level, rev) = {
            let m = s.lock().unwrap();
            if m.paused || m.mode == "pvp" || m.resigned.is_some() || Instant::now() < m.ready {
                continue;
            }
            let v = m.game.view();
            if !m.cpu(&v) || !v["winner"].is_null() {
                continue;
            }
            (m.game.clone(), m.level, m.rev)
        };
        let result = tokio::task::spawn_blocking(move || game.best(level)).await;
        let mut m = s.lock().unwrap();
        if m.rev != rev {
            continue;
        }
        let times = m.elapsed(&m.game.view());
        if let Ok(Some((f, t))) = result {
            if m.game.play(f, t).is_ok() {
                m.clock = times;
                m.changed();
                continue;
            }
        }
        m.paused = true;
        m.changed();
    }
}
#[tokio::main]
async fn main() {
    let state = Arc::new(Mutex::new(
        Match::new(
            json!({"variant":"standard","mode":"pve","level":2,"side":"r"}),
            1,
        )
        .unwrap(),
    ));
    let port = std::env::var("JADE_PORT")
        .unwrap_or("3210".into())
        .parse::<u16>()
        .unwrap();
    let app = Router::new()
        .route("/api", post(api))
        .with_state(state.clone())
        .fallback_service(ServeDir::new(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/web/dist"
        )));
    let listener = tokio::net::TcpListener::bind(("127.0.0.1", port))
        .await
        .unwrap();
    tokio::spawn(computer(state));
    println!("弈山河  http://127.0.0.1:{port}");
    axum::serve(listener, app).await.unwrap();
}
