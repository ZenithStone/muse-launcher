# 生成高清应用图标：resources/icon.png (1024x1024，供 macOS 自动转 .icns) 与 resources/icon.ico (256x256，供 Windows)
Add-Type -AssemblyName System.Drawing

function New-MuseIconBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.Clear([System.Drawing.Color]::Transparent)

  $pad = [int]([Math]::Round($size * 0.06))
  $inner = $size - ($pad * 2)
  $rect = New-Object System.Drawing.Rectangle $pad, $pad, $inner, $inner
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, ([System.Drawing.Color]::FromArgb(30, 30, 36)), ([System.Drawing.Color]::FromArgb(14, 14, 18)), 45

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $r = [int]([Math]::Round($inner * 0.24))
  $path.AddArc($pad, $pad, $r, $r, 180, 90)
  $path.AddArc($pad + $inner - $r, $pad, $r, $r, 270, 90)
  $path.AddArc($pad + $inner - $r, $pad + $inner - $r, $r, $r, 0, 90)
  $path.AddArc($pad, $pad + $inner - $r, $r, $r, 90, 90)
  $path.CloseFigure()
  $g.FillPath($brush, $path)

  # 精致细高光描边（Apple 质感）
  $penWidth = [Math]::Max(2, [int]([Math]::Round($size * 0.008)))
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(65, 255, 255, 255)), $penWidth
  $g.DrawPath($pen, $path)

  $fontSize = [int]([Math]::Round($size * 0.48))
  $font = New-Object System.Drawing.Font 'Segoe UI', $fontSize, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = 'Center'
  $sf.LineAlignment = 'Center'
  $yOffset = [int]([Math]::Round($size * 0.02))
  $g.DrawString('M', $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF 0, $yOffset, $size, $size), $sf)

  $pen.Dispose()
  $font.Dispose()
  $brush.Dispose()
  $path.Dispose()
  $g.Dispose()
  return $bmp
}

$resDir = Join-Path $PSScriptRoot '..\resources'
New-Item -ItemType Directory -Force $resDir | Out-Null

# 1024x1024 PNG 供 macOS 打包生成高清 .icns
$bmp1024 = New-MuseIconBitmap 1024
$pngPath = Join-Path $resDir 'icon.png'
$bmp1024.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp1024.Dispose()

# 256x256 PNG 内嵌 ICO 供 Windows
$bmp256 = New-MuseIconBitmap 256
$ms = New-Object System.IO.MemoryStream
$bmp256.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $ms.ToArray()
$bmp256.Dispose()

$icoPath = Join-Path $resDir 'icon.ico'
$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter $fs
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32)
$bw.Write([UInt32]$pngBytes.Length); $bw.Write([UInt32]22)
$bw.Write($pngBytes)
$bw.Close()

Write-Output "Generated icon.png (1024x1024) and icon.ico (256x256)"
