Add-Type -AssemblyName System.Drawing

$clans = @(
    @{
        id = "emblem_nara"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\nara_clan_shadow_deer_emblem_1792187865933.jpg"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\emblem_nara_temp.png"
    },
    @{
        id = "emblem_akimichi"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\akimichi_clan_medallion_1792187871304.jpg"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\emblem_akimichi_temp.png"
    },
    @{
        id = "emblem_yamanaka"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\yamanaka_mind_body_switch_medallion_1792187865599.jpg"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\emblem_yamanaka_temp.png"
    },
    @{
        id = "emblem_aburame"
        src = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\aburame_kikaichu_medallion_1792187874841.jpg"
        temp = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\emblem_aburame_temp.png"
    }
)

foreach ($c in $clans) {
    Write-Host "Processing Clan Medallion: $($c.id)..."
    $src = [System.Drawing.Bitmap]::FromFile($c.src)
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

    # Flood fill outer black background from borders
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
            if (-not $isOuter[$n]) {
                $idx = $n * 4
                $maxC = [Math]::Max($bytes[$idx+2], [Math]::Max($bytes[$idx+1], $bytes[$idx]))
                if ($maxC -lt 25) {
                    $isOuter[$n] = $true
                    $qOut.Enqueue($n)
                }
            }
        }
    }

    # Apply alpha
    for ($i = 0; $i -lt ($w * $h); $i++) {
        $idx = $i * 4
        if ($isOuter[$i]) {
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
                # Smooth rim aura feathering
                $alpha = [int](($maxC - 10) / (25 - 10) * 255)
                if ($alpha -gt 255) { $alpha = 255 }
                if ($alpha -lt 0) { $alpha = 0 }
                $dstBytes[$idx+3] = [byte]$alpha
            }
        } else {
            $dstBytes[$idx+3] = 255
        }
    }

    [System.Runtime.InteropServices.Marshal]::Copy($dstBytes, 0, $dstData.Scan0, $byteCount)
    $src.UnlockBits($srcData)
    $dst.UnlockBits($dstData)
    $src.Dispose()

    $dst.Save($c.temp, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()
    Write-Host "  Saved temp PNG to: $($c.temp)"
}

Write-Host "Batch 2 Clan Medallions processed successfully!"
