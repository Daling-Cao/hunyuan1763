# 只在更新题字时运行。左上为原点，8 列，单格 192 × 768。
Add-Type -AssemblyName System.Drawing
$labels = Get-Content "$PSScriptRoot/labels.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$b = [Drawing.Bitmap]::new(1536,768*6)
$g = [Drawing.Graphics]::FromImage($b)
$g.TextRenderingHint = 'AntiAliasGridFit'
$g.SmoothingMode = 'AntiAlias'
$fmt=[Drawing.StringFormat]::new()
$fmt.Alignment='Center'
$fmt.LineAlignment='Center'
for($i=0;$i -lt $labels.Count;$i++){
  $x=192*($i%8)
  $y=768*[Math]::Floor($i/8)
  $str=$labels[$i]
  $c=if($i -eq 0){'#164173'}elseif($i -ge 28){'#273533'}else{'#761e18'}
  $g.FillRectangle([Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($c)),$x,$y,192,768)
  $gold=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#ffdb83'))
  $g.DrawRectangle([Drawing.Pen]::new($gold,5),$x+8,$y+8,176,752)
  $g.DrawRectangle([Drawing.Pen]::new($gold,2),$x+14,$y+14,164,740)
  $n=$str.Length
  $dy=[Math]::Min(226,682/$n)
  $font=[Drawing.Font]::new('KaiTi',[Math]::Min(156,$dy*1.04),[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)
  for($k=0;$k -lt $n;$k++){
    $g.DrawString([string]$str[$k],$font,$gold,[Drawing.PointF]::new($x+96,$y+384+($k-($n-1)/2)*$dy),$fmt)
  }
  $font.Dispose()
}
$g.FillRectangle([Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#e3cc99')),0,3840,1536,768)
$font=[Drawing.Font]::new('KaiTi',74,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
$lines='子曰學而時習之','不亦說乎有朋自','遠方來不亦樂乎','人不知而不慍不','亦君子乎','子曰溫故而知新','可以爲師矣','子曰學而不思則','罔思而不學則殆'
for($i=0;$i -lt $lines.Count;$i++){
  $x=915-$i*102
  $g.DrawLine([Drawing.Pens]::Peru,$x+50,3895,$x+50,4555)
  for($k=0;$k -lt $lines[$i].Length;$k++){
    $g.DrawString([string]$lines[$i][$k],$font,[Drawing.Brushes]::Black,[Drawing.PointF]::new($x,3957+$k*88),$fmt)
  }
}
$font.Dispose()
$b.Save("$PSScriptRoot/labels.png",[Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$b.Dispose()
