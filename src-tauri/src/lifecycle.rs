use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager, State};

#[derive(Default)]
pub struct CloseGuard(AtomicBool);

impl CloseGuard {
    pub fn enabled(&self) -> bool {
        self.0.load(Ordering::SeqCst)
    }
}

#[tauri::command]
pub fn enable_close_guard(guard: State<'_, CloseGuard>) {
    guard.0.store(true, Ordering::SeqCst);
}

#[tauri::command]
pub fn finish_close(app: AppHandle, guard: State<'_, CloseGuard>) {
    guard.0.store(false, Ordering::SeqCst);
    app.exit(0);
}

pub fn handle_event(app: &AppHandle, event: tauri::RunEvent) {
    if !app.state::<CloseGuard>().enabled() {
        return;
    }
    match event {
        tauri::RunEvent::WindowEvent {
            event: tauri::WindowEvent::CloseRequested { api, .. },
            ..
        } => {
            api.prevent_close();
            let _ = app.emit("markis-close-requested", ());
        }
        tauri::RunEvent::ExitRequested { api, .. } => {
            api.prevent_exit();
            let _ = app.emit("markis-close-requested", ());
        }
        _ => {}
    }
}
