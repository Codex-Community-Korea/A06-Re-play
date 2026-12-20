param(
  [string]$Source = (Join-Path $PSScriptRoot '../assets/reference-art/boss-fall.gif'),
  [string]$Destination = (Join-Path $PSScriptRoot '../assets/reference-art')
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
public static class FallMatte {
  public static int[] RemoveBackground(byte[] pixels, int width, int height, int stride) {
    int left=width, top=height, right=-1, bottom=-1;
    for(int y=0;y<height;y++) for(int x=0;x<width;x++) {
      int p=y*stride+x*4;
      int b=pixels[p], g=pixels[p+1], r=pixels[p+2];
      if(Math.Min(r,Math.Min(g,b))>=190 && Math.Max(r,Math.Max(g,b))-Math.Min(r,Math.Min(g,b))<35) {
        pixels[p+3]=0;
      } else if(pixels[p+3]!=0) {
        left=System.Math.Min(left,x);right=System.Math.Max(right,x);
        top=System.Math.Min(top,y);bottom=System.Math.Max(bottom,y);
      }
    }
    return new int[]{left,top,right+1,bottom+1};
  }
}
'@
$image = [System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $Source).Path)
try {
  $dimension = [System.Drawing.Imaging.FrameDimension]::new($image.FrameDimensionsList[0])
  $count = $image.GetFrameCount($dimension)
  for ($i=0; $i -lt $count; $i++) {
    $null = $image.SelectActiveFrame($dimension,$i)
    $bitmap = [System.Drawing.Bitmap]::new($image.Width,$image.Height,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try { $graphics.DrawImageUnscaled($image,0,0) } finally { $graphics.Dispose() }
    try {
      $rect = [System.Drawing.Rectangle]::new(0,0,$bitmap.Width,$bitmap.Height)
      $data = $bitmap.LockBits($rect,[System.Drawing.Imaging.ImageLockMode]::ReadWrite,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      try {
        $pixels = [byte[]]::new($data.Stride * $bitmap.Height)
        [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0,$pixels,0,$pixels.Length)
        $bounds = [FallMatte]::RemoveBackground($pixels,$bitmap.Width,$bitmap.Height,$data.Stride)
        [System.Runtime.InteropServices.Marshal]::Copy($pixels,0,$data.Scan0,$pixels.Length)
        Write-Output "Frame $i bounds $bounds"
      } finally { $bitmap.UnlockBits($data) }
      $bitmap.Save((Join-Path $Destination "boss-fall-$($i+1).png"),[System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $bitmap.Dispose() }
  }
} finally { $image.Dispose() }
