# Fecha y hora: 2026-11-28 06:41:00-04:00
# Respaldo Integral de Antigravity (Configuraciones, Skills, Reglas y Perfiles)
param(
    [string]$Destino = "$env:USERPROFILE\Desktop"
)

$ErrorActionPreference = 'Stop'
$fecha = Get-Date -Format 'yyyyMMdd_HHmmss'
$zipSalida = Join-Path $Destino "antigravity-config-backup-$fecha.zip"

Write-Host "Iniciando respaldo de Antigravity en $zipSalida..." -ForegroundColor Cyan

$tempDir = Join-Path $env:TEMP "antigravity_backup_$fecha"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

try {
    # 1. Respaldar .gemini\config (skills, rules, workflows, hooks, mcp)
    $configSrc = "$env:USERPROFILE\.gemini\config"
    if (Test-Path $configSrc) {
        Copy-Item -Path $configSrc -Destination (Join-Path $tempDir "config") -Recurse -Force
    }

    # 2. Respaldar GEMINI.md
    $geminiMd = "$env:USERPROFILE\.gemini\GEMINI.md"
    if (Test-Path $geminiMd) {
        Copy-Item -Path $geminiMd -Destination $tempDir -Force
    }

    # 3. Respaldar .agents y .claude si existen
    if (Test-Path "$env:USERPROFILE\.agents") {
        Copy-Item -Path "$env:USERPROFILE\.agents" -Destination (Join-Path $tempDir "agents") -Recurse -Force
    }

    # 4. Comprimir en Zip
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory($tempDir, $zipSalida)
    
    $mb = [math]::Round((Get-Item $zipSalida).Length / 1MB, 2)
    Write-Host "✅ Respaldo de Antigravity creado exitosamente: $zipSalida ($mb MB)" -ForegroundColor Green
} finally {
    Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
}
