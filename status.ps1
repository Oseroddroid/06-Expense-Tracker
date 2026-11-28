# Affiche l'état réel du projet : présence des paquets clés, serveurs, processus.
# Usage : .\status.ps1

$root = $PSScriptRoot

Write-Host "`n=== DEPENDANCES ===" -ForegroundColor Cyan

$backendCheck = @('express', 'cors', 'dotenv')
$frontendCheck = @('vite', 'react', 'react-dom', 'react-router-dom')

foreach ($check in @(@('backend', $backendCheck), @('frontend', $frontendCheck))) {
    $projet = $check[0]
    $modules = $check[1]
    $manquants = @()
    foreach ($module in $modules) {
        if (-not (Test-Path (Join-Path $root "$projet\node_modules\$module\package.json"))) {
            $manquants += $module
        }
    }
    if ($manquants.Count -eq 0) {
        Write-Host ("{0,-10} : OK (tous les paquets present)" -f $projet) -ForegroundColor Green
    } else {
        Write-Host ("{0,-10} : MANQUANT -> {1}" -f $projet, ($manquants -join ', ')) -ForegroundColor Yellow
    }
}

Write-Host "`n=== SERVEURS ===" -ForegroundColor Cyan
$ports = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in @(5003, 5175) } |
    Select-Object LocalPort, OwningProcess
if ($ports) {
    $ports | Format-Table -AutoSize
    Write-Host "  5003 = API Express | 5175 = interface Vite" -ForegroundColor Gray
} else {
    Write-Host "Aucun serveur en ecoute" -ForegroundColor Yellow
}

Write-Host "`n=== PROCESSUS NODE ===" -ForegroundColor Cyan
$processus = Get-Process node -ErrorAction SilentlyContinue
if ($processus) { $processus | Select-Object Id, CPU, StartTime | Format-Table -AutoSize }
else { Write-Host "Aucun processus node" }
