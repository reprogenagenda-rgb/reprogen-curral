#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use rusqlite::{Connection, OptionalExtension, params};
use tauri::Manager;

fn open_db(app: &tauri::AppHandle) -> Result<Connection, String> {
    let dir = app.path().app_local_data_dir().map_err(|e|e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e|e.to_string())?;
    let db = Connection::open(dir.join("central.sqlite3")).map_err(|e|e.to_string())?;
    db.execute_batch("CREATE TABLE IF NOT EXISTS cache (owner TEXT NOT NULL, slot TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(owner,slot));").map_err(|e|e.to_string())?;
    Ok(db)
}

#[tauri::command]
fn central_cache(app: tauri::AppHandle, owner: String, slot: String, payload: Option<String>) -> Result<Option<String>,String> {
    if owner.is_empty() || slot.is_empty() {return Err("Conta ou base ausente".into())}
    let db = open_db(&app)?;
    if let Some(value)=payload {
        db.execute("INSERT INTO cache(owner,slot,payload) VALUES(?1,?2,?3) ON CONFLICT(owner,slot) DO UPDATE SET payload=excluded.payload",params![owner,slot,value]).map_err(|e|e.to_string())?;
        return Ok(None)
    }
    db.query_row("SELECT payload FROM cache WHERE owner=?1 AND slot=?2",params![owner,slot],|r|r.get(0)).optional().map_err(|e|e.to_string())
}
#[tauri::command]
fn open_update(run: String) -> Result<(), String> {
    let id = run.parse::<u64>().map_err(|_| "ID inválido".to_string())?;
    let url = format!("https://github.com/reprogenagenda-rgb/reprogen-curral/actions/runs/{id}");
    std::process::Command::new("explorer.exe").arg(url).spawn().map(|_| ()).map_err(|e| e.to_string())
}
fn main(){
    tauri::Builder::default().invoke_handler(tauri::generate_handler![central_cache, open_update])
        .run(tauri::generate_context!()).expect("Falha ao iniciar a Central");
}
