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
        use tauri::menu::{Menu, MenuItem};
        use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
        use tauri::Manager;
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

        let show_i = MenuItem::with_id(app, "show", "Show", true, None::<&str>)?;
        let hide_i = MenuItem::with_id(app, "hide", "Hide", true, None::<&str>)?;
        let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
        let menu = Menu::with_items(app, &[&show_i, &hide_i, &quit_i])?;

        let icon = app
          .default_window_icon()
          .cloned()
          .expect("default window icon missing — run `tauri icon`");

        TrayIconBuilder::with_id("main")
          .icon(icon)
          .tooltip("mys-gadgets")
          .menu(&menu)
          .show_menu_on_left_click(true)
          .on_menu_event(|app, event| match event.id.as_ref() {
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
            "quit" => {
              app.exit(0);
            }
            _ => {}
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
