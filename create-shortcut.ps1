$desktop   = [Environment]::GetFolderPath("Desktop")
$shortcut  = Join-Path $desktop "Space Engineer Dashboard.lnk"
$target    = "C:\AI-Tools\Space-Dashboard\launch-orbit.bat"
$icon      = "C:\AI-Tools\Space-Dashboard\orbit.ico"
$workDir   = "C:\AI-Tools\Space-Dashboard"

$wsh = New-Object -ComObject WScript.Shell
$lnk = $wsh.CreateShortcut($shortcut)
$lnk.TargetPath       = "cmd.exe"
$lnk.Arguments        = "/k `"$target`""
$lnk.WorkingDirectory = $workDir
$lnk.IconLocation     = "$icon, 0"
$lnk.Description      = "Space Engineer Dashboard"
$lnk.WindowStyle      = 1
$lnk.Save()

Write-Host "Shortcut created: $shortcut"
