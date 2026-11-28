# Fecha y hora: 2026-11-28 06:48:30-04:00
# Buscador inteligente en los 244 skills locales de Antigravity
param(
    [string]$Query = "",
    [string]$Categoria = ""
)

$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$skillsPath = "C:\Users\DELL\.gemini\config\skills"
$builtinPath = "C:\Users\DELL\.gemini\antigravity\builtin\skills"
$pluginsPath = "C:\Users\DELL\.gemini\config\plugins"

$allSkills = @()

# Escanear globales
Get-ChildItem -Directory $skillsPath | ForEach-Object {
    $sm = Join-Path $_.FullName "SKILL.md"
    $desc = ""
    if (Test-Path $sm) {
        $c = Get-Content -LiteralPath $sm -Raw
        if ($c -match "(?ms)description:\s*(.*?)\r?\n---") { $desc = $matches[1].Trim() }
    }
    $allSkills += [PSCustomObject]@{
        Nombre = $_.Name
        Tipo = "Global"
        Descripcion = $desc
        Ruta = $_.FullName
    }
}

# Escanear builtin
Get-ChildItem -Directory $builtinPath | ForEach-Object {
    $sm = Join-Path $_.FullName "SKILL.md"
    $desc = ""
    if (Test-Path $sm) {
        $c = Get-Content -LiteralPath $sm -Raw
        if ($c -match "(?ms)description:\s*(.*?)\r?\n---") { $desc = $matches[1].Trim() }
    }
    $allSkills += [PSCustomObject]@{
        Nombre = $_.Name
        Tipo = "Builtin"
        Descripcion = $desc
        Ruta = $_.FullName
    }
}

# Escanear plugins
Get-ChildItem -Recurse -Filter "SKILL.md" $pluginsPath | ForEach-Object {
    $desc = ""
    $c = Get-Content -LiteralPath $_.FullName -Raw
    if ($c -match "(?ms)description:\s*(.*?)\r?\n---") { $desc = $matches[1].Trim() }
    $allSkills += [PSCustomObject]@{
        Nombre = $_.Directory.Name
        Tipo = "Plugin"
        Descripcion = $desc
        Ruta = $_.Directory.FullName
    }
}

$results = $allSkills
if ($Query) {
    $results = $results | Where-Object {
        $_.Nombre -like "*$Query*" -or $_.Descripcion -like "*$Query*"
    }
}

if ($results.Count -eq 0) {
    Write-Host "No se encontraron skills locales para '$Query'." -ForegroundColor Yellow
    Write-Host "Recomendacion: Ejecutar 'npx skills find $Query' o consultar el Marketplace." -ForegroundColor Cyan
} else {
    Write-Host "=== Se encontraron $($results.Count) skills para '$Query' ===" -ForegroundColor Green
    $results | Select-Object Nombre, Tipo, @{N='Descripcion';E={ if ($_.Descripcion.Length -gt 100) { $_.Descripcion.Substring(0, 97) + "..." } else { $_.Descripcion } }} | Format-Table -AutoSize
}
