use serde::Serialize;
use std::path::{Path, PathBuf};

#[derive(Clone, Serialize)]
struct SoundInfo {
  name: String,
  path: String,
}

fn windows_media_dir() -> PathBuf {
  PathBuf::from(r"C:\Windows\Media")
}

#[tauri::command]
fn list_windows_sounds() -> Result<Vec<SoundInfo>, String> {
  let dir = windows_media_dir();
  if !dir.is_dir() {
    return Err(format!("Windows Media folder not found: {}", dir.display()));
  }
  let mut sounds = Vec::new();
  let entries = std::fs::read_dir(&dir).map_err(|e| e.to_string())?;
  for entry in entries.flatten() {
    let path = entry.path();
    let ext = path
      .extension()
      .and_then(|e| e.to_str())
      .unwrap_or("")
      .to_ascii_lowercase();
    if ext != "wav" {
      continue;
    }
    let name = path
      .file_stem()
      .and_then(|s| s.to_str())
      .unwrap_or("sound")
      .to_string();
    sounds.push(SoundInfo {
      name,
      path: path.to_string_lossy().to_string(),
    });
  }
  sounds.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));
  if sounds.is_empty() {
    return Err("No .wav files in Windows Media".into());
  }
  Ok(sounds)
}

#[tauri::command]
fn play_windows_sound(path: String) -> Result<(), String> {
  let p = Path::new(&path);
  if !p.is_file() {
    return Err(format!("Sound file not found: {path}"));
  }
  let ext = p
    .extension()
    .and_then(|e| e.to_str())
    .unwrap_or("")
    .to_ascii_lowercase();
  if ext != "wav" {
    return Err("Only .wav sounds are supported".into());
  }
  // Stay inside Windows\Media for safety
  let media = windows_media_dir();
  let canon = p.canonicalize().map_err(|e| e.to_string())?;
  let media_canon = media.canonicalize().map_err(|e| e.to_string())?;
  if !canon.starts_with(&media_canon) {
    return Err("Sound path must be under C:\\Windows\\Media".into());
  }

  #[cfg(windows)]
  {
    play_wav_async(&canon)?;
    return Ok(());
  }
  #[cfg(not(windows))]
  {
    let _ = canon;
    Err("Windows sound playback only".into())
  }
}

#[cfg(windows)]
fn play_wav_async(path: &Path) -> Result<(), String> {
  use std::os::windows::ffi::OsStrExt;

  #[link(name = "winmm")]
  extern "system" {
    fn PlaySoundW(psz_sound: *const u16, hmod: *mut core::ffi::c_void, fdw_sound: u32) -> i32;
  }

  const SND_ASYNC: u32 = 0x0001;
  const SND_FILENAME: u32 = 0x0002_0000;
  const SND_NODEFAULT: u32 = 0x0002;

  let wide: Vec<u16> = path
    .as_os_str()
    .encode_wide()
    .chain(std::iter::once(0))
    .collect();
  let ok = unsafe {
    PlaySoundW(
      wide.as_ptr(),
      std::ptr::null_mut(),
      SND_ASYNC | SND_FILENAME | SND_NODEFAULT,
    )
  };
  if ok == 0 {
    return Err("PlaySoundW failed".into());
  }
  Ok(())
}

/// Same menu as system tray — popped at cursor on window right-click.
#[tauri::command]
fn popup_app_menu(
  app: tauri::AppHandle,
  window: tauri::WebviewWindow,
) -> Result<(), String> {
  #[cfg(desktop)]
  {
    use tauri::Manager;
    let state = app
      .try_state::<AppMenu>()
      .ok_or_else(|| "App menu not ready".to_string())?;
    window
      .popup_menu(&state.0)
      .map_err(|e| e.to_string())
  }
  #[cfg(not(desktop))]
  {
    let _ = (app, window);
    Err("Context menu is desktop-only".into())
  }
}

#[cfg(desktop)]
struct AppMenu(tauri::menu::Menu<tauri::Wry>);

