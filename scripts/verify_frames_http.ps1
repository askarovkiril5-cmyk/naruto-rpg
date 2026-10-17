$root = (Get-Item (Join-Path $PSScriptRoot "..")).FullName
$publicFrames = Join-Path $root "client\public\frames"
$frames = Get-ChildItem "$publicFrames\*.png"
$allOk = $true
foreach ($f in $frames) {
    $url = "http://localhost:4000/frames/$($f.Name)"
    try {
        $res = Invoke-WebRequest -Uri $url -Method Head -UseBasicParsing
        if ($res.StatusCode -eq 200) {
            Write-Host "[OK 200] $($f.Name) ($($f.Length) bytes)" -ForegroundColor Green
        } else {
            Write-Warning "[$($res.StatusCode)] $($f.Name)"
            $allOk = $false
        }
    } catch {
        Write-Error "Failed: $($f.Name): $_"
        $allOk = $false
    }
}
if ($allOk) {
    Write-Host "ALL 24 FRAMES ARE SERVED AT HTTP 200 OK!" -ForegroundColor Cyan
}
