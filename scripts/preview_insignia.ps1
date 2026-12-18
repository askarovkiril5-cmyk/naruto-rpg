# Contact sheet for checking the actual production textures at inventory scale.
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference='Stop'
$dir=Join-Path $PSScriptRoot '../client/dist/insignia'
$canvas=[Drawing.Bitmap]::new(1260,795)
$g=[Drawing.Graphics]::FromImage($canvas)
$g.Clear([Drawing.ColorTranslator]::FromHtml('#0c1728'))
$g.InterpolationMode='HighQualityBicubic'
$g.TextRenderingHint='AntiAliasGridFit'
$font=[Drawing.Font]::new('Segoe UI',14,[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)
$heading=[Drawing.Font]::new('Segoe UI',26,[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)
$gold=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#ffdb9d'))
$light=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#cee4fa'))
$line=[Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml('#314961'))
$format=[Drawing.StringFormat]::new()
$format.Alignment='Center'
function Draw-InsigniaSample($id,$name,$cx,$top,$width,$lvl){
 $icon=[Drawing.Image]::FromFile((Join-Path $dir "$id.png"))
 $g.DrawImage($icon,[Drawing.Rectangle]::new($cx-$width/2,$top,$width,$width))
 $icon.Dispose()
 if($lvl){
   $n=$lvl-1
   $d=$width*$(if($lvl -ge 95){.27}elseif($lvl -lt 4){.35}else{.32})
   $rect=[Drawing.Rectangle]::new(($cx-$d/2),($top+($width-$d)/2),$d,$d)
   $g.DrawImage($seals,$rect,($n%10)*224,[Math]::Floor($n/10)*224,224,224,[Drawing.GraphicsUnit]::Pixel)
 }
 $g.DrawString($name,$font,$light,[Drawing.PointF]::new($cx,($top+$width+7)),$format)
}
$seals=[Drawing.Image]::FromFile((Join-Path $dir 'seals-224.png'))
$g.DrawString('Титулы',$heading,$gold,35,16)
$g.DrawLine($line,150,38,1224,38)
$titles=[regex]::Matches((Get-Content (Join-Path $PSScriptRoot '../client/src/data/titlesData.js') -Raw -Encoding utf8),"id:\s*'([^']+)',\s*name:\s*'«([^»]+)»'")
for($i=0;$i -lt 13;$i++){
 $x=if($i -lt 7){108+174*$i}else{195+174*($i-7)}
 Draw-InsigniaSample $titles[$i].Groups[1].Value $titles[$i].Groups[2].Value $x (67+209*[Math]::Floor($i/7)) 160 0
}
$g.DrawString('Ранги',$heading,$gold,35,502)
$g.DrawLine($line,132,524,1224,524)
$tiers=@('academy','genin','chunin','tokubetsu','jonin','anbu','sannin','kage','legend')
$labels=@('Академия','Генин','Чунин','Спец. джонин','Джонин','АНБУ','Саннин','Каге','Легенда')
$levels=@(1,4,10,25,45,70,90,95,100)
for($i=0;$i -lt 9;$i++){
 $x=90+135*$i
 Draw-InsigniaSample $tiers[$i] $labels[$i] $x 564 128 $levels[$i]
 $g.DrawString(('Ур. '+$levels[$i]),$font,$gold,[Drawing.PointF]::new($x,725),$format)
}
$canvas.Save((Join-Path $PSScriptRoot '../scratch/insignia.png'),[Drawing.Imaging.ImageFormat]::Png)
$seals.Dispose();$canvas.Dispose();$g.Dispose()

