use serde::Serialize;
use std::{
    fs,
    path::{Component, Path, PathBuf},
    time::UNIX_EPOCH,
};
use tauri::Manager;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedRunInfo {
    pub success: bool,
    pub filename: String,
    pub relative_path: String,
    pub full_path: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedRunMeta {
    pub filename: String,
    pub size: u64,
    pub size_bytes: u64,
    pub mtime: u64,
    pub modified: u64,
}

fn validate_filename(filename: &str) -> Result<&str, String> {
    if filename.is_empty() || filename.len() > 200 {
        return Err("Некорректное имя файла сохранения".into());
    }
    let path = Path::new(filename);
    let mut comps = path.components();
    match (comps.next(), comps.next()) {
        (Some(Component::Normal(_)), None) => {}
        _ => return Err("Недопустимый путь файла сохранения".into()),
    }
    if !(filename.ends_with(".json") || filename.ends_with(".bighat")) {
        return Err("Поддерживаются только файлы .json и .bighat".into());
    }
    Ok(filename)
}

fn resolve_saves_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    if cfg!(debug_assertions) {
        if let Ok(cwd) = std::env::current_dir() {
            let local_saves = cwd.join("saves");
            if local_saves.is_dir() || cwd.join("package.json").is_file() {
                fs::create_dir_all(&local_saves)
                    .map_err(|e| format!("Не удалось создать папку saves: {e}"))?;
                return Ok(local_saves);
            }
        }
    }
    let dir = app
        .path()
        .app_local_data_dir()
        .map_err(|e| format!("Не удалось определить папку данных приложения: {e}"))?
        .join("saves");
    fs::create_dir_all(&dir).map_err(|e| format!("Не удалось создать папку saves: {e}"))?;
    Ok(dir)
}

fn save_to_dir(dir: &Path, filename: &str, content: &str) -> Result<SavedRunInfo, String> {
    let valid_name = validate_filename(filename)?;
    fs::create_dir_all(dir).map_err(|e| format!("Не удалось создать папку saves: {e}"))?;
    let target = dir.join(valid_name);
    fs::write(&target, content.as_bytes())
        .map_err(|e| format!("Не удалось записать файл сохранения: {e}"))?;
    Ok(SavedRunInfo {
        success: true,
        filename: valid_name.to_string(),
        relative_path: format!("saves/{valid_name}"),
        full_path: target.to_string_lossy().into_owned(),
    })
}

fn list_in_dir(dir: &Path) -> Result<Vec<SavedRunMeta>, String> {
    if !dir.is_dir() {
        return Ok(Vec::new());
    }
    let mut runs = Vec::new();
    for entry in fs::read_dir(dir).map_err(|e| format!("Ошибка чтения папки saves: {e}"))? {
        let entry = entry.map_err(|e| e.to_string())?;
        let file_type = entry.file_type().map_err(|e| e.to_string())?;
        if !file_type.is_file() {
            continue;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        if validate_filename(&name).is_err() {
            continue;
        }
        let meta = entry.metadata().map_err(|e| e.to_string())?;
        let mtime = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);
        runs.push(SavedRunMeta {
            filename: name,
            size: meta.len(),
            size_bytes: meta.len(),
            mtime,
            modified: mtime,
        });
    }
    runs.sort_by_key(|a| std::cmp::Reverse(a.mtime));
    Ok(runs)
}

fn read_from_dir(dir: &Path, filename: &str) -> Result<String, String> {
    let valid_name = validate_filename(filename)?;
    let target = dir.join(valid_name);
    let meta = fs::symlink_metadata(&target)
        .map_err(|e| format!("Файл сохранения не найден: {e}"))?;
    if !meta.is_file() {
        return Err("Указанный объект не является файлом".into());
    }
    fs::read_to_string(&target).map_err(|e| format!("Ошибка чтения файла сохранения: {e}"))
}

#[tauri::command]
pub async fn save_run_file(
    app: tauri::AppHandle,
    filename: String,
    content: String,
) -> Result<SavedRunInfo, String> {
    let dir = resolve_saves_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || save_to_dir(&dir, &filename, &content))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn list_saved_runs(app: tauri::AppHandle) -> Result<Vec<SavedRunMeta>, String> {
    let dir = resolve_saves_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || list_in_dir(&dir))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_saved_run(app: tauri::AppHandle, filename: String) -> Result<String, String> {
    let dir = resolve_saves_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || read_from_dir(&dir, &filename))
        .await
        .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_and_roundtrips_saved_runs() {
        assert!(validate_filename("../evil.json").is_err());
        assert!(validate_filename("sub/run.json").is_err());
        assert!(validate_filename("run.txt").is_err());
        assert!(validate_filename("bighat_run.json").is_ok());

        let temp = std::env::temp_dir().join(format!("bighat-saves-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&temp);

        let info = save_to_dir(&temp, "run1.json", "{\"ok\":true}").unwrap();
        assert!(info.success);
        assert_eq!(info.filename, "run1.json");

        let list = list_in_dir(&temp).unwrap();
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].filename, "run1.json");

        let content = read_from_dir(&temp, "run1.json").unwrap();
        assert_eq!(content, "{\"ok\":true}");

        let _ = fs::remove_dir_all(&temp);
    }
}
