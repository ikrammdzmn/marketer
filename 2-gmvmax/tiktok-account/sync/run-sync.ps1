# run-sync.ps1 - interactive launcher for sheet-sync.py (local only).
#
# Right-click -> "Run with PowerShell" (or double-click with .ps1 association),
# answer 2-3 prompts, done. No TTY / piped input -> safe default (--all --days 7).
# Explicit args are forwarded straight to the engine (scheduler-friendly):
#   .\run-sync.ps1 --all --today --dry-run
param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Forward
)

$ErrorActionPreference = 'Stop'

$SyncDir = Split-Path -Parent $MyInvocation.MyCommand.Path
# Absolute path: a relative invocation (e.g. .\run-sync.ps1 from another
# shell) would otherwise resolve sibling files against $PWD and miss.
if (-not [System.IO.Path]::IsPathRooted($SyncDir)) {
  $SyncDir = Join-Path (Get-Location).Path $SyncDir
}
$MarketerRoot = Split-Path -Parent (Split-Path -Parent $SyncDir)
# Resolve the spreadsheet-mcp runner by probing upward: the checkout may sit
# at .../ikrammdzmn/marketer (canonical) or .../marketer/marketer-1 (nested
# clone when the target name already existed). The tools repo itself holds
# tools/spreadsheet-mcp under its root, hence the double 'tools' segment.
$ToolsMcp = $null
$Level1 = Split-Path -Parent $MarketerRoot
$Level2 = Split-Path -Parent $Level1
foreach ($base in @($Level1, $Level2)) {
  foreach ($rel in @('tools\tools\spreadsheet-mcp', 'tools\spreadsheet-mcp')) {
    if (-not $base) { continue }
    $cand = Join-Path $base $rel
    if (Test-Path -LiteralPath $cand) { $ToolsMcp = $cand; break }
  }
  if ($ToolsMcp) { break }
}
$Engine = Join-Path $SyncDir 'sheet-sync.py'
$Mirror = Join-Path $SyncDir 'mirror-accounts.py'
$Migrate = Join-Path $SyncDir 'migrate-orphans.py'
$AccountsJson = Join-Path $MarketerRoot 'tiktok-creative-analysis\data\accounts.json'

function Test-Interactive {
  try {
    return [Environment]::UserInteractive -and -not [Console]::IsInputRedirected
  } catch {
    return $false
  }
}

function Stop-WithPause([int]$Code) {
  # Every exit funnels here so an Explorer-launched window never vanishes
  # on an error. Scheduler/pipe runs (non-interactive) exit silently.
  if (Test-Interactive) {
    if ($Code -ne 0) {
      Write-Host "Exit code $Code - read the error above before closing." -ForegroundColor Red
    }
    [void](Read-Host 'Press Enter to close')
  }
  exit $Code
}

# Any unexpected terminating error: show it, pause, then exit 1.
trap {
  Write-Host ("ERROR: " + $_.Exception.Message) -ForegroundColor Red
  Stop-WithPause 1
}

function Get-UvExe {
  # Bare `uv` resolves after a shell restart (WinGet PATH refresh); older or
  # Explorer-launched shells may lack it - fall back to the package path.
  $c = Get-Command uv -ErrorAction SilentlyContinue
  if ($c) { return 'uv' }
  $pkg = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Packages'
  $hit = Get-ChildItem -Path $pkg -Filter 'astral-sh.uv_*' -Directory `
    -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($hit) {
    $exe = Join-Path $hit.FullName 'uv.exe'
    if (Test-Path -LiteralPath $exe) { return $exe }
  }
  return $null
}

function Get-AccountNames {
  try {
    $all = Get-Content -LiteralPath $AccountsJson -Raw | ConvertFrom-Json
    return @($all | Where-Object { $_.active } | Select-Object -First 10 -ExpandProperty name)
  } catch {
    return @()
  }
}

function Get-EngineVersion {
  # Single source of truth: SYNC_VERSION in sheet-sync.py. Falls back
  # to '?' so a missing/unreadable engine never breaks the menu.
  try {
    $m = Select-String -LiteralPath $Engine `
      -Pattern '^SYNC_VERSION = "([^"]+)"' | Select-Object -First 1
    if ($m -and $m.Matches.Count -gt 0) { return $m.Matches[0].Groups[1].Value }
  } catch { }
  return '?'
}

