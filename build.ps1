$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
dotnet.exe build src/Mod/ValleyCodex.csproj -c Release
if ($LASTEXITCODE) { throw 'Mod build failed' }
dotnet.exe build src/Panel -c Release
if ($LASTEXITCODE) { throw 'Panel build failed' }
$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).Version
$stage = New-Item -Type Directory -Path "bin/package-$([guid]::NewGuid())/ValleyCodex"
$panel = New-Item -Type Directory -Path "$stage/Panel"
Copy-Item manifest.json,src/Mod/bin/Release/net6.0/ValleyCodex.dll,docs/INSTALL.txt,CHANGELOG.md,docs/assistente.md $stage
$build = 'src/Panel/bin/Release/net48'
foreach ($pattern in 'Panel.exe','Panel.exe.config','icon.png','Jersey10-Regular.ttf','Jersey10-OFL.txt','*.js','*.css','*.html','WebView2Loader.dll','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll') {
    Copy-Item "$build/$pattern" $panel
}
$package = (Get-Content src/Panel/obj/project.assets.json -Raw | ConvertFrom-Json).libraries.PSObject.Properties | Where-Object Name -Like 'Microsoft.Web.WebView2/*'
$cache = if ($env:NUGET_PACKAGES) { $env:NUGET_PACKAGES } else { "$HOME/.nuget/packages" }
foreach ($file in 'LICENSE.txt','NOTICE.txt') { Copy-Item "$cache/$($package.Value.path)/$file" $panel }
Compress-Archive -Path $stage.FullName -DestinationPath "bin/ValleyCodex-$version.zip" -Force
