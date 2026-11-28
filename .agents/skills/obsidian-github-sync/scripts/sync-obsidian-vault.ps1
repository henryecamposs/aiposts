# Fecha y hora: 2026-11-28 06:41:00-04:00
# Sincronizador de la Boveda de Obsidian con GitHub
param(
    [string]$VaultPath = "C:\Users\DELL\OneDrive\boveda Conocimientos\Conocimientos",
    [string]$RemoteUrl = "https://github.com/henryecamposs/segundo-cerebro-obsidian.git",
    [string]$Mensaje = ""
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path -LiteralPath $VaultPath)) {
    Write-Error "No se encontro la ruta de la boveda: $VaultPath"
    exit 1
}

Set-Location -LiteralPath $VaultPath
Write-Host "Iniciando sincronizacion de Obsidian: $VaultPath" -ForegroundColor Cyan

# Configuraciones de robustez Git en Windows / OneDrive
git config core.longpaths true
git config core.fscache false
git config core.preloadindex false
git config http.postBuffer 524288000
git config http.version HTTP/1.1

# Verificar remote
$remotes = git remote
if ($remotes -notcontains 'origin') {
    git remote add origin $RemoteUrl
}

# Pull inicial con rebase por si hay cambios remotos
Write-Host "Verificando cambios remotos..." -ForegroundColor Yellow
try {
    git pull --rebase origin main 2>$null
} catch {
    Write-Warning "No se pudo realizar pull automatico (puede ser rama inicial)."
}

# Agregar cambios respetando gitignore
git add .gitignore
$dirs = Get-ChildItem -Directory
foreach ($d in $dirs) {
    git add "$($d.FullName)"
}
git add -u
git add "*.md"

# Verificar si hay cambios
$status = git status --short
if (-not $status) {
    Write-Host "Boveda al dia. No hay cambios pendientes por commitear." -ForegroundColor Green
    exit 0
}

if (-not $Mensaje) {
    $fecha = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    $Mensaje = "feat: sync Segundo Cerebro Henry Campos - $fecha"
}

git commit -m "$Mensaje"
Write-Host "Subiendo cambios a origin main..." -ForegroundColor Cyan
git branch -M main
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Sincronizacion completada con exito en GitHub!" -ForegroundColor Green
} else {
    Write-Error "Fallo la sincronizacion con GitHub (Exit code: $LASTEXITCODE)"
}
