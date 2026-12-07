mod engine;
mod matchplay;
mod time;
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    routing::post,
    Json, Router,
};
use matchplay::Match;
use serde_json::{json, Value};
use std::{
    sync::{Arc, Mutex},
    time::Duration,
};
use tower_http::services::ServeDir;

type Shared = Arc<Mutex<Match>>;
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
            let (game, rev) = m.hint().map_err(err)?;
            (game.clone(), rev)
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
            let Some((game, level, rev)) = m.pending() else {
                continue;
            };
            (game.clone(), level, rev)
        };
        let result = tokio::task::spawn_blocking(move || game.best(level)).await;
        s.lock().unwrap().finish(rev, result.ok().flatten());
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
