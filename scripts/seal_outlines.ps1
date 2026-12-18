# Prepare only the 100 displayed seals for Blender. Run before medallions.py -- seals.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$src=Join-Path $PSScriptRoot '../client/src/data/shinobiRanksData.js'
$labels=[regex]::Matches((Get-Content $src -Encoding utf8 -Raw),"kanji: '([^']+)'")
if($labels.Count -ne 100){throw 'Expected 100 ranks'}
$font=[Drawing.FontFamily]::new('Yu Gothic')
$format=[Drawing.StringFormat]::GenericTypographic
$paths=foreach($label in $labels){
  $s=[Drawing.Drawing2D.GraphicsPath]::new()
  $s.AddString($label.Groups[1].Value,$font,1,256,[Drawing.PointF]::Empty,$format)
  $s.Flatten($null,.42)
  $pts=$s.PathPoints
  $k=$s.PathTypes
  $data=for($i=0;$i -lt $pts.Length;$i++){
    [math]::Round($pts[$i].X,2)
    [math]::Round($pts[$i].Y,2)
    [int]$k[$i]
  }
  ,$data
  $s.Dispose()
}
$paths | ConvertTo-Json -Compress -Depth 4 | Set-Content (Join-Path $PSScriptRoot '../scratch/kanji.json') -Encoding utf8
$font.Dispose()
$format.Dispose()
