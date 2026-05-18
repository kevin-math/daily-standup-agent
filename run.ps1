Set-Location $PSScriptRoot
$prompt = Get-Content -Path "daily-briefing-prompt.txt" -Raw
claude -p "$prompt"