function Read-ArrowPick([string]$Title, [object[]]$Options, [string]$LabelProp, [string]$KeyProp, [string]$DefaultKey) {
  # In-console arrow-key menu (no popup window). Returns the picked Key,
  # '' on Esc, or $null when the console can't do interactive keys
  # (caller falls back to numbered Read-Host, so scheduler/pipe/ISE
  # runs never break).
  try {
    $raw = $Host.UI.RawUI
    if (-not $raw) { return $null }
    $width = $raw.WindowSize.Width
    if ($width -lt 20) { $width = 80 }
  } catch { return $null }
  $index = 0
  for ($i = 0; $i -lt $Options.Count; $i++) {
    if ([string]$Options[$i].PSObject.Properties[$KeyProp].Value -eq $DefaultKey) { $index = $i }
  }
  $lines = @()
  foreach ($o in $Options) {
    $lines += [string]$o.PSObject.Properties[$LabelProp].Value
  }
  try { [Console]::CursorVisible = $false } catch { }
  try {
    Write-Host ''
    Write-Host ($Title + '  (up/down + Enter, 1-9 jump, Esc=back)') -ForegroundColor Cyan
    # Reserve draw room first: near the buffer bottom there may be no
    # rows below the cursor, and positioning past the buffer end throws
    # (which is why a menu after long output fell back to Read-Host).
    # Emitting the rows scrolls if needed, so topY always fits.
    $count = $Options.Count
    for ($i = 0; $i -lt $count; $i++) { Write-Host '' }
    $topY = $raw.CursorPosition.Y - $count
    while ($true) {
      for ($i = 0; $i -lt $count; $i++) {
        $raw.CursorPosition = New-Object System.Management.Automation.Host.Coordinates 0, ($topY + $i)
        $marker = if ($i -eq $index) { '>' } else { ' ' }
        $text = (' {0} {1}) {2}' -f $marker, ($i + 1), $lines[$i])
        if ($text.Length -lt $width) { $text = $text.PadRight($width - 1) }
        else { $text = $text.Substring(0, $width - 1) }
        if ($i -eq $index) {
          Write-Host $text -NoNewline -BackgroundColor DarkCyan -ForegroundColor White
        } else {
          Write-Host $text -NoNewline
        }
      }
      $raw.CursorPosition = New-Object System.Management.Automation.Host.Coordinates 0, ($topY + $count)
      $k = $raw.ReadKey('NoEcho,IncludeKeyDown')
      if ($k.VirtualKeyCode -eq 38) { $index = ($index - 1 + $count) % $count }
      elseif ($k.VirtualKeyCode -eq 40) { $index = ($index + 1) % $count }
      elseif ($k.VirtualKeyCode -eq 13) {
        return [string]$Options[$index].PSObject.Properties[$KeyProp].Value
      }
      elseif ($k.VirtualKeyCode -eq 27) { return '' }
      elseif ([string]$k.Character -match '^[1-9]$') {
        $n = [int]([string]$k.Character) - 1
        if ($n -lt $count) { return [string]$Options[$n].PSObject.Properties[$KeyProp].Value }
      }
      elseif ([string]$k.Character -eq '0' -and $count -ge 10) {
        return [string]$Options[9].PSObject.Properties[$KeyProp].Value
      }
    }
  } catch { return $null }
  finally {
    try { [Console]::CursorVisible = $true } catch { }
    Write-Host ''
  }
}

