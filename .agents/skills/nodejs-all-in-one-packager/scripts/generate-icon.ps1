Add-Type -AssemblyName System.Drawing

param(
    [string]$OutPath = "app.ico",
    [string]$TitleChar = "$",
    [int]$Size = 64
)

$bmp = New-Object System.Drawing.Bitmap($Size, $Size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.Clear([System.Drawing.Color]::Transparent)

# Base Circular Gradiente
$rect = New-Object System.Drawing.Rectangle(2, 2, ($Size - 4), ($Size - 4))
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(16, 185, 129), [System.Drawing.Color]::FromArgb(6, 78, 59), 45.0)
$g.FillEllipse($bgBrush, $rect)

# Borde Dorado
$goldPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(250, 204, 21), 2.5)
$g.DrawEllipse($goldPen, 3, 3, ($Size - 6), ($Size - 6))

# Texto o Símbolo Central
$fontSize = [int]($Size * 0.35)
$font = New-Object System.Drawing.Font('Arial Black', $fontSize, [System.Drawing.FontStyle]::Bold)
$textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center

$g.DrawString($TitleChar, $font, $textBrush, ($Size / 2), ($Size / 2), $sf)
$g.Dispose()

$hIcon = $bmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream($OutPath, [System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()
$bmp.Dispose()
Write-Host "Icono generado en: $OutPath"

