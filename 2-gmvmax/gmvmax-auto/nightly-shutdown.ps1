# nightly-shutdown.ps1 - guarded shutdown (skips when overnight jobs run).
# Used by the PCShutdown-1AM task (moved to 03:00). Forced shutdown kills the
# Codex analysis run, so check first: seller-backfill.py / seller-queue.py /
# Codex runner still active -> log + exit 0 (task reports success, PC stays on).
$log = Join-Path $PSScriptRoot "nightly-shutdown.log"
function Log($m) {
  $t = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  Add-Content -Path $log -Value "$t $m" -Encoding UTF8
}
try {
  $procs = Get-CimInstance Win32_Process -Filter "Name='python.exe' OR Name='pythonw.exe'" -ErrorAction Stop
  $busy = @($procs | Where-Object {
    ($_.CommandLine -like "*seller-backfill.py*") -or ($_.CommandLine -like "*seller-queue.py*")
  })
  $codex = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like "*codex*" })
  if ($busy.Count -gt 0 -or $codex.Count -gt 0) {
    Log("SKIP python=$($busy.Count) codex=$($codex.Count) - overnight job still running")
    exit 0
  }
} catch {
  Log("guard probe failed ($_) - proceeding to shutdown")
}
Log("SHUTDOWN starting (120s warning)")
& "$env:SystemRoot\System32\shutdown.exe" /s /f /t 120 /c "Scheduled nightly shutdown - save your work."
