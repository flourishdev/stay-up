$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

# Build from the supplied v3 art, without executing its authoring scripts.
$project = Split-Path -Parent $PSScriptRoot
$source = Join-Path $project 'art/concepts/stay-up-tag-v3/tag-v3'
$destination = Join-Path $project 'apps/game/public/art/house-preview'
$layout = Get-Content -Raw -LiteralPath (Join-Path $source 'layout.json') | ConvertFrom-Json
$runtimeLayout = Get-Content -Raw -LiteralPath (Join-Path $project 'apps/game/src/house-data/layout.json') | ConvertFrom-Json
if (($layout | ConvertTo-Json -Depth 30 -Compress) -cne ($runtimeLayout | ConvertTo-Json -Depth 30 -Compress)) {
  throw 'Source and runtime house layouts differ; reconcile them before regenerating.'
}
New-Item -ItemType Directory -Force -Path $destination | Out-Null

function Get-HouseSourceImage([string] $name) {
  if ($name -notmatch '^[a-zA-Z0-9_-]+\.png$') { throw "Invalid source image name: $name" }
  return Join-Path $source $name
}

function Set-HouseGraphicsQuality([System.Drawing.Graphics] $graphics) {
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
}

for ($row = 0; $row -lt 2; $row++) {
  for ($col = 0; $col -lt 2; $col++) {
    $tile = [System.Drawing.Bitmap]::new(1950, 2356)
    $graphics = [System.Drawing.Graphics]::FromImage($tile)
    try {
      Set-HouseGraphicsQuality $graphics
      foreach ($layer in $layout.layers) {
        $image = [System.Drawing.Image]::FromFile((Get-HouseSourceImage $layer.file))
        try {
          $width = if ($layer.width) { [int]$layer.width } else { $image.Width }
          $height = if ($layer.height) { [int]$layer.height } else { $image.Height }
          $rect = [System.Drawing.Rectangle]::new($layer.x - $col * 1950, $layer.y - $row * 2356, $width, $height)
          $graphics.DrawImage($image, $rect)
        } finally { $image.Dispose() }
      }
      $tile.Save((Join-Path $destination "tile-$row-$col.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $tile.Dispose() }
  }
}

foreach ($object in $layout.objects) {
  if ($object.id -notmatch '^[a-z0-9-]+$' -or $object.width -le 0 -or $object.height -le 0) {
    throw 'Invalid house prop identifier or dimensions.'
  }
  $image = [System.Drawing.Image]::FromFile((Get-HouseSourceImage $object.file))
  $bitmap = [System.Drawing.Bitmap]::new([int]$object.width, [int]$object.height)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  try {
    Set-HouseGraphicsQuality $graphics
    $graphics.DrawImage($image, [System.Drawing.Rectangle]::new(0, 0, $bitmap.Width, $bitmap.Height))
    $bitmap.Save((Join-Path $destination "prop-$($object.id).png"), [System.Drawing.Imaging.ImageFormat]::Png)
  } finally { $graphics.Dispose(); $bitmap.Dispose(); $image.Dispose() }
}
