<#
  Creates an isolated, t3.micro-sized WSL2 box for CA Elevate.

  - Uses its OWN named distro, so removing it never touches any other WSL distro.
  - Backs up any existing .wslconfig first, so wsl-destroy.ps1 can restore it exactly.
  - Runs setup-t3micro.sh inside the box (Node, PostgreSQL, Valkey, tuned for 1 GB).

  Run in a normal PowerShell window (not admin):   .\wsl-create.ps1
  Optional:  .\wsl-create.ps1 -Name my-box -Yes
#>
param(
  [string]$Name = "caelevate-t3",
  [string]$SetupScript = (Join-Path $PSScriptRoot "setup-t3micro.sh"),
  [switch]$Yes
)
$ErrorActionPreference = "Stop"
$Marker = "# caelevate-t3 limits"

function Get-WslDistros {
  $out = & wsl.exe --list --quiet 2>$null
  if ($LASTEXITCODE -ne 0 -or -not $out) { return @() }
  return @($out | ForEach-Object { ($_ -replace "`0", "").Trim() } | Where-Object { $_ })
}

function Invoke-WslScript([string]$Distro, [string]$WinPath) {
  # Converts the Windows path, strips Windows line endings, then runs the script as root.
  # --exec runs the command WITHOUT a Linux shell, so backslashes and spaces in the path survive.
  $unix = $WinPath -replace '\\', '/'
  $p = & wsl.exe -d $Distro -u root --exec wslpath -a $unix
  if ($LASTEXITCODE -ne 0 -or -not $p) { throw "Could not convert the Windows path: $WinPath" }
  $p = ($p | Out-String).Trim()
  & wsl.exe -d $Distro -u root --exec bash -c "tr -d '\r' < '$p' > /tmp/caelevate-run.sh && bash /tmp/caelevate-run.sh"
  if ($LASTEXITCODE -ne 0) { throw "Script failed inside '$Distro': $WinPath" }
}

# ---------- Pre-flight checks ----------
if (-not (Test-Path $SetupScript)) { throw "Cannot find $SetupScript (keep it next to this script)." }

$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$hv  = (Get-CimInstance Win32_ComputerSystem).HypervisorPresent
if (-not ($cpu.VirtualizationFirmwareEnabled -or $hv)) {
  throw "Virtualization looks disabled. Turn on Intel VT-x / Virtualization Technology in BIOS/UEFI, then run again."
}

if ((Get-PSDrive -Name C).Free -lt 10GB) { throw "Less than 10 GB free on C:. Free some space first." }

& wsl.exe --status *> $null
if ($LASTEXITCODE -ne 0) {
  throw "WSL is not installed yet. In an Administrator PowerShell run:  wsl --install --no-distribution   then restart Windows and run this script again."
}

Write-Host "Updating WSL..."
& wsl.exe --update
if ($LASTEXITCODE -ne 0) { throw "wsl --update failed. Check your internet connection and try again." }

$help = ((& wsl.exe --help) -join "`n") -replace "`0", ""
if ($help -notmatch "--name") { throw "This WSL version cannot name distros. Run 'wsl --update' and try again." }

if ((Get-WslDistros) -contains $Name) {
  throw "A WSL distro named '$Name' already exists. Run wsl-destroy.ps1 first, or pick another -Name."
}

# ---------- Confirm ----------
Write-Host ""
Write-Host "This will:"
Write-Host "  1. Set WSL2 limits to 1 GB RAM, 2 CPUs, 1 GB swap (applies to ALL WSL2 distros)."
Write-Host "  2. Restart WSL (closes any other open WSL windows)."
Write-Host "  3. Create a new, separate distro named '$Name'."
Write-Host "Your existing .wslconfig (if any) is backed up and restored by wsl-destroy.ps1."
if (-not $Yes) {
  if ((Read-Host "Continue? (y/N)") -notmatch "^[yY]") { Write-Host "Cancelled. Nothing was changed."; return }
}

# ---------- Back up and write .wslconfig ----------
$cfg  = Join-Path $env:USERPROFILE ".wslconfig"
$bak  = "$cfg.caelevate-backup"
$none = "$cfg.caelevate-none"
if (-not (Test-Path $bak) -and -not (Test-Path $none)) {
  if (Test-Path $cfg) { Copy-Item $cfg $bak } else { New-Item $none -ItemType File | Out-Null }
}
@"
$Marker
[wsl2]
memory=1GB
processors=2
swap=1GB
"@ | Set-Content -Path $cfg -Encoding ascii
& wsl.exe --shutdown

# ---------- Create the distro in its own folder ----------
$loc = Join-Path $env:LOCALAPPDATA "caelevate-wsl\$Name"
New-Item -ItemType Directory -Force -Path $loc | Out-Null
Write-Host "Installing Ubuntu 26.04 as '$Name' (this downloads the image, so it takes a few minutes)..."
& wsl.exe --install Ubuntu-26.04 --name $Name --location $loc --no-launch
if ($LASTEXITCODE -ne 0) { throw "Could not create the distro. Your Windows files were not touched." }

# ---------- First-time setup inside: user, systemd ----------
$init = @'
set -e
id dev >/dev/null 2>&1 || adduser --disabled-password --gecos "" dev
usermod -aG sudo dev
echo "dev ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/dev
chmod 440 /etc/sudoers.d/dev
cat > /etc/wsl.conf <<'EOT'
[boot]
systemd=true
[user]
default=dev
EOT
'@
$tmp = Join-Path $env:TEMP "caelevate-init.sh"
[IO.File]::WriteAllText($tmp, ($init -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
Invoke-WslScript $Name $tmp
Remove-Item $tmp -Force

& wsl.exe --terminate $Name
& wsl.exe -d $Name -u root --exec bash -c "systemctl is-system-running --wait; true"

# ---------- Install Node, PostgreSQL, Valkey ----------
Invoke-WslScript $Name $SetupScript

Write-Host ""
Write-Host "Done. Quick check of the box:"
& wsl.exe -d $Name -u dev --exec bash -c "free -m | head -2; echo -n 'CPUs: '; nproc; node -v"
Write-Host ""
Write-Host "Open it with:  wsl -d $Name"
Write-Host "Remove it with: .\wsl-destroy.ps1"