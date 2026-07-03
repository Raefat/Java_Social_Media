# Starts the Spring Boot backend on http://localhost:8080 (runs start-db.ps1 first).
& (Join-Path $PSScriptRoot 'start-db.ps1')
$mvn = Join-Path $PSScriptRoot '.tools\apache-maven-3.9.9\bin\mvn.cmd'
Set-Location (Join-Path $PSScriptRoot 'backend')
& $mvn spring-boot:run
