# Install the two versioned pet files for this user. Compatible with Windows PowerShell 5.1 and PowerShell 7.
[CmdletBinding()]
param(
    [string]$CodexHome = $env:CODEX_HOME,
    [switch]$Update
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($CodexHome)) {
    $CodexHome = Join-Path $HOME '.codex'
}
if (-not [System.IO.Path]::IsPathRooted($CodexHome)) {
    throw 'Use an absolute path for CodexHome.'
}
$CodexHome = [System.IO.Path]::GetFullPath($CodexHome)
$pets = Join-Path $CodexHome 'pets'
$dest = Join-Path $pets 'quest-shuffle'
$source = Join-Path $PSScriptRoot 'quest-shuffle'
$files = @('spritesheet.webp', 'pet.json')
$hashes = @{}
$changed = @()

function Assert-QuestMetadata([string]$Path) {
    $manifest = Get-Content -LiteralPath $Path -Encoding UTF8 -Raw | ConvertFrom-Json
    if ($manifest.id -cne 'quest-shuffle' -or $manifest.spritesheetPath -cne 'spritesheet.webp') {
        throw "Unexpected pet manifest in $Path. No files copied."
    }
}

# Check all sources and destinations before writing either file.
$lines = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'SHA256SUMS') -Encoding ASCII
foreach ($name in $files) {
    $file = Join-Path $source $name
    $hashes[$name] = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
    if ($lines -notcontains ($hashes[$name] + '  quest-shuffle/' + $name)) {
        throw "Source checksum failed for $name. Download a clean copy."
    }
}
Assert-QuestMetadata (Join-Path $source 'pet.json')
foreach ($path in @($pets, $dest, (Join-Path $dest 'pet.json'), (Join-Path $dest 'spritesheet.webp'))) {
    if (Test-Path -LiteralPath $path) {
        $item = Get-Item -LiteralPath $path -Force
        if ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
            throw "A link already exists at $path. Check the target before installing."
        }
    }
}

foreach ($name in $files) {
    $path = Join-Path $dest $name
    if (-not (Test-Path -LiteralPath $path)) {
        $changed += $name
    } elseif ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hashes[$name]) {
        $changed += $name
    }
}
if ($changed.Count -eq 0) {
    Write-Output "Quest is already installed and verified at $dest"
    return
}

$existing = @($files | Where-Object { Test-Path -LiteralPath (Join-Path $dest $_) })
if ($existing.Count -gt 0) {
    if ($existing -notcontains 'pet.json') { throw "Unidentified existing artwork at $dest. Nothing changed." }
    Assert-QuestMetadata (Join-Path $dest 'pet.json')
    if (-not $Update) { throw "Quest already exists with different files. Use -Update to back up and replace them." }
    $backup = Join-Path (Join-Path $CodexHome 'pet-backups') ('quest-shuffle-' + [guid]::NewGuid().ToString('N'))
    [void][System.IO.Directory]::CreateDirectory($backup)
    foreach ($name in $existing) {
        [System.IO.File]::Copy((Join-Path $dest $name), (Join-Path $backup $name), $false)
    }
    Write-Output "Previous Quest files saved in $backup"
}

[void][System.IO.Directory]::CreateDirectory($dest)
foreach ($name in $changed) {
    $path = Join-Path $dest $name
    [System.IO.File]::Copy((Join-Path $source $name), $path, ($existing -contains $name))
}
foreach ($name in $files) {
    $path = Join-Path $dest $name
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hashes[$name]) {
        throw "Installed checksum failed for $path"
    }
}
Write-Output "Quest installed and verified at $dest"
Write-Output 'Open Settings > Pets in Codex, refresh the list, then select the Quest entry labeled Shuffle.'
