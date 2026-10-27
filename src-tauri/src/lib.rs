mod lifecycle;
mod storage;
mod storage_commands;

use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        .manage(lifecycle::CloseGuard::default())
        .setup(|app| {
            let name = if cfg!(target_os = "windows") {
                "Markis"
            } else {
                "markis"
            };
            let directory = app.path().local_data_dir()?.join(name);
            app.manage(storage::StorageDirectory(directory));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            lifecycle::enable_close_guard,
            lifecycle::finish_close,
            storage_commands::load_documents,
            storage_commands::save_documents,
            storage_commands::load_settings,
            storage_commands::save_settings,
            storage_commands::save_image,
            storage_commands::load_image,
        ])
        .build(tauri::generate_context!())
        .expect("failed to build Markis")
        .run(lifecycle::handle_event);
}
