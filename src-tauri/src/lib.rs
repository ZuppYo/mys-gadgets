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
        use tauri::menu::{Menu, MenuItem, SubmenuBuilder};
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

        let show_i = MenuItem::with_id(app, "show", "Show", true, None::<&str>)?;
        let hide_i = MenuItem::with_id(app, "hide", "Hide", true, None::<&str>)?;
        let glass_i =
          MenuItem::with_id(app, "glass", "Toggle glass", true, None::<&str>)?;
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
        let menu =
          Menu::with_items(app, &[&show_i, &hide_i, &glass_i, &glass_sub, &quit_i])?;

        let icon = app
          .default_window_icon()
          .cloned()
          .expect("default window icon missing — run `tauri icon`");

        let glass_flag = Arc::clone(&glass_on);
        let glass_pct_m = Arc::clone(&glass_pct);
        TrayIconBuilder::with_id("main")
          .icon(icon)
          .tooltip("mys-gadgets")
          .menu(&menu)
          .show_menu_on_left_click(true)
          .on_menu_event(move |app, event| {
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
              "glass" => {
                let next = !glass_flag.load(Ordering::SeqCst);
                glass_flag.store(next, Ordering::SeqCst);
                emit_glass(app, next, glass_pct_m.load(Ordering::SeqCst));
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
                emit_glass(app, true, pct);
              }
              "quit" => {
                app.exit(0);
              }
              _ => {}
            }
          })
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