function Read-Date($prompt, $required) {
  while ($true) {
    $v = (Read-Host $prompt).Trim()
    if (-not $v -and -not $required) { return '' }
    if ($v -match '^\d{4}-\d{2}-\d{2}$') {
      try {
        [void][datetime]::ParseExact($v, 'yyyy-MM-dd', $null)
        return $v
      } catch { }
    }
    Write-Host '  Use YYYY-MM-DD (e.g. 2026-09-15).' -ForegroundColor Yellow
  }
}

function Invoke-Engine([string[]]$EngineArgs) {
  if (-not $ToolsMcp -or -not (Test-Path -LiteralPath $ToolsMcp)) {
    Write-Host 'spreadsheet-mcp folder not found (checked tools/tools/spreadsheet-mcp upward).' -ForegroundColor Red
    Write-Host ('SyncDir={0} MarketerRoot={1}' -f $SyncDir, $MarketerRoot) -ForegroundColor Red
    Stop-WithPause 1
  }
  Write-Host ''
  Write-Host ('Running: uv --directory "{0}" run --with psycopg[binary] python "{1}" {2}' -f $ToolsMcp, $Engine, ($EngineArgs -join ' '))
  Write-Host ''
  & $UvExe --directory $ToolsMcp run --with psycopg[binary] python $Engine @EngineArgs
  # NOTE: no `return` here - callers read $LASTEXITCODE directly, and any
  # returned value would print to stdout. $LASTEXITCODE survives Write-Host.
}

function Invoke-Maint([string[]]$ScopeArgs, [switch]$DryRun) {
  # Fast maintenance = ticks refresh + age reseed back-to-back, same
  # scope. The engine forbids both flags in one call, hence two
  # sequential calls; the second runs only if the first succeeds.
  # Returns the exit code (0 = both green). Engine stdout is piped to
  # Out-Host so it streams to console instead of being captured into
  # the return value (a function return collects ALL uncaptured
  # output - capturing it here once printed the whole engine log as
  # the "exit code").
  $extra = @()
  if ($DryRun) { $extra = @('--dry-run') }
  Invoke-Engine ($ScopeArgs + @('--refresh-ticks') + $extra) | Out-Host
  if ($LASTEXITCODE -ne 0) { return $LASTEXITCODE }
  Invoke-Engine ($ScopeArgs + @('--seed-age') + $extra) | Out-Host
  return $LASTEXITCODE
}

function Invoke-Mirror([string[]]$MirrorArgs) {
  if (-not $ToolsMcp -or -not (Test-Path -LiteralPath $ToolsMcp)) {
    Write-Host 'spreadsheet-mcp folder not found (checked tools/tools/spreadsheet-mcp upward).' -ForegroundColor Red
    Write-Host ('SyncDir={0} MarketerRoot={1}' -f $SyncDir, $MarketerRoot) -ForegroundColor Red
    Stop-WithPause 1
  }
  if (-not (Test-Path -LiteralPath $Mirror)) {
    Write-Host ('mirror-accounts.py not found: {0}' -f $Mirror) -ForegroundColor Red
    Stop-WithPause 1
  }
  Write-Host ''
  Write-Host ('Running: uv --directory "{0}" run --with psycopg[binary] python "{1}" {2}' -f $ToolsMcp, $Mirror, ($MirrorArgs -join ' '))
  Write-Host ''
  & $UvExe --directory $ToolsMcp run --with psycopg[binary] python $Mirror @MirrorArgs
  # NOTE: no `return` here - same LASTEXITCODE contract as Invoke-Engine.
}

