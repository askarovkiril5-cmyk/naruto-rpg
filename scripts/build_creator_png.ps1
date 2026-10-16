Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\mlbb_mythic_avatar_frame_v3_1792168954686.jpg"
$outPath = "C:\Users\Acer\Desktop\Наруто\client\public\frames\frame_creator_genesis_mlbb.png"

Write-Host "Loading master render from: $srcPath"
$src = [System.Drawing.Bitmap]::FromFile($srcPath)
$width = $src.Width
$height = $src.Height
Write-Host "Dimensions: ${width}x${height}"

$dst = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

$rect = New-Object System.Drawing.Rectangle(0, 0, $width, $height)
$srcData = $src.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$dstData = $dst.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::WriteOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

$byteCount = $srcData.Stride * $height
$srcBytes = New-Object byte[] $byteCount
$dstBytes = New-Object byte[] $byteCount

[System.Runtime.InteropServices.Marshal]::Copy($srcData.Scan0, $srcBytes, 0, $byteCount)
[System.Array]::Copy($srcBytes, $dstBytes, $byteCount)

# Function to check if a point is inside the pedestal body
function IsInsidePedestal([int]$x, [int]$y) {
    if ($y -lt 748 -or $y -gt 974) { return $false }
    
    # Calculate exact silhouette boundary at height y
    $minX = 260
    $maxX = 764
    if ($y -ge 748 -and $y -le 780) {
        $minX = 275
        $maxX = 749
    } elseif ($y -gt 780 -and $y -le 880) {
        $minX = 305
        $maxX = 719
    } elseif ($y -gt 880 -and $y -le 920) {
        $minX = 285
        $maxX = 739
    } elseif ($y -gt 920 -and $y -le 955) {
        $minX = 264
        $maxX = 760
    } elseif ($y -gt 955 -and $y -le 974) {
        $minX = 258
        $maxX = 766
    }
    
    return ($x -ge $minX -and $x -le $maxX)
}

# 1. Viewport cutout check
$isCenterCutout = New-Object bool[] ($width * $height)
$cornerRadius = 75
$left = 295
$right = 729
$top = 290
$bottom = 724

for ($y = $top; $y -le $bottom; $y++) {
    for ($x = $left; $x -le $right; $x++) {
        $inCorner = $false
        # Top-left
        if ($x -lt ($left + $cornerRadius) -and $y -lt ($top + $cornerRadius)) {
            $dx = $x - ($left + $cornerRadius)
            $dy = $y - ($top + $cornerRadius)
            if (($dx * $dx + $dy * $dy) -gt ($cornerRadius * $cornerRadius)) { $inCorner = $true }
        }
        # Top-right
        if ($x -gt ($right - $cornerRadius) -and $y -lt ($top + $cornerRadius)) {
            $dx = $x - ($right - $cornerRadius)
            $dy = $y - ($top + $cornerRadius)
            if (($dx * $dx + $dy * $dy) -gt ($cornerRadius * $cornerRadius)) { $inCorner = $true }
        }
        # Bottom-left
        if ($x -lt ($left + $cornerRadius) -and $y -gt ($bottom - $cornerRadius)) {
            $dx = $x - ($left + $cornerRadius)
            $dy = $y - ($bottom - $cornerRadius)
            if (($dx * $dx + $dy * $dy) -gt ($cornerRadius * $cornerRadius)) { $inCorner = $true }
        }
        # Bottom-right
        if ($x -gt ($right - $cornerRadius) -and $y -gt ($bottom - $cornerRadius)) {
            $dx = $x - ($right - $cornerRadius)
            $dy = $y - ($bottom - $cornerRadius)
            if (($dx * $dx + $dy * $dy) -gt ($cornerRadius * $cornerRadius)) { $inCorner = $true }
        }

        if (-not $inCorner) {
            $isCenterCutout[$y * $width + $x] = $true
        }
    }
}

# 2. Outer background flood-fill
Write-Host "Finding outer black background..."
$isBg = New-Object bool[] ($width * $height)
$queue = New-Object System.Collections.Generic.Queue[int]

for ($x = 0; $x -lt $width; $x++) {
    $queue.Enqueue($x)
    $queue.Enqueue(($height - 1) * $width + $x)
    $isBg[$x] = $true
    $isBg[($height - 1) * $width + $x] = $true
}
for ($y = 0; $y -lt $height; $y++) {
    $queue.Enqueue($y * $width)
    $queue.Enqueue($y * $width + ($width - 1))
    $isBg[$y * $width] = $true
    $isBg[$y * $width + ($width - 1)] = $true
}

