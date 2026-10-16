Add-Type -AssemblyName System.Drawing

$frames = @(
    @{
        id = "frame_hokage"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\hokage_avatar_frame_png_1792171652910.jpg"
        dst = "C:\Users\Acer\Desktop\Наруто\client\public\frames\frame_hokage_mlbb.png"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\frame_hokage_temp.png"
    },
    @{
        id = "frame_rinnegan"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\rinnegan_six_paths_frame_1792171649609.jpg"
        dst = "C:\Users\Acer\Desktop\Наруто\client\public\frames\frame_rinnegan_mlbb.png"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\frame_rinnegan_temp.png"
    },
    @{
        id = "frame_sage"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\mlbb_sage_mode_avatar_frame_1792171648912.jpg"
        dst = "C:\Users\Acer\Desktop\Наруто\client\public\frames\frame_sage_mlbb.png"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\frame_sage_temp.png"
    },
    @{
        id = "frame_susanoo"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\susanoo_astral_armor_frame_1792171648586.jpg"
        dst = "C:\Users\Acer\Desktop\Наруто\client\public\frames\frame_susanoo_mlbb.png"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\frame_susanoo_temp.png"
    },
    @{
        id = "frame_sannin"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\sannin_avatar_frame_1792172810880.jpg"
        dst = "C:\Users\Acer\Desktop\Наруто\client\public\frames\frame_sannin_mlbb.png"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\frame_sannin_temp.png"
    }
)

foreach ($f in $frames) {
    Write-Host "Processing: $($f.id)..."
    $src = [System.Drawing.Bitmap]::FromFile($f.src)
    $w = $src.Width
    $h = $src.Height
    $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
    $srcData = $src.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $dstData = $dst.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::WriteOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    $byteCount = $srcData.Stride * $h
    $bytes = New-Object byte[] $byteCount
    $dstBytes = New-Object byte[] $byteCount
    [System.Runtime.InteropServices.Marshal]::Copy($srcData.Scan0, $bytes, 0, $byteCount)
    [System.Array]::Copy($bytes, $dstBytes, $byteCount)

    # 1. Detect center viewport bounds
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
    Write-Host "  Viewport: left=$left, right=$right, top=$top, bottom=$bottom (size: $($right-$left)x$($bottom-$top))"

    # Inner viewport flood fill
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

    # 2. Outer background flood fill from 4 borders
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
                # Dark void threshold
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

    $dst.Save($f.temp, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()
    Write-Host "  Saved temp PNG to: $($f.temp)"
}

Write-Host "All frames processed successfully!"
