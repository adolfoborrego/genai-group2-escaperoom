[CmdletBinding()]
param(
    [Parameter(Mandatory, Position = 0)]
    [ValidateScript({ -not [string]::IsNullOrWhiteSpace($_) })]
    [string]$CommitMessage
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\..\git-common.ps1')
$repositoryPath = $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $repositoryPath '.git'))) {
    throw 'Escape room Git repository not found.'
}

Invoke-UpmGit -RepositoryUrl 'https://github.com/adolfoborrego/genai-group2-escaperoom.git' -Action {
    param($settings)

    $branch = & git -C $repositoryPath symbolic-ref --quiet --short HEAD
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($branch)) {
        throw 'Cannot push while HEAD is detached or the current branch cannot be resolved.'
    }
    & git -C $repositoryPath add --all
    if ($LASTEXITCODE -ne 0) {
        throw "Git staging failed with exit code $LASTEXITCODE."
    }

    $stagedPaths = @(& git -C $repositoryPath -c core.quotePath=false diff --cached --name-only --diff-filter=ACMR)
    if ($LASTEXITCODE -ne 0) {
        throw "Git staged-path inspection failed with exit code $LASTEXITCODE."
    }
    foreach ($path in $stagedPaths) {
        if ($path -match '(^|/)\.env($|\.)' -and $path -notmatch '(^|/)\.env\.(example|sample|template)$') {
            throw 'An environment credential file is staged. Unstage it before pushing.'
        }
    }
    $stagedEntries = @(& git -C $repositoryPath ls-files --stage)
    if ($LASTEXITCODE -ne 0) {
        throw "Git index inspection failed with exit code $LASTEXITCODE."
    }
    if ($stagedEntries | Where-Object { $_ -match '^160000 ' }) {
        throw 'A nested repository is staged as a gitlink. Unstage it and add an ignore rule before pushing.'
    }

    & git -C $repositoryPath diff --cached --quiet
    if ($LASTEXITCODE -eq 1) {
        & git -C $repositoryPath commit -m $CommitMessage --trailer 'Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>'
        if ($LASTEXITCODE -ne 0) {
            throw "Git commit failed with exit code $LASTEXITCODE."
        }
    } elseif ($LASTEXITCODE -ne 0) {
        throw "Git staged-change check failed with exit code $LASTEXITCODE."
    }
    $commitToPush = & git -C $repositoryPath rev-parse --verify --quiet HEAD
    if ($LASTEXITCODE -ne 0) {
        throw 'There is no commit to push.'
    }
    & git -c http.postBuffer=268435456 -c http.sslBackend=openssl -c http.version=HTTP/1.1 -C $repositoryPath push $settings.repo "${commitToPush}:refs/heads/$branch"
    $pushExitCode = $LASTEXITCODE
    $remoteRefs = @(& git -c http.sslBackend=openssl -c http.version=HTTP/1.1 -C $repositoryPath ls-remote --exit-code $settings.repo "refs/heads/$branch")
    $verificationExitCode = $LASTEXITCODE
    if ($verificationExitCode -ne 0) {
        throw "Cannot verify the remote branch (push exit code $pushExitCode; verification exit code $verificationExitCode). The local commit is preserved; rerun this script to retry."
    }
    if ($remoteRefs.Count -ne 1 -or ($remoteRefs[0] -split '\s+')[0] -ne $commitToPush) {
        throw "The remote branch does not match local commit $commitToPush (push exit code $pushExitCode). The local commit is preserved; rerun this script to retry."
    }
    if ($pushExitCode -ne 0) {
        Write-Warning "Git push returned exit code $pushExitCode, but independent verification confirmed that the remote branch contains the intended commit."
    }
    Write-Host "Verified remote branch ${branch}: $commitToPush"
}
