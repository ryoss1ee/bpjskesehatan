param(
    [ValidateSet('start', 'stop', 'restart', 'status')]
    [string]$Action = 'start'
)

$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root 'backend'
$pidFile = Join-Path $backend 'server.pid'
$outLog = Join-Path $backend 'server.log'
$errLog = Join-Path $backend 'server.error.log'
$url = 'http://localhost:4000/'
$mysqlIni = Join-Path $root 'mysql\my.ini'
$mysqlExe = if ($env:MYSQL_BIN) { $env:MYSQL_BIN } else { 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe' }

function Test-MySql {
    return [bool](Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue)
}

function Start-MySql {
    if (Test-MySql) { return }
    if (-not (Test-Path $mysqlIni)) {
        Write-Warning "Konfigurasi MySQL tidak ditemukan: $mysqlIni"
        return
    }
    if (-not (Test-Path $mysqlExe)) {
        Write-Warning "mysqld tidak ditemukan: $mysqlExe"
        return
    }
    Start-Process -FilePath $mysqlExe -ArgumentList "--defaults-file=$mysqlIni" -WorkingDirectory $root -WindowStyle Hidden | Out-Null
    for ($i = 0; $i -lt 60; $i++) {
        if (Test-MySql) { return }
        Start-Sleep -Milliseconds 250
    }
    Write-Warning 'MySQL belum merespons di port 3306. Cek C:\BPJS\mysql\error.log'
}

function Get-ServerProcess {
    if (-not (Test-Path $pidFile)) { return $null }
    $raw = (Get-Content $pidFile -Raw -ErrorAction SilentlyContinue)
    if (-not $raw) { return $null }
    $id = ($raw -split '\s+')[0]
    if (-not $id) { return $null }
    $proc = Get-Process -Id $id -ErrorAction SilentlyContinue
    if ($proc -and $proc.ProcessName -eq 'node') { return $proc }
    return $null
}

function Test-Server {
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 4
        return $response.StatusCode
    } catch {
        return $null
    }
}

function Start-Server {
    Start-MySql
    $existing = Get-ServerProcess
    if ($existing) {
        Write-Host "Server sudah berjalan (PID $($existing.Id))."
        return
    }

    $proc = Start-Process `
        -FilePath 'node' `
        -ArgumentList 'src/app.js' `
        -WorkingDirectory $backend `
        -WindowStyle Hidden `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog `
        -PassThru

    $proc.Id | Set-Content $pidFile

    $status = $null
    for ($i = 0; $i -lt 25; $i++) {
        $status = Test-Server
        if ($status) { break }
        Start-Sleep -Milliseconds 200
    }

    if ($status) {
        Write-Host "Server aktif: $url (PID $($proc.Id), HTTP $status)."
        Write-Host "Log: $outLog"
    } else {
        Write-Warning "Proses dimulai (PID $($proc.Id)), tetapi health check gagal. Cek $errLog"
    }
}

function Stop-Server {
    $proc = Get-ServerProcess
    if (-not $proc) {
        Write-Host 'Tidak ada server yang berjalan menurut server.pid.'
        if (Test-Path $pidFile) { Remove-Item $pidFile -Force }
        return
    }
    Stop-Process -Id $proc.Id -Force
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    Write-Host "Server dihentikan (PID $($proc.Id))."
}

switch ($Action) {
    'start' {
        Start-Server
    }
    'stop' {
        Stop-Server
    }
    'restart' {
        Stop-Server
        Start-Server
    }
    'status' {
        $proc = Get-ServerProcess
        $status = Test-Server
        $db = if (Test-MySql) { 'aktif' } else { 'mati' }
        Write-Host "MySQL: $db"
        if ($proc -and $status) {
            Write-Host "Server aktif (PID $($proc.Id), HTTP $status)."
        } elseif ($status) {
            Write-Host "Port 4000 merespons (HTTP $status), tetapi server.pid tidak cocok."
        } else {
            Write-Host 'Server tidak berjalan.'
        }
    }
}
