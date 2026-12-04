import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const compile = source => ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText
const dataUrl = source => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
const policyUrl = dataUrl(compile(await readFile(new URL('../src/native/services/login-policy.ts', import.meta.url), 'utf8')))
const contextUrl = dataUrl(compile(await readFile(new URL('../src/native/services/hr-context.ts', import.meta.url), 'utf8')))
const storage = new Map()
const requests = []
const environment = { VITE_APP_ENV: 'production' }
let redirected, reply
globalThis.sessionStorage = { setItem: (key, value) => storage.set(key, value) }
globalThis.location = { origin: 'https://www.example.invalid', pathname: '/hr/hr-mobile/', assign: url => { redirected = url } }
globalThis.mobileLoginTestRuntime = {
  environment,
  axios: { post: async (url, body) => { requests.push({ url, body }); return { data: reply } }, isAxiosError: () => false },
}
let source = await readFile(new URL('../src/native/services/wecom-login.ts', import.meta.url), 'utf8')
source = source.replace("import axios from 'axios'", 'const axios = globalThis.mobileLoginTestRuntime.axios')
source = source.replace(/import \{[^\n]+\} from '@skzz\/libs-base'/, 'const useSessionStore = () => ({ getSessionId: "" }); const useSsoService = () => ({})')
source = source.replace("import { getBusinessBaseUrl } from './index'", "const getBusinessBaseUrl = () => 'https://api.example.com'")
source = source.replace("from './login-policy'", `from '${policyUrl}'`).replace("from './hr-context'", `from '${contextUrl}'`)
source = source.replaceAll('import.meta.env', 'globalThis.mobileLoginTestRuntime.environment')
const auth = await import(dataUrl(compile(source)))

beforeEach(() => {
  location.origin = 'https://www.example.invalid'
  location.pathname = '/hr/hr-mobile/'
  environment.VITE_APP_ENV = 'production'
  environment.VITE_APP_WECOM_REDIRECT_PATH = ''
  storage.clear(); requests.length = 0; redirected = undefined
})
function prepare(callback = auth.callbackUrl()) {
  const url = new URL('https://open.weixin.qq.com/connect/oauth2/authorize')
  for (const [key, value] of Object.entries({ appid: 'ww-corp', agentid: '1000049', state: 'state1', redirect_uri: callback })) url.searchParams.set(key, value)
  reply = { code: 200, data: { 'auth.extLoginPrepare': { state: 'state1', requestProof: 'proof1', expiresIn: 300, authUrl: url.href } } }
}

test('mobile OAuth and QR login send the configured production callback to the platform', async () => {
  const callback = 'https://www.example.invalid/hr/hr-mobile/#/login/wecom'
  for (const pathname of ['/hr/hr-mobile', '/hr/hr-mobile/']) {
    location.pathname = pathname
    prepare(callback)
    await auth.beginWecomLogin('/dashboard')
    const qr = await auth.prepareWecomQrLogin('/dashboard')
    for (const request of requests) assert.deepEqual(request.body, { 'auth.extLoginPrepare': {
      realmCode: 'redacted-example', methodCode: 'app_100000000000000001', redirectUri: callback,
    } })
    assert.equal(new URL(redirected).searchParams.get('redirect_uri'), callback)
    assert.equal(new URL(qr.frameUrl).searchParams.get('redirect_uri'), callback)
    assert.equal(JSON.parse(storage.get('hr.wecom.attempt.state1')).proof, 'proof1')
  }
})

test('test entry and explicit deployment path each send their own callback', async () => {
  environment.VITE_APP_ENV = 'test'
  location.origin = 'https://hr-test.example.com'
  location.pathname = '/hr/hr-mobile-test/'
  prepare(); await auth.beginWecomLogin('/dashboard')
  assert.equal(requests.at(-1).body['auth.extLoginPrepare'].redirectUri, 'https://hr-test.example.com/hr/hr-mobile-test/#/login/wecom')
  location.pathname = '/hr/hr-mobile/index.html'
  environment.VITE_APP_WECOM_REDIRECT_PATH = '/hr/hr-mobile/'
  prepare(); await auth.beginWecomLogin('/dashboard')
  assert.equal(requests.at(-1).body['auth.extLoginPrepare'].redirectUri, 'https://hr-test.example.com/hr/hr-mobile/#/login/wecom')
})

test('a callback for another entry is rejected before storing proof or navigating', async () => {
  prepare('https://www.example.invalid/hr/hr-qw/#/login/wecom')
  await assert.rejects(auth.beginWecomLogin('/dashboard'), /回调地址与当前环境不一致/)
  assert.equal(storage.size, 0)
  assert.equal(redirected, undefined)
})