function Invoke-Migrate([string[]]$MigrateArgs) {
  # One-off orphan-history migration (no psycopg needed - sheet to sheet).
  if (-not $ToolsMcp -or -not (Test-Path -LiteralPath $ToolsMcp)) {
    Write-Host 'spreadsheet-mcp folder not found (checked tools/tools/spreadsheet-mcp upward).' -ForegroundColor Red
    Write-Host ('SyncDir={0} MarketerRoot={1}' -f $SyncDir, $MarketerRoot) -ForegroundColor Red
    Stop-WithPause 1
  }
  if (-not (Test-Path -LiteralPath $Migrate)) {
    Write-Host ('migrate-orphans.py not found: {0}' -f $Migrate) -ForegroundColor Red
    Stop-WithPause 1
  }
  Write-Host ''
  Write-Host ('Running: uv --directory "{0}" run python "{1}" {2}' -f $ToolsMcp, $Migrate, ($MigrateArgs -join ' '))
  Write-Host ''
  & $UvExe --directory $ToolsMcp run python $Migrate @MigrateArgs
  # NOTE: no `return` here - same LASTEXITCODE contract as Invoke-Engine.
}

$UvExe = Get-UvExe
if (-not $UvExe) {
  Write-Host 'uv not found. Install via: winget install astral-sh.uv' -ForegroundColor Red
  Write-Host 'then close and reopen the terminal (WinGet PATH refresh).' -ForegroundColor Red
  Stop-WithPause 1
}

# --- forwarded args: no menus -------------------------------------------------
# NOTE: call without assignment so engine stdout streams to console.
if ($Forward -and $Forward.Count -gt 0) {
  if ($Forward -contains '--mirror-accounts') {
    Invoke-Mirror ($Forward | Where-Object { $_ -ne '--mirror-accounts' })
    Stop-WithPause $LASTEXITCODE
  } elseif ($Forward -contains '--maint') {
    $rest = @($Forward | Where-Object { $_ -ne '--maint' })
    $dry = $rest -contains '--dry-run'
    $scopeOnly = @($rest | Where-Object { $_ -ne '--dry-run' })
    if ($dry) { $code = Invoke-Maint $scopeOnly -DryRun }
    else { $code = Invoke-Maint $scopeOnly }
    Stop-WithPause $code
  } elseif ($Forward -contains '--migrate-orphans') {
    $rest = @($Forward | Where-Object { $_ -ne '--migrate-orphans' })
    Invoke-Migrate $rest
    Stop-WithPause $LASTEXITCODE
  } else {
    Invoke-Engine $Forward
    Stop-WithPause $LASTEXITCODE
  }
}

$interactive = Test-Interactive
if (-not $interactive) {
  Write-Host 'Non-interactive shell: running safe default --all --days 7.'
  Invoke-Engine @('--all', '--days', '7')
  Stop-WithPause $LASTEXITCODE
}

