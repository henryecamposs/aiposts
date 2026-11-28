# Fecha y hora: 2026-11-28 06:41:00-04:00
# Restaurador de Configuracion de Antigravity en Nueva Maquina
param(
    [Parameter(Mandatory=$true)]
    [string]$BackupZip
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $BackupZip)) {
    Write-Error "No se encontro el archivo de respaldo: $BackupZip"
    exit 1
}

Write-Host "Restaurando configuracion de Antigravity desde: $BackupZip..." -ForegroundColor Cyan

$geminiDir = "$env:USERPROFILE\.gemini"
if (-not (Test-Path $geminiDir)) {
    New-Item -ItemType Directory -Path $geminiDir -Force | Out-Null
}

$tempExtract = Join-Path $env:TEMP "antigravity_restore_temp_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
New-Item -ItemType Directory -Path $tempExtract -Force | Out-Null

try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::ExtractToDirectory($BackupZip, $tempExtract)

    # 1. Restaurar config/
    $extractedConfig = Join-Path $tempExtract "config"
    if (Test-Path $extractedConfig) {
        $targetConfig = Join-Path $geminiDir "config"
        Copy-Item -Path "$extractedConfig\*" -Destination $targetConfig -Recurse -Force
        Write-Host "Configuracion y skills restaurados en: $targetConfig" -ForegroundColor Green
    }

    # 2. Restaurar GEMINI.md
    $extractedGeminiMd = Join-Path $tempExtract "GEMINI.md"
    if (Test-Path $extractedGeminiMd) {
        Copy-Item -Path $extractedGeminiMd -Destination (Join-Path $geminiDir "GEMINI.md") -Force
        Write-Host "GEMINI.md restaurado con exito." -ForegroundColor Green
    }

    # 3. Restaurar agents si existe
    $extractedAgents = Join-Path $tempExtract "agents"
    if (Test-Path $extractedAgents) {
        $targetAgents = "$env:USERPROFILE\.agents"
        Copy-Item -Path "$extractedAgents\*" -Destination $targetAgents -Recurse -Force
        Write-Host "Agentes restaurados en: $targetAgents" -ForegroundColor Green
    }

    Write-Host "✅ Restauracion completa. Reinicia Antigravity para aplicar todos los skills y reglas." -ForegroundColor Green
} finally {
    Remove-Item -Path $tempExtract -Recurse -Force -ErrorAction SilentlyContinue
}
