# Bake game labels with a Japanese font so the seals also work on systems without CJK fonts.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$src=Join-Path $PSScriptRoot '../client/src/data/shinobiRanksData.js'
$labels=[regex]::Matches((Get-Content $src -Encoding utf8 -Raw),"kanji: '([^']+)'")
if($labels.Count -ne 100){throw 'Expected 100 ranks'}
$font=[Drawing.FontFamily]::new('Yu Gothic')
$format=[Drawing.StringFormat]::GenericTypographic
foreach($size in @(64,224)){
  $atlas=[Drawing.Bitmap]::new(10*$size,10*$size)
  $draw=[Drawing.Graphics]::FromImage($atlas)
  $draw.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $draw.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  for($i=0;$i -lt $labels.Count;$i++){
    $shape=[Drawing.Drawing2D.GraphicsPath]::new()
    $shape.AddString($labels[$i].Groups[1].Value,$font,1,256,[Drawing.PointF]::Empty,$format)
    $b=$shape.GetBounds()
    $scale=$size*.87/[Math]::Max($b.Width,$b.Height)
    $x=($i%10+.5)*$size-($b.X+$b.Width/2)*$scale
    $y=([Math]::Floor($i/10)+.47)*$size-($b.Y+$b.Height/2)*$scale
    $matrix=[Drawing.Drawing2D.Matrix]::new($scale,0,0,$scale,$x,$y)
    $shape.Transform($matrix)
    $bounds=$shape.GetBounds()
    $bounds.Inflate(3,3)
    $brush=[Drawing.Drawing2D.LinearGradientBrush]::new($bounds,[Drawing.Color]::White,[Drawing.Color]::White,90.0)
    $stops=[Drawing.Drawing2D.ColorBlend]::new(5)
    $stops.Positions=[single[]]@(0,.31,.56,.74,1)
    $colors=if($i -lt 69){@('#ffffff','#e5fbff','#99bbdc','#ffffff','#b1dcff')}else{@('#fffde0','#ffedb9','#ffb445','#fff9c4','#ffcc74')}
    $stops.Colors=[Drawing.Color[]]($colors | ForEach-Object {[Drawing.ColorTranslator]::FromHtml($_)})
    $brush.InterpolationColors=$stops
    $draw.TranslateTransform(0,($size*.035))
    $pen=[Drawing.Pen]::new([Drawing.Color]::FromArgb(224,10,7,16),($size*.035))
    $pen.LineJoin=[Drawing.Drawing2D.LineJoin]::Round
    $draw.DrawPath($pen,$shape)
    $draw.FillPath([Drawing.Brushes]::Black,$shape)
    $draw.ResetTransform()
    $draw.FillPath($brush,$shape)
    $matrix.Dispose();$pen.Dispose();$brush.Dispose();$shape.Dispose()
  }
  $target=Join-Path $PSScriptRoot "../client/public/insignia/seals-$size.png"
  $atlas.Save($target,[Drawing.Imaging.ImageFormat]::Png)
  $draw.Dispose();$atlas.Dispose()
}
$format.Dispose();$font.Dispose()
