mod file_drop;
mod lifecycle;
mod storage;
mod storage_commands;
mod web_links;

use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        .manage(lifecycle::CloseGuard::default())
        .manage(file_drop::DroppedFiles::default())
        .on_window_event(file_drop::handle_event)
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
            web_links::open_web_link,
            lifecycle::enable_close_guard,
            lifecycle::finish_close,
            storage_commands::load_documents,
            storage_commands::open_vault_folder,
            storage_commands::save_documents,
            storage_commands::load_settings,
            storage_commands::save_settings,
            storage_commands::save_image,
            storage_commands::load_image,
            file_drop::native_file_drop_enabled,
            file_drop::read_dropped_image,
        ])
        .build(tauri::generate_context!())
        .expect("failed to build Markis")
        .run(lifecycle::handle_event);
}
