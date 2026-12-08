# Levanta el SGR (Django) para que la app móvil lo alcance desde la red local.
# Uso: & .\scripts\levantar-sgr.ps1 -CarpetaSGR 'C:\ruta\al\Sistema-SGR'   (Ctrl+C para detenerlo)
# También puedes definir la variable de entorno SGR_CARPETA en lugar de -CarpetaSGR.
param(
  [string]$CarpetaSGR = $env:SGR_CARPETA,
  [int]$Puerto = 8000
)

if (-not $CarpetaSGR) {
  # Por defecto: carpeta Sistema-SGR-main\Sistema-SGR-main junto a la carpeta de trabajos.
  $CarpetaSGR = Join-Path $PSScriptRoot '..\..\..\Sistema-SGR-main\Sistema-SGR-main'
}
if (-not (Test-Path (Join-Path $CarpetaSGR 'manage.py'))) {
  Write-Error "No encuentro el SGR en '$CarpetaSGR'. Usa -CarpetaSGR o la variable SGR_CARPETA."
  exit 1
}

$ips = Get-NetIPConfiguration |
  Where-Object { $_.IPv4DefaultGateway } |
  ForEach-Object { $_.IPv4Address.IPAddress }

$env:DJANGO_ALLOWED_HOSTS = (@('localhost', '127.0.0.1', '10.0.2.2') + $ips) -join ','

Write-Host "SGR en la red local:" -ForegroundColor Cyan
foreach ($ip in $ips) { Write-Host "  http://${ip}:$Puerto/api/movil/v1" }
Write-Host ""

Set-Location $CarpetaSGR
& .\.venv\Scripts\python.exe manage.py runserver "0.0.0.0:$Puerto"
