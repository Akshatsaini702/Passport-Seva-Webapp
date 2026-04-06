$srcDir = Join-Path $PSScriptRoot "src"
$files = Get-ChildItem $srcDir -Recurse -Include "*.jsx"

foreach ($f in $files) {
    $c = Get-Content $f.FullName -Raw
    $c = $c -replace 'text-text-primary', 'text-content'
    $c = $c -replace 'text-text-secondary', 'text-subcontent'
    $c = $c -replace 'text-text-muted', 'text-muted'
    $c = $c -replace 'bg-surface-alt', 'bg-surfacealt'
    $c = $c -replace 'bg-surface-dark', 'bg-surfacedark'
    $c = $c -replace 'bg-surface-card', 'bg-surfacecard'
    $c = $c -replace 'border-border', 'border-bdcolor'
    $c = $c -replace 'placeholder-text-muted', 'placeholder-muted'
    Set-Content -Path $f.FullName -Value $c -NoNewline
    Write-Output "Updated: $($f.Name)"
}
