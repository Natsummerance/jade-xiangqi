#[cfg(not(target_arch = "wasm32"))]
pub(crate) use std::time::Instant;

// wasm32-unknown-unknown has no OS clock. Use the worker's monotonic clock
// for the same search deadlines and game clocks used by the native engine.
#[cfg(target_arch = "wasm32")]
pub(crate) use std::time::Duration as Instant;
#[cfg(target_arch = "wasm32")]
pub(crate) trait WorkerTime {
    fn now() -> Self;
    fn elapsed(&self) -> Self;
}
#[cfg(target_arch = "wasm32")]
impl WorkerTime for Instant {
    fn now() -> Self {
        #[link(wasm_import_module = "env")]
        extern "C" {
            fn now_ms() -> f64;
        }
        // SAFETY: the worker imports performance.now, in milliseconds.
        Self::from_secs_f64(unsafe { now_ms() } * 0.001)
    }
    fn elapsed(&self) -> Self {
        Self::now().saturating_sub(*self)
    }
}
