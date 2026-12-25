$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  node build.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
  $files = 'index.html','app.css','app.js','sw.js','cloud.json','manifest.webmanifest','mark.svg','icon-192.png','icon-512.png','apple-touch-icon.png','maskable-512.png','_headers'
  $config = Get-Content dist/cloud.json -Raw | ConvertFrom-Json
  if ($config.publishableKey -notmatch '^sb_publishable_[a-zA-Z0-9_-]+$' -or $config.url -ne 'https://ynhnislfyucomfmwklib.supabase.co' -or @($config.PSObject.Properties).Count -ne 2) { throw 'Unexpected cloud configuration' }
  $paths = $files | ForEach-Object { Join-Path dist $_ }
  Compress-Archive -LiteralPath $paths -DestinationPath FitBuddy-Pages.zip -Force
  $archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path FitBuddy-Pages.zip).Path)
  try {
    if (Compare-Object $files $archive.Entries.FullName) { throw 'Unexpected archive contents' }
    Write-Output "Verified $($archive.Entries.Count) public files"
  } finally { $archive.Dispose() }
} finally { Pop-Location }
