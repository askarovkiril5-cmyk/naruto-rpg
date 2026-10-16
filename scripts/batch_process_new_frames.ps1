Add-Type -AssemblyName System.Drawing

$brainDir = "C:\Users\Acer\.gemini\antigravity\brain\ab4d87be-0a4e-454c-ad43-b5a5b983bba7"
$targetDir = "C:\Users\Acer\Desktop\Наруто\client\public\frames"

$newFrames = @(
    @{ id = "frame_ai_wood"; pattern = "*ai_wood*"; dst = "$targetDir\frame_ai_wood_mlbb.png" },
    @{ id = "frame_ai_steel"; pattern = "*ai_steel*"; dst = "$targetDir\frame_ai_steel_mlbb.png" },
    @{ id = "frame_ai_puppet_master"; pattern = "*puppet_master*"; dst = "$targetDir\frame_ai_puppet_master_mlbb.png" },
    @{ id = "frame_ai_chikamatsu"; pattern = "*chikamatsu*"; dst = "$targetDir\frame_ai_chikamatsu_mlbb.png" },
    @{ id = "frame_ai_mecha_kurama"; pattern = "*mecha_kurama*"; dst = "$targetDir\frame_ai_mecha_kurama_mlbb.png" },
    @{ id = "frame_blitz_lightning"; pattern = "*blitz_lightning*"; dst = "$targetDir\frame_blitz_lightning_mlbb.png" },
    @{ id = "frame_oneshot_iaido"; pattern = "*oneshot_iaido*"; dst = "$targetDir\frame_oneshot_iaido_mlbb.png" },
    @{ id = "frame_flawless_iron"; pattern = "*flawless_iron*"; dst = "$targetDir\frame_flawless_iron_mlbb.png" },
    @{ id = "frame_byakugou_clutch"; pattern = "*byakugou_clutch*"; dst = "$targetDir\frame_byakugou_clutch_mlbb.png" },
    @{ id = "frame_streak_unbroken"; pattern = "*streak_unbroken*"; dst = "$targetDir\frame_streak_unbroken_mlbb.png" },
    @{ id = "frame_streak_night_guy"; pattern = "*streak_night_guy*"; dst = "$targetDir\frame_streak_night_guy_mlbb.png" },
    @{ id = "frame_kyuubi_wrath"; pattern = "*kyuubi_wrath*"; dst = "$targetDir\frame_kyuubi_wrath_mlbb.png" },
    @{ id = "frame_izanagi_mangekyo"; pattern = "*izanagi_mangekyo*"; dst = "$targetDir\frame_izanagi_mangekyo_mlbb.png" }
)

Write-Host "=========================================="
Write-Host "BATCH 3D FRAME CUTOUT & DEPLOYMENT SCRIPT"
Write-Host "=========================================="

foreach ($f in $newFrames) {
    Write-Host "Searching source for $($f.id)..."
    $matching = Get-ChildItem -Path $brainDir -Filter $f.pattern -File | Where-Object { $_.Extension -match '\.(jpg|png)$' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1

    if (-not $matching) {
        Write-Host "[-] Source not yet present in brain for $($f.id), skipping until rendered." -ForegroundColor Yellow
        continue
    }

    Write-Host "[+] Found raw render: $($matching.FullName) ($($matching.Length) bytes)" -ForegroundColor Green

    $src = [System.Drawing.Bitmap]::FromFile($matching.FullName)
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

    # Cutout center squircle with anti-aliasing
    $cx = [int]($w / 2)
    $cy = [int]($h / 2)
    $cutoutRadius = [int]($w * 0.33)
    $cornerR = [int]($w * 0.05)
    $minX = $cx - $cutoutRadius
    $maxX = $cx + $cutoutRadius
    $minY = $cy - $cutoutRadius
    $maxY = $cy + $cutoutRadius

    for ($y = 0; $y -lt $h; $y++) {
        for ($x = 0; $x -lt $w; $x++) {
            $idx = $y * $srcData.Stride + $x * 4
            $b = $bytes[$idx]
            $g = $bytes[$idx + 1]
            $r = $bytes[$idx + 2]

            # In center squircle: clear alpha
            if ($x -ge $minX -and $x -le $maxX -and $y -ge $minY -and $y -le $maxY) {
                $dstBytes[$idx + 3] = 0
            }
            # Outer black boundary: clear if near black
            elseif ($r -lt 14 -and $g -lt 14 -and $b -lt 14) {
                $dstBytes[$idx + 3] = 0
            }
        }
    }

    [System.Runtime.InteropServices.Marshal]::Copy($dstBytes, 0, $dstData.Scan0, $byteCount)
    $src.UnlockBits($srcData)
    $dst.UnlockBits($dstData)
    $src.Dispose()

    $dst.Save($f.dst, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()
    Write-Host "[SUCCESS] Deployed transparent MLBB asset to: $($f.dst)" -ForegroundColor Cyan
}

Write-Host "Batch process completed!"
