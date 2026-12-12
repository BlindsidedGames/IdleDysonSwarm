// Generate only the IDS public-beta manifest. Recompute and compare before upload.
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, accessSync, constants, readdirSync, lstatSync, readlinkSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'

const [out, sha, id, version, mode] = process.argv.slice(2)
const asar = createRequire(resolve('package.json'))('@electron/asar')
const files = {}
const depots = []
const dir = resolve('release/steam')
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const quote = value => {
  assert(!/["\r\n]/.test(value))
  return '"' + value + '"'
}
for (const [platform, subdir, exe, depot, arch, lib] of [
  ['windows','win-unpacked','Idle Dyson Swarm.exe','4348571','win32-x64','steam_api64.dll'],
  ['linux','linux-unpacked','Idle Dyson Swarm.x86_64','4348572','linux-x64','libsteam_api.so'],
  ['macos','mac-universal','Idle Dyson Swarm.app/Contents/MacOS/Idle Dyson Swarm','4348573','darwin-universal','libsteam_api.dylib'],
]) {
  const root = join(dir, platform, subdir)
  const mac = platform === 'macos'
  const resources = join(root, mac ? 'Idle Dyson Swarm.app/Contents/Resources' : 'resources')
  accessSync(join(root, exe), platform === 'windows' ? constants.R_OK : constants.X_OK)
  if (mac) accessSync(join(root, 'Idle Dyson Swarm.app/Contents/Frameworks/Electron Framework.framework/Electron Framework'))
  const app = join(resources, 'app.asar')
  const pkg = JSON.parse(asar.extractFile(app, 'package.json'))
  assert.equal(pkg.idsSourceCommit, sha)
  assert.equal(pkg.idsDesktopDistribution, 'steam')
  assert.equal(pkg.version, version)
  assert.equal(JSON.parse(asar.extractFile(app, 'hosts/electron/release-version.json')).buildVersion, id)
  for (const binary of ['ids_steam.node', lib]) {
    assert.equal(hash(join(resources, 'steam', binary)), hash(join('hosts/electron/steam/runtime', arch, binary)))
  }
  for (const file of readdirSync(root, {recursive:true}).sort()) {
    const path = join(root, file)
    const stat = lstatSync(path)
    if (stat.isDirectory()) continue
    files[depot + '/' + file] = [stat.mode, stat.isSymbolicLink() ? readlinkSync(path) : hash(path)]
  }
  const file = join(out, 'depot-' + depot + '.vdf')
  depots.push(quote(depot) + ' ' + quote(file))
  writeFileSync(file, ['"DepotBuildConfig"', '{', '"DepotID" ' + quote(depot),
    '"ContentRoot" ' + quote(root), '"FileMapping"', '{', '"LocalPath" "*"', '"DepotPath" "."',
    '"recursive" "1"', '}', '}', ''].join('\n'))
}
const manifest = join(out, 'steam-files.json')
if (mode === '--verify') assert.deepEqual(files, JSON.parse(readFileSync(manifest)))
else writeFileSync(manifest, JSON.stringify(files, null, 2))
mkdirSync(join(out,'output'), {recursive:true})
writeFileSync(join(out,'app.vdf'), ['"AppBuild"', '{', '"AppID" "4348570"',
  '"Desc" ' + quote('Idle Dyson Swarm ' + version + ' / ' + id + ' / ' + sha.slice(0,8)),
  '"BuildOutput" ' + quote(join(out,'output')), '"SetLive" "public-beta"',
  '"Depots"', '{', ...depots, '}', '}', ''].join('\n'))
console.log('Verified three Steam packages,', Object.keys(files).length, 'entries for', sha)