#[cfg(desktop)]
fn build_app_menu(
  app: &tauri::AppHandle,
) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
  use tauri::menu::{Menu, MenuItem, SubmenuBuilder};

  let show_i = MenuItem::with_id(app, "show", "Show", true, None::<&str>)?;
  let hide_i = MenuItem::with_id(app, "hide", "Hide", true, None::<&str>)?;
  let alarms_i = MenuItem::with_id(app, "alarms", "Alarms…", true, None::<&str>)?;
  let focus_i = MenuItem::with_id(app, "focus", "Focus…", true, None::<&str>)?;
  let glass_i = MenuItem::with_id(app, "glass", "Toggle glass", true, None::<&str>)?;
  let p20 = MenuItem::with_id(app, "glass-pct-20", "20%", true, None::<&str>)?;
  let p30 = MenuItem::with_id(app, "glass-pct-30", "30%", true, None::<&str>)?;
  let p40 = MenuItem::with_id(app, "glass-pct-40", "40%", true, None::<&str>)?;
  let p55 = MenuItem::with_id(app, "glass-pct-55", "55%", true, None::<&str>)?;
  let p70 = MenuItem::with_id(app, "glass-pct-70", "70%", true, None::<&str>)?;
  let p85 = MenuItem::with_id(app, "glass-pct-85", "85%", true, None::<&str>)?;
  let glass_sub = SubmenuBuilder::new(app, "Glass opacity")
    .id("glass-opacity")
    .item(&p20)
    .item(&p30)
    .item(&p40)
    .item(&p55)
    .item(&p70)
    .item(&p85)
    .build()?;
  let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
  Menu::with_items(
    app,
    &[&show_i, &hide_i, &alarms_i, &focus_i, &glass_i, &glass_sub, &quit_i],
  )
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let mut builder = tauri::Builder::default();

  #[cfg(desktop)]
  {
    use tauri_plugin_window_state::{Builder as WindowStateBuilder, StateFlags};
    builder = builder
      .plugin(
        WindowStateBuilder::default()
          // Don't persist fullscreen — double-click toggle is session-only
          .with_state_flags(StateFlags::POSITION | StateFlags::SIZE | StateFlags::VISIBLE)
          .build(),
      )
      .plugin(tauri_plugin_autostart::Builder::new().build());
  }

  builder
    .invoke_handler(tauri::generate_handler![
      list_windows_sounds,
      play_windows_sound,
      popup_app_menu
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      #[cfg(desktop)]
      {
        use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
        use std::sync::Arc;
        use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
        use tauri::{Emitter, Manager};
        use tauri_plugin_autostart::ManagerExt;

        // Autostart on by default
        let launcher = app.autolaunch();
        match launcher.is_enabled() {
          Ok(true) => {}
          _ => {
            if let Err(err) = launcher.enable() {
              log::warn!("autostart enable failed: {err}");
            }
          }
        }

        // CSS-only glass — OS acrylic goes solid when the window loses focus.
        fn clear_os_vibrancy(win: &tauri::WebviewWindow) {
          #[cfg(windows)]
          {
            let _ = window_vibrancy::clear_acrylic(win);
            let _ = window_vibrancy::clear_blur(win);
          }
        }

        #[derive(Clone, serde::Serialize)]
        struct GlassSettings {
          on: bool,
          percent: u8,
        }

        fn emit_glass(app: &tauri::AppHandle, on: bool, percent: u8) {
          if let Some(win) = app.get_webview_window("main") {
            clear_os_vibrancy(&win);
            let _ = win.emit("glass-settings", GlassSettings { on, percent });
          }
          let _ = app.emit("glass-settings", GlassSettings { on, percent });
        }

        // Default light transparency (Soft Hang tint via CSS)
        let glass_on = Arc::new(AtomicBool::new(true));
        let glass_pct = Arc::new(AtomicU8::new(30));

        if let Some(win) = app.get_webview_window("main") {
          clear_os_vibrancy(&win);
        }
        emit_glass(app.handle(), true, glass_pct.load(Ordering::SeqCst));

        let menu = build_app_menu(app.handle())?;
        app.manage(AppMenu(menu.clone()));

        let glass_flag = Arc::clone(&glass_on);
        let glass_pct_m = Arc::clone(&glass_pct);
        app.on_menu_event(move |app, event| {
          let id = event.id.as_ref();
          match id {
            "show" => {
              if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.unminimize();
                let _ = win.set_focus();
              }
            }
            "hide" => {
              if let Some(win) = app.get_webview_window("main") {
                let _ = win.hide();
              }
            }
            "alarms" => {
              if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.unminimize();
                let _ = win.emit("open-alarms", ());
              }
              let _ = app.emit("open-alarms", ());
            }
            "focus" => {
              if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.unminimize();
                let _ = win.emit("open-focus", ());
              }
              let _ = app.emit("open-focus", ());
            }
            "glass" => {
              let next = !glass_flag.load(Ordering::SeqCst);
              glass_flag.store(next, Ordering::SeqCst);
              emit_glass(&app, next, glass_pct_m.load(Ordering::SeqCst));
            }
            "glass-pct-20" | "glass-pct-30" | "glass-pct-40" | "glass-pct-55"
            | "glass-pct-70" | "glass-pct-85" => {
              let pct: u8 = match id {
                "glass-pct-20" => 20,
                "glass-pct-30" => 30,
                "glass-pct-40" => 40,
                "glass-pct-55" => 55,
                "glass-pct-70" => 70,
                _ => 85,
              };
              glass_pct_m.store(pct, Ordering::SeqCst);
              glass_flag.store(true, Ordering::SeqCst);
              emit_glass(&app, true, pct);
            }
            "quit" => {
              app.exit(0);
            }
            _ => {}
          }
        });

        let icon = app
          .default_window_icon()
          .cloned()
          .expect("default window icon missing — run `tauri icon`");

        TrayIconBuilder::with_id("main")
          .icon(icon)
          .tooltip("mys-gadgets")
          .menu(&menu)
          .show_menu_on_left_click(true)
          .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::DoubleClick {
              button: MouseButton::Left,
              ..
            } = event
            {
              let app = tray.app_handle();
              if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.set_focus();
              }
            } else if let TrayIconEvent::Click {
              button: MouseButton::Left,
              button_state: MouseButtonState::Up,
              ..
            } = event
            {
              // left click already opens menu when show_menu_on_left_click
            }
          })
          .build(app)?;
      }

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
