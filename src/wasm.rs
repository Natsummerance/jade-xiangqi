#![cfg(target_arch = "wasm32")]
mod engine;
mod matchplay;
mod time;

use rand::{rngs::StdRng, SeedableRng};
fn game_rng() -> StdRng {
    #[link(wasm_import_module = "env")]
    extern "C" {
        fn seed_random(data: *mut u8, len: usize);
    }
    let mut seed = [0; 32];
    // SAFETY: the host synchronously fills exactly this slice using Web Crypto.
    unsafe { seed_random(seed.as_mut_ptr(), seed.len()) };
    StdRng::from_seed(seed)
}

use matchplay::Match;
use serde_json::{json, Value};
use std::cell::RefCell;

#[derive(Default)]
struct Engine {
    bytes: Vec<u8>,
    table: Option<Match>,
}

thread_local! {
    static ENGINE: RefCell<Engine> = RefCell::new(Engine::default());
}

// Simple single-flight UTF-8 ABI. Rust owns all allocations. The host writes
// to the input buffer before dispatch and reads the response before reserve.
#[no_mangle]
pub extern "C" fn reserve(len: usize) -> *mut u8 {
    ENGINE.with_borrow_mut(|engine| {
        engine.bytes.resize(len, 0);
        engine.bytes.as_mut_ptr()
    })
}

impl Engine {
    fn handle(&mut self) -> Result<Value, String> {
        let mut input: Value = serde_json::from_slice(&self.bytes).map_err(|e| e.to_string())?;
        let table = self.table.get_or_insert_with(|| {
            Match::from_checkpoint(input["saved"].take()).unwrap_or_else(|| {
                Match::new(
                    json!({"variant":"standard","mode":"pve","level":2,"side":"r"}),
                    1,
                )
                .expect("valid default game")
            })
        });
        table.request(&input["request"])
    }
}

#[no_mangle]
pub extern "C" fn dispatch() -> usize {
    ENGINE.with_borrow_mut(|engine| {
        let output = engine
            .handle()
            .unwrap_or_else(|error| json!({"error":error}));
        engine.bytes.clear();
        serde_json::to_writer(&mut engine.bytes, &output).expect("JSON value");
        engine.bytes.len()
    })
}

#[no_mangle]
pub extern "C" fn response() -> *const u8 {
    ENGINE.with_borrow(|engine| engine.bytes.as_ptr())
}
