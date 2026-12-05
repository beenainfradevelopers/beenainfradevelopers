<#
  Watermarks the master photos in media-src/img into public/assets/img (Windows, no installs).
  Masters are never modified or published. Re-run after adding or replacing a photo:
      powershell -ExecutionPolicy Bypass -File scripts/watermark-images.ps1
  Videos use scripts/watermark-video.mjs (needs ffmpeg).
#>
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'media-src\img'
$dst = Join-Path $root 'public\assets\img'
$markPath = Join-Path $root 'media-src\watermark.png'
$name = 'BEENA INFRA & DEVELOPERS'
$phone = '+91 73859 22177'

function New-Mark([string]$path) {
  $probe = New-Object System.Drawing.Bitmap 10, 10
  $pg = [System.Drawing.Graphics]::FromImage($probe)
  $f1 = New-Object System.Drawing.Font 'Segoe UI Black', 56, ([System.Drawing.FontStyle]::Regular), 'Pixel'
  $f2 = New-Object System.Drawing.Font 'Segoe UI Semibold', 38, ([System.Drawing.FontStyle]::Regular), 'Pixel'
  $w = [int][Math]::Ceiling([Math]::Max($pg.MeasureString($name, $f1).Width, $pg.MeasureString($phone, $f2).Width)) + 24
  $pg.Dispose(); $probe.Dispose()
  $bmp = New-Object System.Drawing.Bitmap $w, 150
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAlias'
  $shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(150, 0, 0, 0))
  $white = [System.Drawing.Brushes]::White
  $gold = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#FFD36B'))
  $g.DrawString($name, $f1, $shadow, 14, 8); $g.DrawString($name, $f1, $white, 10, 4)
  $g.DrawString($phone, $f2, $shadow, 14, 82); $g.DrawString($phone, $f2, $gold, 10, 78)
  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
}
New-Mark $markPath

$mark = [System.Drawing.Image]::FromFile($markPath)
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$q = New-Object System.Drawing.Imaging.EncoderParameters 1
$q.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 88L
$cm = New-Object System.Drawing.Imaging.ColorMatrix
$cm.Matrix33 = 0.72   # mark opacity
$attr = New-Object System.Drawing.Imaging.ImageAttributes
$attr.SetColorMatrix($cm)

Get-ChildItem $src -Filter *.jpg | ForEach-Object {
  $img = [System.Drawing.Image]::FromFile($_.FullName)
  $bmp = New-Object System.Drawing.Bitmap $img.Width, $img.Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.DrawImage($img, 0, 0, $img.Width, $img.Height)
  # mark: 76% of image width, centred, in the lower third (away from edges so a simple crop does not remove it)
  $mw = [int]($img.Width * 0.76); $mh = [int]($mw * $mark.Height / $mark.Width)
  $mx = [int](($img.Width - $mw) / 2); $my = [int]($img.Height * 0.80)
  $g.DrawImage($mark, (New-Object System.Drawing.Rectangle $mx, $my, $mw, $mh), 0, 0, $mark.Width, $mark.Height, [System.Drawing.GraphicsUnit]::Pixel, $attr)
  $g.Dispose(); $img.Dispose()
  $out = Join-Path $dst $_.Name
  $bmp.Save($out, $codec, $q); $bmp.Dispose()
  "{0}: {1} KB" -f $_.Name, [int]((Get-Item $out).Length / 1KB)
}
$mark.Dispose()
