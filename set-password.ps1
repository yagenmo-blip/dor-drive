# Sets the app's login password.
# Asks for the password twice (hidden), then stores ONLY its SHA-256 hash in js/auth-config.js.
# The password itself is never written to any file.
$ErrorActionPreference = 'Stop'
$configPath = Join-Path $PSScriptRoot 'js\auth-config.js'

function Read-Plain([string]$prompt) {
  $secure = Read-Host $prompt -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

Write-Host ''
Write-Host 'Dor Drive - set login password' -ForegroundColor Yellow
Write-Host '(Typing is hidden. Press Enter when done.)'
$p1 = Read-Plain 'New password'
if ($p1.Length -lt 8) { Write-Host 'Too short: use at least 8 characters. Nothing was changed.' -ForegroundColor Red; exit 1 }
$p2 = Read-Plain 'Repeat password'
if ($p1 -ne $p2) { Write-Host 'The two passwords do not match. Nothing was changed.' -ForegroundColor Red; exit 1 }

$sha = [Security.Cryptography.SHA256]::Create()
$hash = ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes("dordrive-2027:$p1")) | ForEach-Object { $_.ToString('x2') }) -join ''
$p1 = $null; $p2 = $null

$text = [IO.File]::ReadAllText($configPath)
$new = [regex]::Replace($text, "const AUTH_HASH = '[0-9a-f]{64}';[^\r\n]*", "const AUTH_HASH = '$hash';")
if ($new -eq $text -and $text -notmatch [regex]::Escape($hash)) { Write-Host 'Could not find AUTH_HASH in js/auth-config.js. Nothing was changed.' -ForegroundColor Red; exit 1 }
[IO.File]::WriteAllText($configPath, $new, [Text.UTF8Encoding]::new($false))

Write-Host ''
Write-Host 'Done! The password was saved (as a hash). Go back to Claude and say it is done.' -ForegroundColor Green
