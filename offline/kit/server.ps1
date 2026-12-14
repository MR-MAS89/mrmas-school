# MR.MAS - Live competition offline server (Windows PowerShell 5.1)
# Serves the competition pages on the local network (phone hotspot) and keeps the shared game data.
# Data is saved in .\data\ops.jsonl  (delete the "data" folder to start fresh).

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$web  = Join-Path $root 'site'
$dataDir = Join-Path $root 'data'

# ---- run as Administrator (needed to accept connections from other devices) ----
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  try {
    Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-NoExit', '-File', ('"{0}"' -f $PSCommandPath))
  } catch {
    Write-Host ''
    Write-Host 'Administrator permission is required so that students phones can connect.' -ForegroundColor Red
    Write-Host 'Run the start file again and press YES on the Windows prompt.' -ForegroundColor Red
    Read-Host 'Press Enter to close'
  }
  exit
}

$Host.UI.RawUI.WindowTitle = 'MR.MAS - Live competition (offline)'
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
$logFile = Join-Path $dataDir 'ops.jsonl'
$utf8 = New-Object System.Text.UTF8Encoding($false)

# ---- load saved operations ----
$ops = New-Object 'System.Collections.Generic.List[string]'
if (Test-Path $logFile) {
  foreach ($l in [System.IO.File]::ReadAllLines($logFile, $utf8)) { if ($l.Trim().Length -gt 0) { $ops.Add($l.Trim()) } }
}

function NowMs { return [long]([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) }

function Get-LanIPs {
  $list = @()
  try {
    foreach ($a in [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName())) {
      if ($a.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork) {
        $s = $a.ToString()
        if (-not $s.StartsWith('127.') -and -not $s.StartsWith('169.254.')) { $list += $s }
      }
    }
  } catch {}
  # prefer typical hotspot / home ranges first
  $pref = @($list | Where-Object { $_.StartsWith('192.168.') }) + @($list | Where-Object { -not $_.StartsWith('192.168.') })
  return $pref
}

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.htm' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'; '.mjs' = 'application/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.webmanifest' = 'application/manifest+json'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'
  '.jpeg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'; '.webp' = 'image/webp'; '.mp3' = 'audio/mpeg'; '.wav' = 'audio/wav'; '.woff2' = 'font/woff2'; '.txt' = 'text/plain; charset=utf-8'
}

function Send-Bytes($res, [byte[]]$bytes, [string]$type, [int]$code = 200) {
  $res.StatusCode = $code
  $res.ContentType = $type
  $res.Headers.Add('Cache-Control', 'no-store')
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}
function Send-Text($res, [string]$text, [string]$type = 'application/json; charset=utf-8', [int]$code = 200) {
  Send-Bytes $res ($utf8.GetBytes($text)) $type $code
}

# ---- start listening (try a few ports) ----
$listener = $null; $port = 0
foreach ($p in @(8080, 8090, 8181, 8888)) {
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://+:$p/")
    $l.Start()
    $listener = $l; $port = $p; break
  } catch { }
}
if (-not $listener) { Write-Host 'Could not open a network port (8080/8090/8181/8888). Close other servers and try again.' -ForegroundColor Red; Read-Host 'Press Enter to close'; exit }

# ---- allow the port in Windows Firewall (all network types, hotspot networks are usually "Public") ----
try {
  netsh advfirewall firewall delete rule name="MRMAS Offline" | Out-Null
  netsh advfirewall firewall add rule name="MRMAS Offline" dir=in action=allow protocol=TCP localport=$port profile=any | Out-Null
} catch {}

