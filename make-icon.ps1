Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName PresentationFramework

$sizes = @(256, 64, 48, 32, 16)
$bitmaps = @()

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    # Background: deep navy circle
    $navy = [System.Drawing.Color]::FromArgb(255, 5, 10, 26)
    $g.Clear($navy)

    # Draw a circular clip region
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(0, 0, $size, $size)
    $g.SetClip($path)

    # Star field — small white dots
    $rng = New-Object System.Random(42)
    $starBrush = [System.Drawing.Brushes]::White
    $starCount = [int]($size * $size * 0.004)
    for ($i = 0; $i -lt $starCount; $i++) {
        $sx = $rng.Next(0, $size)
        $sy = $rng.Next(0, $size)
        $sr = [Math]::Max(1, [int]($size * 0.005))
        $g.FillEllipse($starBrush, $sx, $sy, $sr, $sr)
    }

    $cx = $size / 2
    $cy = $size / 2
    $r  = $size * 0.38

    # Outer orbit ring — cyan glow
    $cyanGlow = [System.Drawing.Color]::FromArgb(60, 0, 200, 255)
    $penGlow = New-Object System.Drawing.Pen([System.Drawing.SolidBrush]::new($cyanGlow), ($size * 0.045))
    $ringX = $cx - $r
    $ringY = $cy - $r
    $ringD = $r * 2
    $g.DrawEllipse($penGlow, $ringX, $ringY, $ringD, $ringD)

    # Orbit ring — solid cyan
    $cyan = [System.Drawing.Color]::FromArgb(255, 0, 200, 255)
    $penRing = New-Object System.Drawing.Pen($cyan, [Math]::Max(1, $size * 0.025))
    $g.DrawEllipse($penRing, $ringX, $ringY, $ringD, $ringD)

    # Tilt the ring — draw ellipse for 3D orbit look
    $ry2 = $r * 0.38
    $ringY2 = $cy - $ry2
    $ringD2 = $ry2 * 2
    $penRing2 = New-Object System.Drawing.Pen($cyan, [Math]::Max(1, $size * 0.018))
    $g.DrawEllipse($penRing2, $ringX, $ringY2, $ringD, $ringD2)

    # Planet/Earth in center
    $earthR = $size * 0.22
    $earthBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        [System.Drawing.PointF]::new($cx - $earthR, $cy - $earthR),
        [System.Drawing.PointF]::new($cx + $earthR, $cy + $earthR),
        [System.Drawing.Color]::FromArgb(255, 0, 80, 180),
        [System.Drawing.Color]::FromArgb(255, 0, 140, 80)
    )
    $g.FillEllipse($earthBrush, $cx - $earthR, $cy - $earthR, $earthR * 2, $earthR * 2)

    # Earth highlight
    $highlight = [System.Drawing.Color]::FromArgb(60, 255, 255, 255)
    $hlBrush = New-Object System.Drawing.SolidBrush($highlight)
    $hlR = $earthR * 0.55
    $g.FillEllipse($hlBrush, $cx - $earthR * 0.6, $cy - $earthR * 0.65, $hlR, $hlR * 0.7)

    # Satellite on orbit ring (top-right position)
    $satAngle = -45 * [Math]::PI / 180
    $satX = $cx + $r * [Math]::Cos($satAngle)
    $satY = $cy + $r * 0.38 * [Math]::Sin($satAngle)
    $satSize = [Math]::Max(3, $size * 0.10)
    $goldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 184, 0))

    # Satellite body
    $g.FillRectangle($goldBrush, $satX - $satSize * 0.25, $satY - $satSize * 0.2, $satSize * 0.5, $satSize * 0.4)

    # Solar panels (left and right wings)
    $panelW = $satSize * 0.65
    $panelH = $satSize * 0.22
    $g.FillRectangle($goldBrush, $satX - $satSize * 0.25 - $panelW, $satY - $panelH / 2, $panelW, $panelH)
    $g.FillRectangle($goldBrush, $satX + $satSize * 0.25, $satY - $panelH / 2, $panelW, $panelH)

    # ORBIT text (only on larger sizes)
    if ($size -ge 48) {
        $fontSize = [Math]::Max(6, $size * 0.11)
        $font = New-Object System.Drawing.Font("Consolas", $fontSize, [System.Drawing.FontStyle]::Bold)
        $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 0, 200, 255))
        $sf = New-Object System.Drawing.StringFormat
        $sf.Alignment = [System.Drawing.StringAlignment]::Center
        $g.DrawString("ORBIT", $font, $textBrush, $cx, $cy + $earthR + $size * 0.03, $sf)
        $font.Dispose()
    }

    $g.ResetClip()
    $g.Dispose()
    $bitmaps += $bmp
}

# Write ICO file manually (ICO format)
$icoPath = "C:\AI-Tools\Space-Dashboard\orbit.ico"
$stream = [System.IO.File]::Open($icoPath, [System.IO.FileMode]::Create)
$writer = New-Object System.IO.BinaryWriter($stream)

$count = $bitmaps.Count

# ICO header: reserved(2) + type(2) + count(2)
$writer.Write([uint16]0)   # reserved
$writer.Write([uint16]1)   # type = ICO
$writer.Write([uint16]$count)

# Each image is stored as PNG inside the ICO for sizes >= 256, BMP for others
$imageData = @()
foreach ($bmp in $bitmaps) {
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $imageData += ,$ms.ToArray()
    $ms.Dispose()
}

# Directory entries start at offset 6 + count*16
$dataOffset = 6 + $count * 16

foreach ($i in 0..($count - 1)) {
    $sz = $sizes[$i]
    $data = $imageData[$i]
    $w = if ($sz -ge 256) { 0 } else { $sz }
    $h = if ($sz -ge 256) { 0 } else { $sz }
    $writer.Write([byte]$w)          # width (0 = 256)
    $writer.Write([byte]$h)          # height (0 = 256)
    $writer.Write([byte]0)           # color count
    $writer.Write([byte]0)           # reserved
    $writer.Write([uint16]1)         # color planes
    $writer.Write([uint16]32)        # bits per pixel
    $writer.Write([uint32]$data.Length)
    $writer.Write([uint32]$dataOffset)
    $dataOffset += $data.Length
}

foreach ($data in $imageData) {
    $writer.Write($data)
}

$writer.Close()
$stream.Close()
foreach ($bmp in $bitmaps) { $bmp.Dispose() }

Write-Host "Icon created: $icoPath"
