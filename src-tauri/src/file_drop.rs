use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Emitter, Manager, State, ipc::Response};

#[derive(Default)]
pub struct DroppedFiles(Mutex<HashMap<String, PathBuf>>);

pub fn handle_event(window: &tauri::Window, event: &tauri::WindowEvent) {
    if !cfg!(target_os = "linux") {
        return;
    }
    let tauri::WindowEvent::DragDrop(tauri::DragDropEvent::Drop { paths, position }) = event else {
        return;
    };
    let state = window.state::<DroppedFiles>();
    let Ok(mut allowed) = state.0.lock() else {
        return;
    };
    allowed.clear();
    let files: Vec<_> = paths
        .iter()
        .filter_map(|path| {
            let name = path.file_name()?.to_str()?;
            let extension = path.extension()?.to_str()?.to_ascii_lowercase();
            let mime = match extension.as_str() {
                "png" => "image/png",
                "jpg" | "jpeg" => "image/jpeg",
                "webp" => "image/webp",
                _ => return None,
            };
            let token = uuid::Uuid::new_v4().to_string();
            allowed.insert(token.clone(), path.clone());
            Some(serde_json::json!({ "token": token, "name": name, "mime": mime }))
        })
        .collect();
    drop(allowed);
    let _ = window.emit(
        "markis-file-drop",
        serde_json::json!({
            "files": files,
            "x": position.x,
            "y": position.y,
        }),
    );
}

#[tauri::command]
pub fn native_file_drop_enabled() -> bool {
    cfg!(target_os = "linux")
}

#[tauri::command]
pub async fn read_dropped_image(
    state: State<'_, DroppedFiles>,
    token: String,
) -> Result<Response, String> {
    let path = state
        .0
        .lock()
        .map_err(|_| "Could not access dropped image.")?
        .remove(&token)
        .ok_or("Dropped image is no longer available.")?;
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::read(path)
            .map(Response::new)
            .map_err(|_| "Could not read dropped image.".into())
    })
    .await
    .map_err(|_| "Could not read dropped image.")?
}
