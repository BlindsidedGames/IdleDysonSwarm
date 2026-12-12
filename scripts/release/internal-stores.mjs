// Windows store-side steps. Publishing is restricted to the internal Play track and internal TestFlight.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash, sign } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const [action, flag] = process.argv.slice(2)
const root = join(process.env.LOCALAPPDATA, 'BlindsidedRelease')
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const { marketingVersion: version, defaultReleaseCandidateId: id } = read('hosts/native-release.json')
const appleVersion = [id.slice(2,6),id.slice(6,8),id.slice(8)].map(Number).join('.')
const app = '1631060225'
const pkg = 'com.blindsidedgames.idledysonswarm'
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')

function jwt(key, alg, fields, kid) {
  const iat = Math.floor(Date.now()/1000)
  const body = encode({alg, kid, typ:'JWT'}) + '.' + encode({iat, exp:iat+900, ...fields})
  return body + '.' + sign('sha256',Buffer.from(body),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
}

async function request(url, token, method='GET', data) {
  const binary = Buffer.isBuffer(data)
  const res = await fetch(url,{
    method, redirect:'error', signal: AbortSignal.timeout(180000),
    headers:{ Authorization:'Bearer '+token, 'Content-Type':binary?'application/octet-stream':'application/json' },
    body:binary?data:JSON.stringify(data),
  })
  const text = await res.text()
  const value = text ? JSON.parse(text) : {}
  if (!res.ok) throw Error(method+' '+res.status+' '+(value.error?.message ?? value.errors?.[0]?.detail ?? res.statusText))
  return value
}

async function apple() {
  const dir = join(root,'apple')
  const { keyId, issuerId } = read(join(dir,'apple-api.json'))
  const token = jwt(readFileSync(join(dir,'AuthKey_'+keyId+'.p8')), 'ES256', {iss:issuerId,aud:'appstoreconnect-v1'},keyId)
  const api = async (path,method,body) => (await request('https://api.appstoreconnect.apple.com/v1/'+path,token,method,body)).data
  const groups = await api('apps/'+app+'/betaGroups?limit=200')
  const group = groups.find(g=>g.attributes.isInternalGroup && g.attributes.name==='Internal')
  assert(group, 'IDS Internal group missing')
  const testers = await api('betaGroups/'+group.id+'/betaTesters?limit=200')
  console.log('IDS Internal testers:',testers.length,'automatic:',group.attributes.hasAccessToAllBuilds)
  assert(testers.length>0)
  const builds = await api('builds?filter[app]='+app+'&filter[version]='+appleVersion)
  if (!builds.length) {
    console.log('iOS',version,appleVersion,'not yet visible')
    if (action!=='check') process.exitCode=2
    return
  }
  assert.equal(builds.length,1)
  const build=builds[0], path='builds/'+build.id
  const train=await api(path+'/preReleaseVersion')
  assert.equal(train.attributes.version,version)
  assert.equal(train.attributes.platform,'IOS')
  console.log('iOS',version,appleVersion,build.attributes.processingState,build.id)
  if (build.attributes.processingState!=='VALID') { process.exitCode=2; return }
  assert(!build.attributes.expired)
  if (action==='testflight' && flag==='--internal') {
    if (build.attributes.usesNonExemptEncryption==null) {
      // Require an explicit compliance decision for the current release.
      assert.equal(process.env.IDS_EXEMPT_BUILD,id,'Confirm encryption compliance before setting IDS_EXEMPT_BUILD')
      await api(path,'PATCH',{data:{type:'builds',id:build.id,attributes:{usesNonExemptEncryption:false}}})
    }
    if (!group.attributes.hasAccessToAllBuilds && !(await inGroup())) {
      await api('betaGroups/'+group.id+'/relationships/builds','POST',{data:[{type:'builds',id:build.id}]})
    }
  }
  async function inGroup() {
    return (await api('betaGroups/'+group.id+'/builds?limit=200')).some(b=>b.id===build.id)
  }
  const detail=await api(path+'/buildBetaDetail')
  const linked=await inGroup()
  console.log('Internal group contains build:',linked,'state:',detail.attributes.internalBuildState)
  if (!linked || detail.attributes.internalBuildState!=='IN_BETA_TESTING') process.exitCode=2
}

async function google() {
  const sa=read(join(root,'google','google-play-uploader.json'))
  const aud='https://oauth2.googleapis.com/token'
  const assertion=jwt(sa.private_key,'RS256',{iss:sa.client_email,aud,scope:'https://www.googleapis.com/auth/androidpublisher'})
  const response=await fetch(aud,{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})})
  const token=(await response.json()).access_token
  assert(token,'Google authentication failed')
  const base='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+pkg+'/edits'
  const write=action==='play' && flag==='--internal'
  for (const upload of write ? [true,false] : [false]) {
    const edit=await request(base,token,'POST',{})
    const url=base+'/'+edit.id
    let committed=false
    try {
      const track=await request(url+'/tracks/internal',token)
      const releases=track.releases??[]
      console.log('Google Play internal',releases.map(r=>[r.status,r.versionCodes]))
      if (releases.some(r=>r.status==='completed' && r.versionCodes?.includes(id))) return
      if (!upload) { if (action!=='check') process.exitCode=2; return }
      assert(releases.every(r=>r.status==='completed' && (r.versionCodes??[]).every(n=>Number(n)<Number(id))), 'Unexpected internal release, review before replacing')
      const dir=resolve('output/local-release',id,'android')
      const manifest=read(join(dir,'manifest.json'))
      assert.equal(manifest.sourceCommit,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim())
      assert.equal(manifest.releaseCandidateId,id)
      assert.equal(manifest.securityProfile,'release-signed')
      assert.equal(manifest.platform,'android')
      assert.equal(manifest.artifacts.length,1)
      const file='idle-dyson-swarm-'+id+'.aab'
      assert.equal(manifest.artifacts[0].file,file)
      const bytes=readFileSync(join(dir,file))
      const hash=createHash('sha256').update(bytes).digest('hex')
      assert.equal(hash,manifest.artifacts[0].sha256)
      const existing=(await request(url+'/bundles',token)).bundles?.find(b=>String(b.versionCode)===id)
      const bundle=existing??await request(url.replace('.com/androidpublisher/', '.com/upload/androidpublisher/')+'/bundles?uploadType=media',token,'POST',bytes)
      assert.equal(String(bundle.versionCode),id)
      assert.equal(bundle.sha256.toLowerCase(),hash)
      await request(url+'/tracks/internal',token,'PUT',{track:'internal',releases:[{name:version+' ('+id+')',versionCodes:[id],status:'completed'}]})
      await request(url+':commit',token,'POST',{})
      committed=true
      console.log('Internal edit committed, checking in a fresh edit')
    } finally {
      if (!committed) await request(url,token,'DELETE')
    }
  }
}

assert(['check','play','testflight'].includes(action) && (!flag || (flag==='--internal' && action!=='check')), 'Use check, play or testflight [--internal]')
if (action === 'check' || flag === '--internal') {
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/check-release-notes.ts'], {stdio:'inherit'})
}
if (action!=='play') await apple()
if (action!=='testflight') await google()
