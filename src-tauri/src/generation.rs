use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
    time::UNIX_EPOCH,
};

fn supported(name: &str, kind: &str) -> bool {
    if kind == "params" {
        return matches!(name, "ShopLineupParam.param" | "ItemParam.param");
    }
    if kind != "sheets" {
        return false;
    }
    let stamp = name
        .strip_prefix("items")
        .or_else(|| name.strip_prefix("enemies"))
        .and_then(|s| s.strip_suffix(".txt"))
        .unwrap_or("");
    stamp.len() == 17
        && stamp.bytes().enumerate().all(|(i, b)| match i {
            2 | 5 | 11 | 14 => b == b'_',
            8 => b == b'-',
            _ => b.is_ascii_digit(),
        })
}

#[derive(Serialize)]
pub struct SourceFile {
    name: String,
    root: PathBuf,
    size: u64,
    modified: u64,
}

#[tauri::command]
pub async fn list_generation_files(root: PathBuf, kind: String) -> Result<Vec<SourceFile>, String> {
    scan_sources(&root, &kind)
}

fn sheet_prefix(folder: &str) -> Option<&'static str> {
    match folder.to_ascii_lowercase().as_str() {
        "items" => Some("items"),
        "enemies" | "enemy" => Some("enemies"),
        _ => None,
    }
}

fn scan_sources(selected: &Path, kind: &str) -> Result<Vec<SourceFile>, String> {
    let mut root = selected;
    if kind == "sheets"
        && selected
            .file_name()
            .and_then(|n| n.to_str())
            .and_then(sheet_prefix)
            .is_some()
    {
        if let Some(parent) = selected.parent() {
            if parent
                .file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.eq_ignore_ascii_case("cheatsheets"))
            {
                root = parent;
            }
        }
    }
    let mut result = Vec::new();
    scan_folder(root, kind, None, &mut result)?;
    Ok(result)
}

fn scan_folder(
    root: &Path,
    kind: &str,
    prefix: Option<&str>,
    result: &mut Vec<SourceFile>,
) -> Result<(), String> {
    let entries = fs::read_dir(root).map_err(|e| {
        format!(
            "Папка недоступна: {}. Выберите новый путь в настройках. ({e})",
            root.display()
        )
    })?;
    for entry in entries {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().into_owned();
        let entry_type = entry.file_type().map_err(|e| e.to_string())?;
        if kind == "sheets" && prefix.is_none() && entry_type.is_dir() {
            if let Some(child_prefix) = sheet_prefix(&name) {
                scan_folder(&entry.path(), kind, Some(child_prefix), result)?;
            }
        }
        if !entry_type.is_file()
            || !supported(&name, kind)
            || prefix.is_some_and(|p| !name.starts_with(p))
        {
            continue;
        }
        let meta = entry.metadata().map_err(|e| e.to_string())?;
        let modified = meta
            .modified()
            .map_err(|e| e.to_string())?
            .duration_since(UNIX_EPOCH)
            .map_err(|e| e.to_string())?;
        result.push(SourceFile {
            name,
            root: root.to_path_buf(),
            size: meta.len(),
            modified: modified.as_millis() as u64,
        });
    }
    Ok(())
}

#[tauri::command]
pub async fn read_generation_file(
    root: PathBuf,
    name: String,
    header_only: Option<bool>,
) -> Result<tauri::ipc::Response, String> {
    if !supported(&name, "params") && !supported(&name, "sheets") {
        return Err("Недопустимый файл генерации".into());
    }
    let path = root.join(Path::new(&name));
    let meta = fs::symlink_metadata(&path).map_err(|e| format!("{}: {e}", path.display()))?;
    if !meta.is_file() || meta.len() > 64 * 1024 * 1024 {
        return Err(format!("Некорректный файл {}", path.display()));
    }
    use std::io::Read;
    let mut bytes = Vec::new();
    let limit = if header_only.unwrap_or(false) {
        32 * 1024
    } else {
        64 * 1024 * 1024 + 1
    };
    fs::File::open(&path)
        .and_then(|f| f.take(limit).read_to_end(&mut bytes))
        .map_err(|e| format!("{}: {e}", path.display()))?;
    Ok(tauri::ipc::Response::new(bytes))
}

#[cfg(windows)]
#[tauri::command]
pub async fn choose_generation_directory(
    window: tauri::WebviewWindow,
) -> Result<Option<PathBuf>, String> {
    use windows::{
        core::{w, HRESULT},
        Win32::{
            Foundation::{ERROR_CANCELLED, HWND},
            System::Com::{
                CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize,
                CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED,
            },
            UI::Shell::{
                FileOpenDialog, IFileOpenDialog, FOS_FORCEFILESYSTEM, FOS_PICKFOLDERS,
                SIGDN_FILESYSPATH,
            },
        },
    };
    let owner = window.hwnd().map_err(|e| e.to_string())?.0 as usize;
    tauri::async_runtime::spawn_blocking(move || unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(|e| e.to_string())?;
        let choose = || -> windows::core::Result<Option<PathBuf>> {
            let dialog: IFileOpenDialog =
                CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)?;
            dialog.SetOptions(dialog.GetOptions()? | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM)?;
            dialog.SetTitle(w!("Dark Souls II Randomizer"))?;
            if let Err(e) = dialog.Show(Some(HWND(owner as _))) {
                if e.code() == HRESULT::from_win32(ERROR_CANCELLED.0) {
                    return Ok(None);
                }
                return Err(e);
            }
            let name = dialog.GetResult()?.GetDisplayName(SIGDN_FILESYSPATH)?;
            let result = name.to_string().map(PathBuf::from);
            CoTaskMemFree(Some(name.0.cast()));
            Ok(Some(result?))
        };
        let result = choose().map_err(|e| e.to_string());
        CoUninitialize();
        result
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(not(windows))]
#[tauri::command]
pub async fn choose_generation_directory() -> Result<Option<PathBuf>, String> {
    Err("Нативный выбор папки доступен в Windows-сборке".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discovers_dated_sheets_from_root_or_saved_child() {
        let temp = std::env::temp_dir().join(format!("bighat-sheets-{}", std::process::id()));
        let root = temp.join("cheatsheets");
        let items = root.join("items");
        let item = "items26_11_22-22_35_20.txt";
        let enemy = "enemies26_11_22-22_35_18.txt";
        fs::create_dir_all(&items).unwrap();
        fs::write(items.join(item), "item seed").unwrap();
        fs::write(root.join("items26_11_21-08_00_00.txt"), "older flat sheet").unwrap();
        for spelling in ["enemy", "enemies"] {
            let enemies = root.join(spelling);
            fs::create_dir(&enemies).unwrap();
            fs::write(enemies.join(enemy), "enemy seed").unwrap();
            for selected in [&root, &items, &enemies] {
                let files = scan_sources(selected, "sheets").unwrap();
                assert_eq!(files.len(), 3);
                for (name, expected) in [(item, "item seed"), (enemy, "enemy seed")] {
                    let file = files.iter().find(|file| file.name == name).unwrap();
                    assert_eq!(fs::read_to_string(file.root.join(name)).unwrap(), expected);
                }
            }
            fs::remove_file(enemies.join(enemy)).unwrap();
            fs::remove_dir(enemies).unwrap();
        }
        fs::remove_dir_all(temp).unwrap();
    }
}
