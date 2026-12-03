use tauri::{LogicalPosition, LogicalSize, Manager};
mod generation;
mod saves;

#[tauri::command]
fn set_cursor_position(window: tauri::WebviewWindow, x: f64, y: f64) -> Result<(), String> {
    if !x.is_finite() || !y.is_finite() {
        return Ok(());
    }

    let (max_w, max_h) = match (window.inner_size(), window.scale_factor()) {
        (Ok(inner), Ok(scale)) => {
            let s = scale.max(1.0);
            ((inner.width as f64 / s).max(2.0), (inner.height as f64 / s).max(2.0))
        }
        (Err(e), _) | (_, Err(e)) => return Err(e.to_string()),
    };

    let clamped_x = x.clamp(1.0, (max_w - 1.0).max(1.0));
    let clamped_y = y.clamp(1.0, (max_h - 1.0).max(1.0));
    window
        .set_cursor_position(LogicalPosition::new(clamped_x, clamped_y))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn set_window_min_size(window: tauri::WebviewWindow, width: f64, height: f64) {
    let mut target_w = width.clamp(1160.0, 3840.0);
    let mut target_h = height.clamp(640.0, 2160.0);

    if let Ok(Some(monitor)) = window.current_monitor() {
        let mon_scale = monitor.scale_factor().max(1.0);
        let work = monitor.work_area();
        let max_w = (work.size.width as f64 / mon_scale - 24.0).max(960.0);
        let max_h = (work.size.height as f64 / mon_scale - 48.0).max(600.0);
        target_w = target_w.min(max_w);
        target_h = target_h.min(max_h);
    }

    let _ = window.set_min_size(Some(LogicalSize::new(target_w, target_h)));

    if let (Ok(inner), Ok(scale)) = (window.inner_size(), window.scale_factor()) {
        let scale = scale.max(1.0);
        let cur_w = inner.width as f64 / scale;
        let cur_h = inner.height as f64 / scale;
        if cur_w + 1.0 < target_w || cur_h + 1.0 < target_h {
            let _ = window.set_size(LogicalSize::new(cur_w.max(target_w), cur_h.max(target_h)));
        }
    }
}

#[tauri::command]
fn show_main_window(window: tauri::WebviewWindow) {
    let _ = window.show();
    let _ = window.set_focus();
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if !(trimmed.starts_with("https://") || trimmed.starts_with("http://"))
        || trimmed.chars().any(|c| c.is_control())
    {
        return Err("Invalid external URL".into());
    }

    #[cfg(windows)]
    {
        use windows::core::{w, PCWSTR};
        use windows::Win32::UI::Shell::ShellExecuteW;
        use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

        let wide: Vec<u16> = trimmed.encode_utf16().chain(std::iter::once(0)).collect();
        let res = unsafe {
            ShellExecuteW(
                None,
                w!("open"),
                PCWSTR(wide.as_ptr()),
                None,
                None,
                SW_SHOWNORMAL,
            )
        };
        if (res.0 as isize) <= 32 {
            return Err(format!(
                "Failed to open external URL (code {})",
                res.0 as isize
            ));
        }
        return Ok(());
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            generation::choose_generation_directory, generation::list_generation_files, generation::read_generation_file,
            saves::save_run_file, saves::list_saved_runs, saves::read_saved_run,
            set_window_min_size, set_cursor_position, show_main_window, open_external_url
        ])
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            // When another instance is launched, bring the existing window to the front
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .setup(|app| {
            // Enforce minimum desktop window dimensions and apply bundled app icon
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_min_size(Some(LogicalSize::new(1160.0, 640.0)));
                if let Some(icon) = app.default_window_icon() {
                    let _ = window.set_icon(icon.clone());
                }
                let fallback_win = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(1500));
                    if !fallback_win.is_visible().unwrap_or(true) {
                        let _ = fallback_win.show();
                    }
                });
            }
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}

#[cfg(test)]
mod tests {
    use super::open_external_url;

    #[test]
    fn rejects_invalid_external_urls() {
        for bad in [
            "",
            "   ",
            "javascript:alert(1)",
            "file:///C:/Windows/System32/calc.exe",
            "ftp://example.com/file",
            "https://www.youtube.com/\n@BolshayaShlyapa",
            "http://example.com/\x07",
        ] {
            let err = open_external_url(bad.to_string()).unwrap_err();
            assert_eq!(err, "Invalid external URL", "expected rejection for {bad:?}");
        }
    }
}
