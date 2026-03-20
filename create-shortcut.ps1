$desktop   = [Environment]::GetFolderPath("Desktop")
$shortcut  = Join-Path $desktop "ORBIT Dashboard.lnk"
$target    = "C:\AI-Tools\Space-Dashboard\launch-orbit.bat"
$icon      = "C:\AI-Tools\Space-Dashboard\orbit.ico"
$workDir   = "C:\AI-Tools\Space-Dashboard"

$wsh = New-Object -ComObject WScript.Shell
$lnk = $wsh.CreateShortcut($shortcut)
$lnk.TargetPath       = "cmd.exe"
$lnk.Arguments        = "/c `"$target`""
$lnk.WorkingDirectory = $workDir
$lnk.IconLocation     = "$icon, 0"
$lnk.Description      = "ORBIT — Space & Defense Intelligence Dashboard"
$lnk.WindowStyle      = 1   # Normal window
$lnk.Save()

Write-Host "Shortcut created: $shortcut"
