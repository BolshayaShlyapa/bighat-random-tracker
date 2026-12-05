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

fn apply_min_and_clamp_size(window: &tauri::WebviewWindow, width: f64, height: f64) {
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
            if !window.is_visible().unwrap_or(true) {
                let _ = window.center();
            }
        }
    }
}

#[tauri::command]
fn set_window_min_size(window: tauri::WebviewWindow, width: f64, height: f64) {
    apply_min_and_clamp_size(&window, width, height);
}

#[inline]
const fn colorref(r: u8, g: u8, b: u8) -> u32 {
    (r as u32) | ((g as u32) << 8) | ((b as u32) << 16)
}

#[cfg(windows)]
fn apply_windows_titlebar_theme(window: &tauri::WebviewWindow) {
    use std::ffi::c_void;
    use std::mem::size_of;
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWINDOWATTRIBUTE, DWMWA_BORDER_COLOR, DWMWA_CAPTION_COLOR,
        DWMWA_TEXT_COLOR, DWMWA_USE_IMMERSIVE_DARK_MODE,
    };
    use windows::Win32::UI::Controls::{
        SetWindowThemeAttribute, WTA_NONCLIENT, WTA_OPTIONS, WTNCA_NODRAWCAPTION, WTNCA_NODRAWICON,
        WTNCA_NOSYSMENU,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SWP_NOZORDER,
    };

    let Ok(raw_hwnd) = window.hwnd() else {
        return;
    };
    let hwnd = HWND(raw_hwnd.0 as _);

    let dark_mode: i32 = 1;
    let caption_color: u32 = colorref(0x11, 0x11, 0x11);
    let border_color: u32 = colorref(0x2A, 0x2A, 0x29);
    let wta_flags: u32 = WTNCA_NODRAWCAPTION | WTNCA_NODRAWICON | WTNCA_NOSYSMENU;
    let wta = WTA_OPTIONS {
        dwFlags: wta_flags,
        dwMask: wta_flags,
    };

    unsafe {
        if DwmSetWindowAttribute(
            hwnd,
            DWMWA_USE_IMMERSIVE_DARK_MODE,
            (&dark_mode as *const i32).cast::<c_void>(),
            size_of::<i32>() as u32,
        )
        .is_err()
        {
            // Fallback attribute ID (19) for Windows 10 1809–1909 builds
            let _ = DwmSetWindowAttribute(
                hwnd,
                DWMWINDOWATTRIBUTE(19),
                (&dark_mode as *const i32).cast::<c_void>(),
                size_of::<i32>() as u32,
            );
        }

        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_CAPTION_COLOR,
            (&caption_color as *const u32).cast::<c_void>(),
            size_of::<u32>() as u32,
        );
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_TEXT_COLOR,
            (&caption_color as *const u32).cast::<c_void>(),
            size_of::<u32>() as u32,
        );
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_BORDER_COLOR,
            (&border_color as *const u32).cast::<c_void>(),
            size_of::<u32>() as u32,
        );
        let _ = SetWindowThemeAttribute(
            hwnd,
            WTA_NONCLIENT,
            (&wta as *const WTA_OPTIONS).cast::<c_void>(),
            size_of::<WTA_OPTIONS>() as u32,
        );
        let _ = SetWindowPos(
            hwnd,
            None,
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
        );
    }
}

#[cfg(not(windows))]
fn apply_windows_titlebar_theme(_window: &tauri::WebviewWindow) {}

#[tauri::command]
fn show_main_window(window: tauri::WebviewWindow) {
    if !window.is_visible().unwrap_or(false) {
        let _ = window.show();
        let _ = window.set_focus();
    }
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
                apply_windows_titlebar_theme(&window);
                apply_min_and_clamp_size(&window, 1740.0, 864.0);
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
    use super::{colorref, open_external_url};

    #[test]
    fn encodes_win32_colorref_bgr() {
        assert_eq!(colorref(0x11, 0x11, 0x11), 0x0011_1111);
        assert_eq!(colorref(0xB8, 0xB5, 0xAE), 0x00AE_B5B8);
    }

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
