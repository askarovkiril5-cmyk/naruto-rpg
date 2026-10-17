Add-Type -AssemblyName System.Drawing

$baseDir = (Get-Item .).FullName
$targetPublic = Join-Path $baseDir "client\public\frames"
$targetDist = Join-Path $baseDir "client\dist\frames"
$brainDir = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7"

$items = @(
    @{
        id = "frame_streak_unbroken"
        src = Join-Path $brainDir "vanguard_avatar_frame_5gems_1792244563349.jpg"
        dstPub = Join-Path $targetPublic "frame_streak_unbroken_mlbb.png"
        dstDist = Join-Path $targetDist "frame_streak_unbroken_mlbb.png"
    },
    @{
        id = "frame_izanagi_mangekyo"
        src = Join-Path $brainDir "izanagi_mangekyo_avatar_frame_png_1792244543894.jpg"
        dstPub = Join-Path $targetPublic "frame_izanagi_mangekyo_mlbb.png"
        dstDist = Join-Path $targetDist "frame_izanagi_mangekyo_mlbb.png"
    }
)

foreach ($f in $items) {
    Write-Host "================================================"
    Write-Host "Processing: $($f.id)..."
    Write-Host "Source: $($f.src)"

    if (-not (Test-Path $f.src)) {
        Write-Error "Source file not found: $($f.src)"
        continue
    }

    $src = [System.Drawing.Bitmap]::FromFile($f.src)
    $w = $src.Width
    $h = $src.Height
    Write-Host "Dimensions: $w x $h"

    $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
    $srcData = $src.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $dstData = $dst.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::WriteOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    $byteCount = $srcData.Stride * $h
    $bytes = New-Object byte[] $byteCount
    $dstBytes = New-Object byte[] $byteCount
    [System.Runtime.InteropServices.Marshal]::Copy($srcData.Scan0, $bytes, 0, $byteCount)
    [System.Array]::Copy($bytes, $dstBytes, $byteCount)

    # 1. Detect inner center viewport boundary
    $cx = [int]($w / 2)
    $cy = [int]($h / 2)

    $left = $cx
    while ($left -gt 100) {
        $idx = ($cy * $w + $left) * 4
        if ($bytes[$idx+2] -gt 45 -or $bytes[$idx+1] -gt 45 -or $bytes[$idx] -gt 45) { break }
        $left--
    }
    $right = $cx
    while ($right -lt ($w - 100)) {
        $idx = ($cy * $w + $right) * 4
        if ($bytes[$idx+2] -gt 45 -or $bytes[$idx+1] -gt 45 -or $bytes[$idx] -gt 45) { break }
        $right++
    }
    $top = $cy
    while ($top -gt 100) {
        $idx = ($top * $w + $cx) * 4
        if ($bytes[$idx+2] -gt 45 -or $bytes[$idx+1] -gt 45 -or $bytes[$idx] -gt 45) { break }
        $top--
    }
    $bottom = $cy
    while ($bottom -lt ($h - 100)) {
        $idx = ($bottom * $w + $cx) * 4
        if ($bytes[$idx+2] -gt 45 -or $bytes[$idx+1] -gt 45 -or $bytes[$idx] -gt 45) { break }
        $bottom++
    }
    Write-Host "Detected Viewport: left=$left, right=$right, top=$top, bottom=$bottom (size: $($right-$left)x$($bottom-$top))"

    # Inner viewport BFS flood fill
    $isInner = New-Object bool[] ($w * $h)
    $qIn = New-Object System.Collections.Generic.Queue[int]
    $centerIdx = $cy * $w + $cx
    $isInner[$centerIdx] = $true
    $qIn.Enqueue($centerIdx)

    while ($qIn.Count -gt 0) {
        $curr = $qIn.Dequeue()
        $px = $curr % $w
        $py = [int]($curr / $w)

        $neighbors = @()
        if ($px -gt ($left - 15)) { $neighbors += ($curr - 1) }
        if ($px -lt ($right + 15)) { $neighbors += ($curr + 1) }
        if ($py -gt ($top - 15)) { $neighbors += ($curr - $w) }
        if ($py -lt ($bottom + 15)) { $neighbors += ($curr + $w) }

        foreach ($n in $neighbors) {
            if (-not $isInner[$n]) {
                $idx = $n * 4
                $maxC = [Math]::Max($bytes[$idx+2], [Math]::Max($bytes[$idx+1], $bytes[$idx]))
                if ($maxC -lt 40) {
                    $isInner[$n] = $true
                    $qIn.Enqueue($n)
                }
            }
        }
    }

    # 2. Outer background BFS flood fill from 4 borders
    $isOuter = New-Object bool[] ($w * $h)
    $qOut = New-Object System.Collections.Generic.Queue[int]

    for ($x = 0; $x -lt $w; $x++) {
        $qOut.Enqueue($x)
        $qOut.Enqueue(($h - 1) * $w + $x)
        $isOuter[$x] = $true
        $isOuter[($h - 1) * $w + $x] = $true
    }
    for ($y = 0; $y -lt $h; $y++) {
        $qOut.Enqueue($y * $w)
        $qOut.Enqueue($y * $w + ($w - 1))
        $isOuter[$y * $w] = $true
        $isOuter[$y * $w + ($w - 1)] = $true
    }

    while ($qOut.Count -gt 0) {
        $curr = $qOut.Dequeue()
        $px = $curr % $w
        $py = [int]($curr / $w)

        $neighbors = @()
        if ($px -gt 0) { $neighbors += ($curr - 1) }
        if ($px -lt ($w - 1)) { $neighbors += ($curr + 1) }
        if ($py -gt 0) { $neighbors += ($curr - $w) }
        if ($py -lt ($h - 1)) { $neighbors += ($curr + $w) }

        foreach ($n in $neighbors) {
            if (-not $isOuter[$n] -and -not $isInner[$n]) {
                $idx = $n * 4
                $maxC = [Math]::Max($bytes[$idx+2], [Math]::Max($bytes[$idx+1], $bytes[$idx]))
                if ($maxC -lt 25) {
                    $isOuter[$n] = $true
                    $qOut.Enqueue($n)
                }
            }
        }
    }

    # 3. Apply alpha channels
    for ($i = 0; $i -lt ($w * $h); $i++) {
        $idx = $i * 4
        if ($isInner[$i]) {
            # 100% transparent cutout for player avatar
            $dstBytes[$idx] = 0
            $dstBytes[$idx+1] = 0
            $dstBytes[$idx+2] = 0
            $dstBytes[$idx+3] = 0
        } elseif ($isOuter[$i]) {
            # Outer background
            $b = [double]$bytes[$idx]
            $g = [double]$bytes[$idx+1]
            $r = [double]$bytes[$idx+2]
            $maxC = [Math]::Max($r, [Math]::Max($g, $b))
            if ($maxC -le 10) {
                $dstBytes[$idx] = 0
                $dstBytes[$idx+1] = 0
                $dstBytes[$idx+2] = 0
                $dstBytes[$idx+3] = 0
            } else {
                # Smooth aura / spark rim feathering
                $alpha = [int](($maxC - 10) / (25 - 10) * 255)
                if ($alpha -gt 255) { $alpha = 255 }
                if ($alpha -lt 0) { $alpha = 0 }
                $dstBytes[$idx+3] = [byte]$alpha
            }
        } else {
            # Solid 3D frame body
            $dstBytes[$idx+3] = 255
        }
    }

    [System.Runtime.InteropServices.Marshal]::Copy($dstBytes, 0, $dstData.Scan0, $byteCount)
    $src.UnlockBits($srcData)
    $dst.UnlockBits($dstData)
    $src.Dispose()

    # Save to public and dist directories
    $dst.Save($f.dstPub, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Save($f.dstDist, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()

    $pubSize = (Get-Item $f.dstPub).Length
    Write-Host "[SUCCESS] Generated 3D CGI frame: $($f.id)"
    Write-Host "  Public: $($f.dstPub) ($pubSize bytes)"
    Write-Host "  Dist:   $($f.dstDist)"
}

Write-Host "================================================"
Write-Host "ALL REMAINING 3D CGI FRAMES PROCESSED!"
