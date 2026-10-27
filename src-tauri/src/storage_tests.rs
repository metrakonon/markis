use super::Database;
use serde_json::json;
use std::{fs, path::PathBuf};
use uuid::Uuid;

struct TestDirectory(PathBuf);

impl TestDirectory {
    fn new() -> Self {
        Self(std::env::temp_dir().join(format!("markis-storage-test-{}", Uuid::new_v4())))
    }

    fn open(&self) -> Database {
        Database::open(self.0.clone()).unwrap()
    }
}

impl Drop for TestDirectory {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

#[test]
fn documents_survive_reopening_with_rich_content_and_shared_references() {
    let directory = TestDirectory::new();
    let note = json!({"id":"note", "content":"Hello", "richContent":{"type":"doc", "attrs":{"drawingStrokes":[{"points":[{"x":1,"y":2}]}]}, "content":[{"type":"paragraph", "content":[{"type":"text", "text":"Hello", "marks":[{"type":"bold"}]}]}]}});
    let board = json!({"id":"board", "placements":[{"id":"placement", "noteId":"note", "autoHeight":true}], "strokes":[]});
    {
        let mut database = directory.open();
        database
            .save_documents("notes", vec![note.clone()])
            .unwrap();
        database
            .save_documents("boards", vec![board.clone()])
            .unwrap();
        database
            .save_documents("groups", vec![json!({"id":"group", "parentGroupId":null})])
            .unwrap();
    }
    let database = directory.open();
    assert_eq!(database.load_documents("notes").unwrap(), vec![note]);
    assert_eq!(database.load_documents("boards").unwrap(), vec![board]);
    assert_eq!(database.load_documents("groups").unwrap()[0]["id"], "group");
}

#[test]
fn replacing_a_collection_does_not_change_other_collections() {
    let directory = TestDirectory::new();
    let mut database = directory.open();
    database
        .save_documents("notes", vec![json!({"id":"one"}), json!({"id":"two"})])
        .unwrap();
    database
        .save_documents("boards", vec![json!({"id":"one"})])
        .unwrap();
    database
        .save_documents("notes", vec![json!({"id":"two", "title":"Updated"})])
        .unwrap();
    assert_eq!(
        database.load_documents("notes").unwrap(),
        vec![json!({"id":"two", "title":"Updated"})]
    );
    database.save_documents("notes", vec![]).unwrap();
    assert!(database.load_documents("notes").unwrap().is_empty());
    assert_eq!(
        database.load_documents("boards").unwrap(),
        vec![json!({"id":"one"})]
    );
}

#[test]
fn failed_replacements_roll_back_instead_of_erasing_documents() {
    let directory = TestDirectory::new();
    let mut database = directory.open();
    let original = vec![json!({"id":"original"})];
    database.save_documents("notes", original.clone()).unwrap();
    assert!(
        database
            .save_documents(
                "notes",
                vec![json!({"id":"duplicate"}), json!({"id":"duplicate"})]
            )
            .is_err()
    );
    assert_eq!(database.load_documents("notes").unwrap(), original);
    assert!(
        database
            .save_documents("notes", vec![json!({"title":"Missing ID"})])
            .is_err()
    );
    assert_eq!(database.load_documents("notes").unwrap(), original);
    assert!(database.save_documents("settings", vec![]).is_err());
    assert!(database.load_documents("unknown").is_err());
}

#[test]
fn settings_survive_reopening_and_can_be_replaced() {
    let directory = TestDirectory::new();
    let settings = json!({"markis-theme":"custom", "markis-custom-theme":{"basePreset":"nord", "colors":{"primary":"#abcdef"}}}).as_object().unwrap().clone();
    directory.open().save_settings(settings.clone()).unwrap();
    let mut database = directory.open();
    assert_eq!(database.load_settings().unwrap(), settings);
    database
        .save_settings(json!({"markis-theme":"nord"}).as_object().unwrap().clone())
        .unwrap();
    assert_eq!(database.load_settings().unwrap().len(), 1);
}

#[test]
fn images_are_copied_and_reject_paths_outside_the_image_directory() {
    let directory = TestDirectory::new();
    let bytes = vec![0, 255, 1, 128, 13, 10];
    let database = directory.open();
    let id = database.save_image(&bytes).unwrap();
    let second = database.save_image(&bytes).unwrap();
    assert_ne!(id, second);
    assert_eq!(
        fs::read(directory.0.join("images").join(&id)).unwrap(),
        bytes
    );
    assert_eq!(directory.open().load_image(&id).unwrap(), bytes);
    assert!(database.load_image("../markis.db").is_err());
    assert!(database.load_image("/etc/passwd").is_err());
    assert!(database.load_image(&Uuid::new_v4().to_string()).is_err());
}

#[test]
fn an_unwritable_data_location_reports_an_error() {
    let directory = TestDirectory::new();
    fs::write(&directory.0, b"not a directory").unwrap();
    assert!(Database::open(directory.0.clone()).is_err());
    fs::remove_file(&directory.0).unwrap();
}
