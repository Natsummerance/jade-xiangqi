//! Shared turn, clock, revision, undo and computer-move policy for native and browser play.
#[cfg(target_arch = "wasm32")]
use crate::time::WorkerTime;
use crate::{engine::Game, time::Instant};
use serde_json::{json, Value};
use std::time::Duration;

pub(crate) struct Match {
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
fn index(v: &Value) -> usize {
    if v["turn"] == "b" {
        1
    } else {
        0
    }
}
impl Match {
    pub(crate) fn new(c: Value, rev: u64) -> Result<Self, String> {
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
    #[cfg(not(target_arch = "wasm32"))]
    pub(crate) fn restore(v: Value) -> Result<Self, String> {
        let mut m = Self::new(v["config"].clone(), v["rev"].as_u64().ok_or("revision")?)?;
        for step in v["history"].as_array().ok_or("history")? {
            m.game.play(
                step["from"].as_u64().ok_or("from")? as usize,
                step["to"].as_u64().ok_or("to")? as usize,
            )?;
        }
        let snapshot = m.game.view();
        if snapshot["board"] != v["board"] || snapshot["turn"] != v["turn"] {
            return Err("snapshot mismatch".into());
        }
        if snapshot["winner"].is_null() {
            m.resigned = v["winner"].as_str().map(String::from);
        }
        m.clock = serde_json::from_value(v["clock"].clone()).map_err(|_| "clock")?;
        m.session = v["session"].as_u64().ok_or("session")?;
        m.paused = v["paused"] == true;
        Ok(m)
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
    pub(crate) fn act(&mut self, c: &Value) -> Result<Value, String> {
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

    #[cfg(not(target_arch = "wasm32"))]
    pub(crate) fn analysis(&self) -> (Game, u64) {
        (self.game.clone(), self.rev)
    }
    pub(crate) fn hint(&self) -> Result<(&Game, u64), String> {
        let v = self.snapshot();
        if self.mode != "pve" || self.cpu(&v) || self.paused || !v["winner"].is_null() {
            return Err("hint unavailable".into());
        }
        Ok((&self.game, self.rev))
    }

    pub(crate) fn pending(&self) -> Option<(&Game, u8, u64)> {
        if self.paused
            || self.mode == "pvp"
            || self.resigned.is_some()
            || Instant::now() < self.ready
        {
            return None;
        }
        let v = self.game.view();
        (self.cpu(&v) && v["winner"].is_null()).then_some((&self.game, self.level, self.rev))
    }

    pub(crate) fn finish(&mut self, rev: u64, result: Option<(usize, usize)>) {
        if self.rev != rev {
            return;
        }
        let times = self.elapsed(&self.game.view());
        if let Some((f, t)) = result {
            if self.game.play(f, t).is_ok() {
                self.clock = times;
                self.changed();
                return;
            }
        }
        self.paused = true;
        self.changed();
    }
}

#[cfg(target_arch = "wasm32")]
impl Match {
    pub(crate) fn from_checkpoint(data: Value) -> Option<Self> {
        #[derive(serde::Deserialize)]
        struct Saved {
            config: Value,
            game: Value,
            rev: u64,
            session: u64,
            paused: bool,
            resigned: Option<String>,
            clock: [u64; 2],
        }
        let saved: Saved = serde_json::from_value(data).ok()?;
        if saved.session == 0
            || saved.session > saved.rev
            || saved.rev > 9_007_199_254_740_990
            || saved.clock.iter().any(|&t| t > 9_007_199_254_740_990)
            || !matches!(saved.resigned.as_deref(), None | Some("r" | "b"))
        {
            return None;
        }
        let mut m = Self::new(saved.config, saved.rev).ok()?;
        m.game.restore(&saved.game)?;
        m.session = saved.session;
        m.paused = saved.paused;
        m.resigned = saved.resigned;
        m.clock = saved.clock;
        Some(m)
    }
    fn checkpoint(&self) -> Value {
        json!({
           "config": self.config, "game": self.game.checkpoint(),
           "rev": self.rev, "session": self.session, "paused": self.paused,
           "resigned": self.resigned, "clock": self.clock,
        })
    }

    // A single worker owns one match. Search on a poll only when its caller
    // has presented the preceding position. Heavy scenes, background tabs
    // and menu pauses therefore cannot silently skip a computer move.
    pub(crate) fn request(&mut self, c: &Value) -> Result<Value, String> {
        let rev = self.rev;
        let data = match c["action"].as_str() {
            Some("forecast") => {
                json!({"rev":rev,"forecast":self.game.forecast(c["ms"].as_u64().unwrap_or(140),6)})
            }
            Some("hint") => {
                let (game, rev) = self.hint()?;
                json!({"hint":game.best(4),"rev":rev})
            }
            Some("state") if c["since"].as_u64() == Some(rev) => {
                if let Some((game, level, rev)) = self.pending() {
                    let best = game.best(level);
                    self.finish(rev, best);
                }
                self.act(c)?
            }
            _ => self.act(c)?,
        };
        let mut reply = json!({"data":data});
        if self.rev != rev {
            reply["checkpoint"] = self.checkpoint();
        }
        Ok(reply)
    }
}
