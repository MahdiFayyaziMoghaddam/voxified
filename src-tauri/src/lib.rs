fn validate_command(command: &str) -> Result<&str, String> {
    let trimmed = command.trim();
    if trimmed.is_empty() {
        Err("Command cannot be empty.".to_string())
    } else {
        Ok(trimmed)
    }
}

#[cfg(windows)]
fn spawn_powershell(command: &str) -> Result<(), String> {
    use std::os::windows::process::CommandExt;
    use std::process::Command;

    const CREATE_NEW_CONSOLE: u32 = 0x0000_0010;

    Command::new("powershell.exe")
        .args(["-NoProfile", "-NoExit", "-Command", command])
        .creation_flags(CREATE_NEW_CONSOLE)
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Failed to launch PowerShell: {error}"))
}

#[cfg(not(windows))]
fn spawn_powershell(_command: &str) -> Result<(), String> {
    Err("Launching PowerShell is only supported on Windows.".to_string())
}

#[tauri::command]
fn execute_powershell(command: String) -> Result<(), String> {
    let trimmed = validate_command(&command)?;
    spawn_powershell(trimmed)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder
        ::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![execute_powershell])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::validate_command;

    #[test]
    fn rejects_empty_or_whitespace_command() {
        assert!(validate_command("").is_err());
        assert!(validate_command("   \t\n").is_err());
    }

    #[test]
    fn trims_valid_command() {
        assert_eq!(validate_command("  echo hi  "), Ok("echo hi"));
    }
}
