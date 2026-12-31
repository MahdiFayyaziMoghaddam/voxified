use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::{Child, Command};
use std::sync::{Mutex, MutexGuard};

use tauri::Emitter;

const SPEECH_SCRIPT_NAME: &str = "voxified-speech-listener.ps1";

const SPEECH_SCRIPT: &str = r#"$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
function Write-Line([string]$line) {
  [Console]::Out.WriteLine($line)
  [Console]::Out.Flush()
}
try {
  Add-Type -AssemblyName System.Speech
  $engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine
  $engine.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  $engine.SetInputToDefaultAudioDevice()
  $engine.add_SpeechHypothesized({
    param($sender, $e)
    if ($e.Result -and $e.Result.Text) { Write-Line ('H|' + $e.Result.Text) }
  })
  $engine.add_SpeechRecognized({
    param($sender, $e)
    if ($e.Result -and $e.Result.Text) { Write-Line ('R|' + $e.Result.Text) }
  })
  $script:completed = $false
  $engine.add_RecognizeCompleted({
    param($sender, $e)
    Write-Line 'E|RecognizeCompleted'
    $script:completed = $true
  })
  $engine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
  while (-not $script:completed) { Start-Sleep -Milliseconds 100 }
  $engine.Dispose()
  exit 0
} catch {
  $message = $_.Exception.Message -replace '\r?\n', ' '
  try { Write-Line ('E|' + $message) } catch { }
  exit 1
}
"#;

#[derive(Clone, serde::Serialize)]
struct SpeechEvent {
    text: String,
    is_final: bool,
}

#[derive(Clone, serde::Serialize)]
struct SpeechError {
    message: String,
}

#[derive(Debug, PartialEq)]
enum SpeechLine {
    Hypothesis(String),
    Final(String),
    Error(String),
}

fn parse_speech_line(line: &str) -> Option<SpeechLine> {
    let line = line.trim_end_matches(['\r', '\n']);
    let (tag, text) = line.split_once('|')?;
    match tag {
        "H" if !text.trim().is_empty() => Some(SpeechLine::Hypothesis(text.to_string())),
        "R" if !text.trim().is_empty() => Some(SpeechLine::Final(text.to_string())),
        "E" => Some(SpeechLine::Error(text.to_string())),
        _ => None,
    }
}

// (process id, child) so a stale reader thread only clears its own listener.
static SPEECH_LISTENER: Mutex<Option<(u32, Child)>> = Mutex::new(None);

fn lock_listener() -> MutexGuard<'static, Option<(u32, Child)>> {
    SPEECH_LISTENER
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

fn speech_script_path() -> PathBuf {
    std::env::temp_dir().join(SPEECH_SCRIPT_NAME)
}

#[cfg(windows)]
fn spawn_speech_listener() -> Result<Child, String> {
    use std::process::Stdio;

    let path = speech_script_path();
    std::fs::write(&path, SPEECH_SCRIPT)
        .map_err(|error| format!("Failed to write speech listener script: {error}"))?;

    Command::new("powershell.exe")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
        ])
        .arg(&path)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|error| format!("Failed to launch speech listener: {error}"))
}

#[cfg(not(windows))]
fn spawn_speech_listener() -> Result<Child, String> {
    Err("Speech recognition is only supported on Windows.".to_string())
}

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

#[tauri::command]
fn start_speech_listener(app: tauri::AppHandle) -> Result<(), String> {
    let (pid, stdout) = {
        let mut slot = lock_listener();
        let already_running = match slot.as_mut() {
            Some((_, child)) => matches!(child.try_wait(), Ok(None)),
            None => false,
        };
        if already_running {
            return Ok(());
        }
        *slot = None;

        let mut child = spawn_speech_listener()?;
        let pid = child.id();
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| "Failed to capture speech listener output.".to_string())?;
        *slot = Some((pid, child));
        (pid, stdout)
    };

    std::thread::spawn(move || {
        let reader = BufReader::new(stdout);
        let mut reported_error = false;

        for line in reader.lines().map_while(Result::ok) {
            match parse_speech_line(&line) {
                Some(SpeechLine::Hypothesis(text)) => {
                    let _ = app.emit(
                        "speech-result",
                        SpeechEvent {
                            text,
                            is_final: false,
                        },
                    );
                }
                Some(SpeechLine::Final(text)) => {
                    let _ = app.emit(
                        "speech-result",
                        SpeechEvent {
                            text,
                            is_final: true,
                        },
                    );
                }
                Some(SpeechLine::Error(message)) => {
                    reported_error = true;
                    let _ = app.emit("speech-error", SpeechError { message });
                }
                None => {}
            }
        }

        let mut slot = lock_listener();
        let ours = matches!(slot.as_ref(), Some((slot_pid, _)) if *slot_pid == pid);
        if ours {
            *slot = None;
        }
        drop(slot);

        if ours && !reported_error {
            let _ = app.emit(
                "speech-error",
                SpeechError {
                    message: "Speech listener stopped unexpectedly.".to_string(),
                },
            );
        }
    });

    Ok(())
}

#[tauri::command]
fn stop_speech_listener() -> Result<(), String> {
    let child = lock_listener().take();
    if let Some((_, mut child)) = child {
        let _ = child.kill();
        let _ = child.wait();
    }

    let path = speech_script_path();
    if path.exists() {
        let _ = std::fs::remove_file(path);
    }

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder
        ::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            execute_powershell,
            start_speech_listener,
            stop_speech_listener
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::{parse_speech_line, validate_command, SpeechLine};

    #[test]
    fn rejects_empty_or_whitespace_command() {
        assert!(validate_command("").is_err());
        assert!(validate_command("   \t\n").is_err());
    }

    #[test]
    fn trims_valid_command() {
        assert_eq!(validate_command("  echo hi  "), Ok("echo hi"));
    }

    #[test]
    fn parses_speech_listener_lines() {
        assert_eq!(
            parse_speech_line("H|hello"),
            Some(SpeechLine::Hypothesis("hello".to_string()))
        );
        assert_eq!(
            parse_speech_line("R|hello world\r"),
            Some(SpeechLine::Final("hello world".to_string()))
        );
        assert_eq!(
            parse_speech_line("E|no audio device"),
            Some(SpeechLine::Error("no audio device".to_string()))
        );
        assert_eq!(parse_speech_line("H|"), None);
        assert_eq!(parse_speech_line("X|ignored"), None);
        assert_eq!(parse_speech_line("no separator"), None);
    }
}