while ($queue.Count -gt 0) {
    $curr = $queue.Dequeue()
    $cy = [int]($curr / $width)
    $cx = $curr % $width

    $neighbors = @()
    if ($cx -gt 0) { $neighbors += ($curr - 1) }
    if ($cx -lt ($width - 1)) { $neighbors += ($curr + 1) }
    if ($cy -gt 0) { $neighbors += ($curr - $width) }
    if ($cy -lt ($height - 1)) { $neighbors += ($curr + $width) }

    foreach ($n in $neighbors) {
        if (-not $isBg[$n]) {
            $ny = [int]($n / $width)
            $nx = $n % $width

            # Stop at pedestal
            if (IsInsidePedestal $nx $ny) { continue }

            $idx = $n * 4
            $b = $srcBytes[$idx]
            $g = $srcBytes[$idx + 1]
            $r = $srcBytes[$idx + 2]
            $maxC = [Math]::Max($r, [Math]::Max($g, $b))

            if ($maxC -le 22) {
                $isBg[$n] = $true
                $queue.Enqueue($n)
            }
        }
    }
}

# 3. Enclosed pockets
for ($y = 0; $y -lt $height; $y++) {
    for ($x = 0; $x -lt $width; $x++) {
        $idx = ($y * $width + $x) * 4
        $b = $srcBytes[$idx]
        $g = $srcBytes[$idx + 1]
        $r = $srcBytes[$idx + 2]
        $maxC = [Math]::Max($r, [Math]::Max($g, $b))

        # Crown pocket
        if ($y -lt 235 -and ($x -lt 430 -or $x -gt 594)) {
            if ($maxC -lt 35) { $isBg[$y * $width + $x] = $true }
        }
        # Left wing pocket
        if ($x -ge 180 -and $x -le 245 -and $y -ge 320 -and $y -le 580) {
            if ($maxC -lt 35) { $isBg[$y * $width + $x] = $true }
        }
        # Right wing pocket
        if ($x -ge 775 -and $x -le 840 -and $y -ge 320 -and $y -le 580) {
            if ($maxC -lt 35) { $isBg[$y * $width + $x] = $true }
        }
    }
}

# 4. Generate final 32-bit ARGB pixels
Write-Host "Compositing 32-bit ARGB..."
for ($i = 0; $i -lt ($width * $height); $i++) {
    $idx = $i * 4
    $cy = [int]($i / $width)
    $cx = $i % $width

    # Avatar center viewport -> 100% transparent
    if ($isCenterCutout[$i]) {
        $dstBytes[$idx] = 0
        $dstBytes[$idx + 1] = 0
        $dstBytes[$idx + 2] = 0
        $dstBytes[$idx + 3] = 0
        continue
    }

    # Everything below y = 975 -> 100% transparent
    if ($cy -gt 975) {
        $dstBytes[$idx] = 0
        $dstBytes[$idx + 1] = 0
        $dstBytes[$idx + 2] = 0
        $dstBytes[$idx + 3] = 0
        continue
    }

    # Pedestal body -> solid 100% opacity
    if (IsInsidePedestal $cx $cy) {
        $dstBytes[$idx + 3] = 255
        continue
    }

    # Outer background
    if ($isBg[$i]) {
        $b = [double]$srcBytes[$idx]
        $g = [double]$srcBytes[$idx + 1]
        $r = [double]$srcBytes[$idx + 2]
        $maxC = [Math]::Max($r, [Math]::Max($g, $b))

        if ($maxC -le 10) {
            $dstBytes[$idx] = 0
            $dstBytes[$idx + 1] = 0
            $dstBytes[$idx + 2] = 0
            $dstBytes[$idx + 3] = 0
        } else {
            # Smooth cyan aura / wing rim feathering
            $alpha = [int](($maxC - 10) / (28 - 10) * 255)
            if ($alpha -gt 255) { $alpha = 255 }
            if ($alpha -lt 0) { $alpha = 0 }
            $dstBytes[$idx + 3] = [byte]$alpha
        }
    } else {
        # Frame, wings, crown, Gudodama orbs
        $dstBytes[$idx + 3] = 255
    }
}

[System.Runtime.InteropServices.Marshal]::Copy($dstBytes, 0, $dstData.Scan0, $byteCount)

$src.UnlockBits($srcData)
$dst.UnlockBits($dstData)
$src.Dispose()

$tempOut = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7\frame_clean.png"
Write-Host "Saving refined frame to: $tempOut"
$dst.Save($tempOut, [System.Drawing.Imaging.ImageFormat]::Png)
$dst.Dispose()

Write-Host "Copying to final destination: $outPath"
Copy-Item -LiteralPath $tempOut -Destination $outPath -Force
$fi = Get-Item -LiteralPath $outPath
Write-Host "SUCCESS! File created: $($fi.FullName) ($([Math]::Round($fi.Length / 1KB, 2)) KB)"
