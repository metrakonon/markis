use crate::storage::{Database, StorageDirectory};
use serde_json::{Map, Value};
use std::path::PathBuf;
use tauri::{
    State,
    ipc::{InvokeBody, Request, Response},
};

async fn with_database<T: Send + 'static>(
    directory: PathBuf,
    operation: impl FnOnce(Database) -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(move || operation(Database::open(directory)?))
        .await
        .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn load_documents(
    directory: State<'_, StorageDirectory>,
    collection: String,
) -> Result<Vec<Value>, String> {
    with_database(directory.0.clone(), move |database| {
        database.load_documents(&collection)
    })
    .await
}

#[tauri::command]
pub async fn save_documents(
    directory: State<'_, StorageDirectory>,
    collection: String,
    documents: Vec<Value>,
) -> Result<(), String> {
    with_database(directory.0.clone(), move |mut database| {
        database.save_documents(&collection, documents)
    })
    .await
}

#[tauri::command]
pub async fn load_settings(
    directory: State<'_, StorageDirectory>,
) -> Result<Map<String, Value>, String> {
    with_database(directory.0.clone(), |database| database.load_settings()).await
}

#[tauri::command]
pub async fn save_settings(
    directory: State<'_, StorageDirectory>,
    settings: Map<String, Value>,
) -> Result<(), String> {
    with_database(directory.0.clone(), move |mut database| {
        database.save_settings(settings)
    })
    .await
}

#[tauri::command]
pub async fn save_image(
    directory: State<'_, StorageDirectory>,
    request: Request<'_>,
) -> Result<String, String> {
    let bytes = match request.body() {
        InvokeBody::Raw(bytes) => bytes.clone(),
        _ => return Err("Expected image bytes".into()),
    };
    with_database(directory.0.clone(), move |database| {
        database.save_image(&bytes)
    })
    .await
}

#[tauri::command]
pub async fn load_image(
    directory: State<'_, StorageDirectory>,
    id: String,
) -> Result<Response, String> {
    with_database(directory.0.clone(), move |database| {
        database.load_image(&id).map(Response::new)
    })
    .await
}