# --- interactive menu loop (Repeat same / Main menu / Exit at the end) --------
$skipMenus = $false
while ($true) {
if (-not $skipMenus) {
# --- 1) window ----------------------------------------------------------------
Write-Host '=== TikTok -> Sheets sync ==='
Write-Host ('  run-sync.ps1 | sheet-sync {0}' -f (Get-EngineVersion))
$WindowRows = @(
  [pscustomobject]@{Key='1'; Window='Today only (intraday top-up)'}
  [pscustomobject]@{Key='2'; Window='Yesterday only (missed-day catch-up)'}
  [pscustomobject]@{Key='3'; Window='Last 7 days incl. today (daily routine) [default]'}
  [pscustomobject]@{Key='4'; Window='Custom dates (gap fill)'}
  [pscustomobject]@{Key='5'; Window='All-time backfill (once, ~15-30 min, supervised)'}
  [pscustomobject]@{Key='6'; Window='Fast maintenance - ticks + age (fast, no TikTok pull)'}
  [pscustomobject]@{Key='7'; Window='Mirror accounts - Neon -> accounts.json (run first after /accounts edits)'}
)
$guiWindow = Read-ArrowPick 'TikTok -> Sheets sync: pick a window' $WindowRows 'Window' 'Key' '3'
if ($null -eq $guiWindow) {
  for ($i = 0; $i -lt $WindowRows.Count; $i++) {
    Write-Host ('  {0}) {1}' -f $WindowRows[$i].Key, $WindowRows[$i].Window)
  }
  $choice = (Read-Host 'Window [1-7, Enter=3]').Trim()
  if (-not $choice) { $choice = '3' }
} elseif ($guiWindow -eq '') {
  $choice = '3'
} else {
  $choice = $guiWindow
}

$windowArgs = @()
$windowLabel = ''
$confirmFull = $false
$maint = $false
$doMirror = $false
switch ($choice) {
  '1' { $windowArgs = @('--today'); $windowLabel = 'today' }
  '2' { $windowArgs = @('--yesterday'); $windowLabel = 'yesterday' }
  '3' { $windowArgs = @('--days', '7'); $windowLabel = 'last 7 days incl. today' }
  '4' {
    while ($true) {
      $since = Read-Date 'Since YYYY-MM-DD (required)' $true
      $until = Read-Date 'Until YYYY-MM-DD (empty = today)' $false
      if (-not $until -or $since -le $until) { break }
      Write-Host '  --since is after --until, try again.' -ForegroundColor Yellow
    }
    $windowArgs = @('--since', $since)
    if ($until) { $windowArgs += @('--until', $until) }
    $windowLabel = if ($until) { "$since..$until" } else { "$since..today" }
  }
  '5' { $windowArgs = @('--full'); $windowLabel = 'ALL TIME'; $confirmFull = $true }
  '6' { $windowLabel = 'fast maintenance (ticks + age)'; $maint = $true }
  '7' { $windowLabel = 'mirror accounts (Neon -> accounts.json)'; $doMirror = $true }
  default {
    Write-Host 'Unknown choice, using default: last 7 days.' -ForegroundColor Yellow
    $windowArgs = @('--days', '7'); $windowLabel = 'last 7 days incl. today'
  }
}

# --- 2) scope (mirror mode is always whole-file, no scope menu) --------------
$names = Get-AccountNames
$accountArgs = @('--all')
$scopeLabel = 'all accounts'
if ($doMirror) { $scopeLabel = 'accounts.json (whole file)' }
elseif ($names.Count -gt 0) {
  $ScopeRows = @([pscustomobject]@{Key='A'; Scope='All accounts [default]'})
  foreach ($nm in $names) { $ScopeRows += [pscustomobject]@{Key=$nm; Scope=$nm} }
  $ScopeRows += [pscustomobject]@{Key='B'; Scope='< Back'}
  $guiScope = Read-ArrowPick 'Scope: all or one account' $ScopeRows 'Scope' 'Key' 'A'
  if ($null -eq $guiScope) {
  Write-Host ''
  Write-Host 'Scope: [A]ll [default]'
  for ($i = 0; $i -lt $names.Count; $i++) {
    Write-Host ('  {0}) {1}' -f ($i + 1), $names[$i])
  }
  $scope = (Read-Host 'Scope [A, 1-10, B=back, Enter=A]').Trim().ToUpper()
  if ($scope -eq 'B') { Write-Host ''; continue }
  if ($scope -match '^\d+$' -and [int]$scope -ge 1 -and [int]$scope -le $names.Count) {
    $pick = $names[[int]$scope - 1]
    $accountArgs = @('--account', $pick)
    $scopeLabel = $pick
  } elseif ($scope -and $scope -ne 'A') {
    Write-Host 'Unknown scope, using: all accounts.' -ForegroundColor Yellow
  }
  } elseif ($guiScope -eq '' -or $guiScope -eq 'B') {
    Write-Host ''; continue
  } elseif ($guiScope -ne 'A') {
    $accountArgs = @('--account', $guiScope)
    $scopeLabel = $guiScope
  }
} else {
  Write-Host '(accounts.json unreadable: scope locked to --all)' -ForegroundColor Yellow
}
} # end if (-not $skipMenus)
$skipMenus = $false

if ($confirmFull) {
  Write-Host ''
  $sure = (Read-Host 'All-time backfill takes ~15-30 min. Proceed? [y/N]').Trim().ToUpper()
  if ($sure -ne 'Y') { Write-Host 'Cancelled, nothing ran.'; continue }
}

# --- 3) preview then run --------------------------------------------------------
Write-Host ''
Write-Host "Window: $windowLabel | Scope: $scopeLabel" -ForegroundColor Cyan
$preview = (Read-Host 'Dry-run preview first? [y/N]').Trim().ToUpper()
if ($preview -ne 'Y') {
  if ($doMirror) {
    Invoke-Mirror @()
    $code = $LASTEXITCODE
  } elseif ($maint) {
    $code = Invoke-Maint $accountArgs
    if ($code -ne 0) { Write-Host "Stopped with exit code $code (see errors above)." -ForegroundColor Red }
  } else {
    Invoke-Engine ($accountArgs + $windowArgs)
    $code = $LASTEXITCODE
  }
} else {
  if ($doMirror) {
    Invoke-Mirror @('--dry-run')
    $code = $LASTEXITCODE
  } elseif ($maint) {
    $code = Invoke-Maint $accountArgs -DryRun
  } else {
    Invoke-Engine ($accountArgs + $windowArgs + @('--dry-run'))
    $code = $LASTEXITCODE
  }
  if ($code -ne 0) { Write-Host "Preview exited ($code), stopping." -ForegroundColor Red; Stop-WithPause $code }
  Write-Host ''
  $go = (Read-Host 'Proceed for real? [y/N]').Trim().ToUpper()
  if ($go -ne 'Y') {
    if ($doMirror) { Write-Host 'Cancelled, accounts.json untouched.' }
    else { Write-Host 'Cancelled, sheet untouched.' }
    continue
  }
  if ($doMirror) {
    Invoke-Mirror @()
    $code = $LASTEXITCODE
  } elseif ($maint) {
    $code = Invoke-Maint $accountArgs
    if ($code -ne 0) { Write-Host "Stopped with exit code $code (see errors above)." -ForegroundColor Red }
  } else {
    Invoke-Engine ($accountArgs + $windowArgs)
    $code = $LASTEXITCODE
  }
}
Write-Host ''
if ($code -eq 0) {
  if ($doMirror) {
    Write-Host 'Done. accounts.json updated - run menu 1-5 to sync.' -ForegroundColor Green
  } elseif ($maint) {
    Write-Host 'Done. Ticks refreshed + col C reseeded - check Dashboard + col C.' -ForegroundColor Green
  } else {
    Write-Host 'Done. Check the Dashboard tab for fresh totals.' -ForegroundColor Green
  }
} else {
  Write-Host "Finished with exit code $code (see errors above)." -ForegroundColor Red
}
Write-Host ''
$EndRows = @(
  [pscustomobject]@{Key='Exit'; Next='Exit'}
  [pscustomobject]@{Key='Repeat'; Next='Repeat same'}
  [pscustomobject]@{Key='Menu'; Next='Main menu'}
)
$guiEnd = Read-ArrowPick 'Run again?' $EndRows 'Next' 'Key' 'Exit'
if ($null -eq $guiEnd) {
$again = (Read-Host 'Run again? [R]epeat same / [M]ain menu / Enter=exit').Trim().ToUpper()
if ($again -eq 'R') { $skipMenus = $true; Write-Host ''; continue }
if ($again -eq 'M') { Write-Host ''; continue }
Stop-WithPause $code
} elseif ($guiEnd -eq '' -or $guiEnd -eq 'Exit') {
  Stop-WithPause $code
} elseif ($guiEnd -eq 'Repeat') {
  $skipMenus = $true; Write-Host ''; continue
} else {
  Write-Host ''; continue
}
} # end while menu loop