$webFull = [System.IO.Path]::GetFullPath($web)
$ips = @(Get-LanIPs)
Clear-Host
Write-Host ''
Write-Host '  MR.MAS  -  Live competition (offline)' -ForegroundColor Yellow
Write-Host '  ------------------------------------------------------------'
if ($ips.Count -eq 0) {
  Write-Host '  No network found! Connect this laptop to the phone hotspot (Wi-Fi), then restart.' -ForegroundColor Red
} else {
  Write-Host '  Students: connect to the SAME Wi-Fi / hotspot, then open:' -ForegroundColor Green
  foreach ($ip in $ips) { Write-Host ("     http://{0}:{1}" -f $ip, $port) -ForegroundColor Cyan }
}
Write-Host ''
Write-Host ("  Teacher (this laptop):  http://localhost:{0}" -f $port) -ForegroundColor Green
Write-Host ("  Saved data: {0}  ({1} records)" -f $dataDir, $ops.Count)
Write-Host '  Keep this window open during the competition. Close it to stop.'
Write-Host '  ------------------------------------------------------------'
try { Start-Process ("http://localhost:{0}/" -f $port) } catch {}

# ---- main loop ----
while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  $req = $ctx.Request; $res = $ctx.Response
  try {
    $path = $req.Url.AbsolutePath
    if ($path -eq '/api/sync') {
      $from = 0; [void][int]::TryParse([string]$req.QueryString['v'], [ref]$from)
      $count = $ops.Count
      $sb = New-Object System.Text.StringBuilder
      if ($from -gt $count) {
        [void]$sb.Append('{"reset":true,"from":').Append($from).Append(',"v":').Append($count).Append(',"now":').Append((NowMs)).Append(',"ops":[]}')
      } else {
        [void]$sb.Append('{"from":').Append($from).Append(',"v":').Append($count).Append(',"now":').Append((NowMs)).Append(',"ops":[')
        for ($i = $from; $i -lt $count; $i++) { if ($i -gt $from) { [void]$sb.Append(',') }; [void]$sb.Append($ops[$i]) }
        [void]$sb.Append(']}')
      }
      Send-Text $res $sb.ToString()
    }
    elseif ($path -eq '/api/write' -and $req.HttpMethod -eq 'POST') {
      $reader = New-Object System.IO.StreamReader($req.InputStream, $utf8)
      $body = $reader.ReadToEnd(); $reader.Close()
      $body = $body.Trim()
      if ($body.Length -lt 2 -or $body.Length -gt 524288 -or -not $body.StartsWith('[') -or -not $body.EndsWith(']') -or $body.Contains("`n")) {
        Send-Text $res '{"error":"bad request"}' 'application/json; charset=utf-8' 400
      } else {
        $now = NowMs
        $line = '{"t":' + $now + ',"o":' + $body + '}'
        $ops.Add($line)
        [System.IO.File]::AppendAllText($logFile, $line + "`n", $utf8)
        Send-Text $res ('{"v":' + $ops.Count + ',"now":' + $now + '}')
      }
    }
    elseif ($path -eq '/api/info') {
      $list = (@(Get-LanIPs) | ForEach-Object { '"' + $_ + '"' }) -join ','
      Send-Text $res ('{"ips":[' + $list + '],"port":' + $port + ',"now":' + (NowMs) + ',"records":' + $ops.Count + '}')
    }
    else {
      $rel = [System.Uri]::UnescapeDataString($path).TrimStart('/')
      if ($rel -eq '') { $rel = 'index.html' }
      $full = [System.IO.Path]::GetFullPath((Join-Path $web ($rel -replace '/', '\')))
      if (-not $full.StartsWith($webFull, [System.StringComparison]::OrdinalIgnoreCase)) { Send-Text $res 'Forbidden' 'text/plain' 403 }
      else {
        if ([System.IO.Directory]::Exists($full)) { $full = Join-Path $full 'index.html' }
        if ([System.IO.File]::Exists($full)) {
          $ext = [System.IO.Path]::GetExtension($full).ToLower()
          $type = $types[$ext]; if (-not $type) { $type = 'application/octet-stream' }
          Send-Bytes $res ([System.IO.File]::ReadAllBytes($full)) $type
        } else { Send-Text $res 'Not found' 'text/plain; charset=utf-8' 404 }
      }
    }
  } catch {
    try { Send-Text $res '{"error":"server"}' 'application/json; charset=utf-8' 500 } catch {}
  } finally {
    try { $res.Close() } catch {}
  }
}
