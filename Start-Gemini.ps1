$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$bun = if(Test-Path .\.tools\bun.exe){ (Resolve-Path .\.tools\bun.exe).Path }else{ (Get-Command bun).Source }
$oldKey = $env:GEMINI_API_KEY
$oldPort = $env:PORT
$oldHostName = $env:HOST
try {
  if (!$oldKey) {
    $secret = Read-Host 'Gemini API key (hidden, this session only)' -AsSecureString
    $env:GEMINI_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
    if (!$env:GEMINI_API_KEY) { throw 'No API key entered.' }
  }
  $env:HOST = '127.0.0.1'
  $env:PORT = '4175'
  Write-Host 'Open http://127.0.0.1:4175/ after startup. Press Ctrl+C to stop.'
  & $bun src/app/serve.ts
} finally {
  $env:GEMINI_API_KEY = $oldKey
  $env:PORT = $oldPort
  $env:HOST = $oldHostName
}
