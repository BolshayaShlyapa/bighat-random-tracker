use tauri::{LogicalSize, Manager};
mod generation;
mod saves;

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            generation::choose_generation_directory, generation::list_generation_files, generation::read_generation_file,
            saves::save_run_file, saves::list_saved_runs, saves::read_saved_run,
            set_window_min_size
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
