# Internal releases

Scope is Google Play internal testing, the Internal TestFlight group and Steam
`public-beta` for Windows, Linux and macOS. No website, production, App Review
or external testing. Stop at preparation if release authorization is pending.

## Prepare once

Complete the [required Wiki patch notes checklist](release-candidate-workflow.md#required-patch-notes)
for every candidate, including replacement builds. Recheck late fixes before upload.

Use a fresh candidate ID in `hosts/native-release.json`, sync versions with
`npm run native:release:sync` and commit the reviewed release. Use the same
clean commit on Windows and the signed-in release Mac. Fast-forward only.
Follow the [local workflow](release-candidate-workflow.md) for dependencies,
signing setup and validation. Check actual changed game flows before release.
On Windows run sync from the real checkout path (a junction can skip the
entry point). Confirm the "Synced" message and all three host versions.

On Windows use the protected BlindsidedRelease credentials. Check store
access and current builds. Avoid concurrent Play Console edits.

```powershell
npm run release:internal -- check
$id = (Get-Content hosts/native-release.json -Raw | ConvertFrom-Json).defaultReleaseCandidateId
$sha = git rev-parse HEAD
$dest = "Builds/ids-internal-$id"
ssh mapattack-mac "mkdir -p $dest"
scp scripts/release/internal-mac.sh scripts/release/mac-job.sh scripts/release/steam-depots.mjs "mapattack-mac:$dest/"
function Invoke-IdsStage([string]$Stage) {
  ssh mapattack-mac "bash $dest/mac-job.sh $Stage $sha $args"
  if ($LASTEXITCODE) { throw "IDS stage failed: $Stage" }
}
Invoke-IdsStage check
Invoke-IdsStage steam-status
Invoke-IdsStage mobile
Invoke-IdsStage archive
Invoke-IdsStage steam-pack
New-Item -ItemType Directory -Force "output/local-release/$id" | Out-Null
scp -r "mapattack-mac:Projects/Idle Dyson Swarm/output/local-release/$id/android" "output/local-release/$id/"
```

Run stages sequentially. Each prints a private Mac log path and waits for
the one-shot GUI job. Inspect the logs, record the prior Steam public build
and check the signed Android certificate against the upload certificate.
Keep logs and artifacts outside Git. If SSH disconnects, inspect the job and
store state before retrying. The Mac output directory pins the source SHA.
Changed game code needs a new candidate. Never reuse an uploaded build number.

## Release and verify independently

- Run `Invoke-IdsStage testflight --internal` once. After processing, run
  `npm run release:internal -- testflight`. If export compliance is missing,
  confirm the classification for this build. Only for a confirmed exempt
  build set `$env:IDS_EXEMPT_BUILD = $id` in this session. Run
  `npm run release:internal -- testflight --internal` to apply the declaration
  if needed and assign the internal group. Recheck until the build is valid,
  present in Internal and testing. Report pending states without reuploading.
- Run `npm run release:internal -- play --internal`. The command checks the
  signed manifest and bundle hash and rereads the track after commit.
  Recheck with `npm run release:internal -- play` and confirm availability
  to internal testers in Play Console.
- Run `Invoke-IdsStage steam-beta --internal`, then `Invoke-IdsStage steam-status`.
  Compare the status log's beta build ID and three beta manifest IDs against
  the upload log entries for depots 4348571–4348573. Confirm public is unchanged.
  Retry the status read if Steam is still propagating.

Report the commit, candidate, each destination's availability and any install
or gameplay checks separately. Retry only missing steps.
