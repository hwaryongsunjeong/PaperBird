param(
    [string]$Question,
    [switch]$Mock
)

$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    if (-not (Test-Path -LiteralPath '.venv/Scripts/python.exe')) {
        throw 'Python 가상환경이 없습니다. README의 설치 절차를 먼저 실행하세요.'
    }
    $env:PYTHONIOENCODING = 'utf-8'
    docker compose up -d --wait
    if ($LASTEXITCODE -ne 0) { throw 'Docker 기동 실패. Docker Desktop 상태를 확인하세요.' }
    & ./.venv/Scripts/python.exe local_stack.py setup
    if ($LASTEXITCODE -ne 0) { throw '가상 데이터 준비 실패. DB 및 CPU 모델 캐시를 확인하세요.' }
    $chatArguments = @('chat.py')
    if ($PSBoundParameters.ContainsKey('Question')) { $chatArguments += @('--question', $Question) }
    if ($Mock) { $chatArguments += '--mock' }
    & ./.venv/Scripts/python.exe @chatArguments
    $chatExitCode = $LASTEXITCODE
}
finally {
    Pop-Location
}
exit $chatExitCode
