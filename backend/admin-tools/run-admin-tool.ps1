[CmdletBinding()]
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [ValidateSet("provision", "preflight", "verify", "verify-donor", "audit-unprofiled", "cleanup", "test-input")]
  [string]$Command,

  [Parameter(Position = 1, ValueFromRemainingArguments = $true)]
  [string[]]$CommandArguments
)

$credentialPath = Join-Path $PSScriptRoot "..\..\secrets\firebase-service-account.json"
if (-not (Test-Path -LiteralPath $credentialPath)) {
  throw "Firebase Admin credential file was not found at the protected local secrets path."
}

$previousCredentialPath = $env:GOOGLE_APPLICATION_CREDENTIALS
$exitCode = 1
try {
  # Process-scoped only: the credential path is never written to frontend
  # environment files or persisted in the user's shell profile.
  $env:GOOGLE_APPLICATION_CREDENTIALS = (Resolve-Path -LiteralPath $credentialPath).Path
  $nodeArguments = @("$PSScriptRoot\provision-staff.mjs", $Command)
  if ($CommandArguments) { $nodeArguments += $CommandArguments }
  # Invoke Node directly so it inherits the terminal's standard input/output.
  & node @nodeArguments
  $exitCode = $LASTEXITCODE
} finally {
  if ($null -eq $previousCredentialPath) {
    Remove-Item Env:GOOGLE_APPLICATION_CREDENTIALS -ErrorAction SilentlyContinue
  } else {
    $env:GOOGLE_APPLICATION_CREDENTIALS = $previousCredentialPath
  }
}
exit $exitCode
