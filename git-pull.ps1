[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\..\git-common.ps1')
$repositoryPath = $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $repositoryPath '.git'))) {
    throw 'Escape room Git repository not found.'
}

$repositoryIdentity = [Convert]::ToHexString(
    [Security.Cryptography.SHA256]::HashData(
        [Text.Encoding]::UTF8.GetBytes($repositoryPath.ToUpperInvariant())
    )
)
$pullMutex = [Threading.Mutex]::new($false, "Local\GitPull-$repositoryIdentity")
$hasPullMutex = $false
try {
    try {
        $hasPullMutex = $pullMutex.WaitOne(0)
    } catch [Threading.AbandonedMutexException] {
        $hasPullMutex = $true
    }
    if (-not $hasPullMutex) {
        throw "Another git-pull.ps1 process is already updating: $repositoryPath"
    }

    Invoke-UpmGit -RepositoryUrl 'https://github.com/adolfoborrego/genai-group2-escaperoom.git' -Action {
        param($settings)

        $branch = & git -C $repositoryPath symbolic-ref --quiet --short HEAD
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($branch)) {
            throw 'Cannot pull while HEAD is detached or the current branch cannot be resolved.'
        }

        $remoteTrackingRef = "refs/remotes/origin/$branch"
        & git -C $repositoryPath fetch --no-write-fetch-head $settings.repo "refs/heads/${branch}:$remoteTrackingRef"
        if ($LASTEXITCODE -ne 0) {
            throw "Git fetch failed with exit code $LASTEXITCODE."
        }
        & git -C $repositoryPath merge --ff-only --no-overwrite-ignore $remoteTrackingRef
        if ($LASTEXITCODE -ne 0) {
            throw "Git fast-forward failed with exit code $LASTEXITCODE."
        }
    }
} finally {
    if ($hasPullMutex) {
        $pullMutex.ReleaseMutex()
    }
    $pullMutex.Dispose()
}
