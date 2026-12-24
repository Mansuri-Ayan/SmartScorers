<#
  Removes the CA Elevate WSL box and puts your WSL settings back as they were.

  What it does:
    1. Saves a backup of the box (.tar) to %USERPROFILE%\wsl-backups  (skip with -SkipBackup)
    2. Deletes ONLY the distro named below (default: caelevate-t3). Other distros are never touched.
    3. Restores your original .wslconfig (or removes ours if you had none)
    4. Restarts WSL so the old limits apply again

  What it never touches: your Windows files, your Windows Git repo, GitHub, other WSL distros.
  What is lost: anything that exists only inside the box (uncommitted work, local database data).
  The WSL platform itself stays installed; it is small and harmless.

  Run:  .\wsl-destroy.ps1
#>
param(
  [string]$Name = "caelevate-t3",
  [switch]$SkipBackup
)
$ErrorActionPreference = "Stop"
$Marker = "# caelevate-t3 limits"

function Get-WslDistros {
  $out = & wsl.exe --list --quiet 2>$null
  if ($LASTEXITCODE -ne 0 -or -not $out) { return @() }
  return @($out | ForEach-Object { ($_ -replace "`0", "").Trim() } | Where-Object { $_ })
}

if ([string]::IsNullOrWhiteSpace($Name)) { throw "Name cannot be empty." }

$exists = (Get-WslDistros) -contains $Name

Write-Host ""
if ($exists) {
  Write-Host "This will PERMANENTLY delete the WSL distro '$Name' and everything inside it."
  Write-Host "Make sure your code is pushed to Git and any database data you need is dumped."
  if ((Read-Host "Type the name '$Name' to confirm") -ne $Name) { Write-Host "Cancelled. Nothing was changed."; return }

  # ---------- Backup (abort if it fails) ----------
  if (-not $SkipBackup) {
    $bdir = Join-Path $env:USERPROFILE "wsl-backups"
    New-Item -ItemType Directory -Force -Path $bdir | Out-Null
    $tar = Join-Path $bdir ("{0}-{1:yyyyMMdd-HHmm}.tar" -f $Name, (Get-Date))
    Write-Host "Saving backup to $tar ..."
    & wsl.exe --export $Name $tar
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tar)) {
      throw "Backup failed, so nothing was deleted. Free some disk space or use -SkipBackup."
    }
  }

  & wsl.exe --terminate $Name
  & wsl.exe --unregister $Name
  if ($LASTEXITCODE -ne 0) { throw "Could not remove '$Name'." }
  Write-Host "Removed '$Name'."
} else {
  Write-Host "No WSL distro named '$Name' exists. Only restoring settings."
}

# ---------- Remove leftover folder (only inside our own folder) ----------
$root = Join-Path $env:LOCALAPPDATA "caelevate-wsl"
$loc  = Join-Path $root $Name
if ((Test-Path $loc) -and $loc.StartsWith($root + "\")) { Remove-Item $loc -Recurse -Force -ErrorAction SilentlyContinue }

# ---------- Restore .wslconfig (only if it is still ours) ----------
$cfg  = Join-Path $env:USERPROFILE ".wslconfig"
$bak  = "$cfg.caelevate-backup"
$none = "$cfg.caelevate-none"
$ours = (Test-Path $cfg) -and ((Get-Content $cfg -Raw) -match [regex]::Escape($Marker))

if ($ours -and (Test-Path $bak)) {
  Move-Item $bak $cfg -Force
  Write-Host "Restored your original .wslconfig."
} elseif ($ours -and (Test-Path $none)) {
  Remove-Item $cfg -Force
  Remove-Item $none -Force
  Write-Host "Removed the limits file (you had none before)."
} elseif (-not $ours -and ((Test-Path $bak) -or (Test-Path $none))) {
  Write-Host "Your .wslconfig was changed after setup, so it was left alone."
  Write-Host "Old backup kept at: $bak"
} else {
  Write-Host ".wslconfig was left as is."
}

& wsl.exe --shutdown
Write-Host ""
Write-Host "Done. WSL was restarted so the restored settings apply."
if ($exists -and -not $SkipBackup) { Write-Host "Backup of the box: $tar" }
