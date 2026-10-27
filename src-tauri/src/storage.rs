use rusqlite::{Connection, params};
use serde_json::{Map, Value};
use std::{fs, path::PathBuf, time::Duration};
use uuid::Uuid;

pub struct StorageDirectory(pub PathBuf);

pub struct Database {
    connection: Connection,
    directory: PathBuf,
}

impl Database {
    pub fn open(directory: PathBuf) -> Result<Self, String> {
        fs::create_dir_all(directory.join("images")).map_err(|error| error.to_string())?;
        let connection =
            Connection::open(directory.join("markis.db")).map_err(|error| error.to_string())?;
        connection
            .busy_timeout(Duration::from_secs(5))
            .map_err(|error| error.to_string())?;
        connection
            .execute_batch(
                "CREATE TABLE IF NOT EXISTS documents (
                collection TEXT NOT NULL,
                id TEXT NOT NULL,
                data TEXT NOT NULL,
                PRIMARY KEY (collection, id)
            );
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY NOT NULL,
                value TEXT NOT NULL
            );",
            )
            .map_err(|error| error.to_string())?;
        Ok(Self {
            connection,
            directory,
        })
    }

    fn validate_collection(collection: &str) -> Result<(), String> {
        match collection {
            "notes" | "groups" | "boards" => Ok(()),
            _ => Err("Unknown document collection".into()),
        }
    }

    pub fn load_documents(&self, collection: &str) -> Result<Vec<Value>, String> {
        Self::validate_collection(collection)?;
        let mut statement = self
            .connection
            .prepare("SELECT data FROM documents WHERE collection = ?1 ORDER BY rowid")
            .map_err(|error| error.to_string())?;
        let rows = statement
            .query_map([collection], |row| row.get::<_, String>(0))
            .map_err(|error| error.to_string())?;
        rows.map(|row| {
            let data = row.map_err(|error| error.to_string())?;
            serde_json::from_str(&data).map_err(|error| error.to_string())
        })
        .collect()
    }

    pub fn save_documents(
        &mut self,
        collection: &str,
        documents: Vec<Value>,
    ) -> Result<(), String> {
        Self::validate_collection(collection)?;
        let transaction = self
            .connection
            .transaction()
            .map_err(|error| error.to_string())?;
        transaction
            .execute("DELETE FROM documents WHERE collection = ?1", [collection])
            .map_err(|error| error.to_string())?;
        for document in documents {
            let id = document
                .get("id")
                .and_then(Value::as_str)
                .filter(|id| !id.is_empty())
                .ok_or("Document ID is required")?;
            transaction
                .execute(
                    "INSERT INTO documents (collection, id, data) VALUES (?1, ?2, ?3)",
                    params![collection, id, document.to_string()],
                )
                .map_err(|error| error.to_string())?;
        }
        transaction.commit().map_err(|error| error.to_string())
    }

    pub fn load_settings(&self) -> Result<Map<String, Value>, String> {
        let mut statement = self
            .connection
            .prepare("SELECT key, value FROM settings")
            .map_err(|error| error.to_string())?;
        let rows = statement
            .query_map([], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
            })
            .map_err(|error| error.to_string())?;
        rows.map(|row| {
            let (key, value) = row.map_err(|error| error.to_string())?;
            Ok((
                key,
                serde_json::from_str(&value).map_err(|error| error.to_string())?,
            ))
        })
        .collect()
    }

    pub fn save_settings(&mut self, settings: Map<String, Value>) -> Result<(), String> {
        let transaction = self
            .connection
            .transaction()
            .map_err(|error| error.to_string())?;
        transaction
            .execute("DELETE FROM settings", [])
            .map_err(|error| error.to_string())?;
        for (key, value) in settings {
            transaction
                .execute(
                    "INSERT INTO settings (key, value) VALUES (?1, ?2)",
                    params![key, value.to_string()],
                )
                .map_err(|error| error.to_string())?;
        }
        transaction.commit().map_err(|error| error.to_string())
    }

    pub fn save_image(&self, bytes: &[u8]) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();
        let path = self.directory.join("images").join(&id);
        let mut file = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(path)
            .map_err(|error| error.to_string())?;
        std::io::Write::write_all(&mut file, bytes).map_err(|error| error.to_string())?;
        file.sync_all().map_err(|error| error.to_string())?;
        Ok(id)
    }

    pub fn load_image(&self, id: &str) -> Result<Vec<u8>, String> {
        let id = Uuid::parse_str(id).map_err(|_| "Invalid image ID")?;
        fs::read(self.directory.join("images").join(id.to_string()))
            .map_err(|error| error.to_string())
    }
}

#[cfg(test)]
#[path = "storage_tests.rs"]
mod tests;
