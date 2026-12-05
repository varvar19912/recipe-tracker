Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$iconsDir = Join-Path $root "public\icons"
New-Item -ItemType Directory -Force -Path $iconsDir | Out-Null

function New-Icon {
    param(
        [int]$Size,
        [string]$OutFile,
        [double]$CircleRatio = 0.66,
        [double]$FontRatio = 0.42
    )

    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $interface = [System.Drawing.ColorTranslator]::FromHtml("#E7CBD8")
    $ink = [System.Drawing.ColorTranslator]::FromHtml("#7E4E65")
    $background = New-Object System.Drawing.SolidBrush $interface
    $graphics.FillRectangle($background, 0, 0, $Size, $Size)

    $diameter = [int]($Size * $CircleRatio)
    $offset = [int](($Size - $diameter) / 2)
    $white = [System.Drawing.Brushes]::White
    $graphics.FillEllipse($white, $offset, $offset, $diameter, $diameter)

    $fontSize = [single]($Size * $FontRatio)
    $font = New-Object System.Drawing.Font "Segoe UI", $fontSize, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $textBrush = New-Object System.Drawing.SolidBrush $ink
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF 0, 0, $Size, $Size
    $letter = [string][char]0x041A
    $graphics.DrawString($letter, $font, $textBrush, $rect, $format)

    $graphics.Dispose()
    $bitmap.Save($OutFile, [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
    Write-Host "Создан $OutFile"
}

New-Icon -Size 192 -OutFile (Join-Path $iconsDir "icon-192.png") -CircleRatio 0.68 -FontRatio 0.44
New-Icon -Size 512 -OutFile (Join-Path $iconsDir "icon-512.png") -CircleRatio 0.68 -FontRatio 0.44
New-Icon -Size 180 -OutFile (Join-Path $iconsDir "apple-touch-icon.png") -CircleRatio 0.70 -FontRatio 0.46
New-Icon -Size 512 -OutFile (Join-Path $iconsDir "icon-maskable-512.png") -CircleRatio 0.58 -FontRatio 0.38
