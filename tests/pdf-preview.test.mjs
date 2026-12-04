import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {dirname,sep} from 'node:path'

const cjkFixture=fileURLToPath(new URL('./fixtures/cjk-resume.pdf',import.meta.url))
const fixture=fileURLToPath(new URL('../../hr-server/src/main/resources/hr-ai-fixtures/synthetic-resume.pdf',import.meta.url))
for(const [app,viewer] of [
 ['hr-mobile','../../hr-mobile/src/native/features/Pdf.vue'],
 ['hr-qw','../../hr-qw/src/components/offer/OfferPdfPreview.vue'],
 ['hr-h5','../../hr-h5/src/components/resume/PdfPreview.vue'],
]){
 const source=readFileSync(new URL(viewer,import.meta.url),'utf8')
 const require=createRequire(new URL(`../../${app}/package.json`,import.meta.url))
 const main=require.resolve(source.match(/import\('([^']*pdfjs-dist[^']*)'\)/)[1])
 const viewerUrl=new URL(viewer,import.meta.url)
 const worker=fileURLToPath(new URL(source.match(/from '([^']*pdf\.worker\.js)\?worker&url'/)[1],viewerUrl))
 const assetRoot=dirname(require.resolve('pdfjs-dist/package.json'))+sep
 const compatibility=fileURLToPath(new URL(source.match(/import '([^']*pdfPromiseCompatibility\.js)'/)[1],viewerUrl))
 test(`${app} preserves native withResolvers and polyfill promise semantics`,()=>{
  const result=spawnSync(process.execPath,['--input-type=module','-e',`
   import assert from 'node:assert/strict'
   import {pathToFileURL} from 'node:url'
   const url=pathToFileURL(process.argv[1]).href
   const native=Promise.withResolvers||function nativeSentinel(){}
   Object.defineProperty(Promise,'withResolvers',{value:native,writable:true,configurable:true})
   await import(url+'?native')
   assert.equal(Promise.withResolvers,native)
   delete Promise.withResolvers
   await import(url+'?polyfill')
   const resolved=Promise.withResolvers()
   resolved.resolve(42)
   assert.equal(await resolved.promise,42)
   const rejected=Promise.withResolvers(),error=new Error('rejected')
   rejected.reject(error)
   await assert.rejects(rejected.promise,e=>e===error)
   class CustomPromise extends Promise{}
   const custom=CustomPromise.withResolvers()
   assert.ok(custom.promise instanceof CustomPromise)
   custom.resolve('subclass')
   assert.equal(await custom.promise,'subclass')
   assert.equal(Object.getOwnPropertyDescriptor(Promise,'withResolvers').enumerable,false)
  `,compatibility],{encoding:'utf8',timeout:30000})
  assert.equal(result.status,0,result.stderr||result.stdout||String(result.error))
 })
 for(const workerOnly of [false,true]){
  test(`${app} reads a PDF without native toHex / Promise.withResolvers (${workerOnly?'worker in isolation':'viewer and worker'})`,{
   skip:parseInt(process.versions.node)<22?'PDF.js requires Node.js >=22.13; run this regression with Node.js 22+':false,
  },()=>{
   // A fresh process prevents another viewer's polyfills from hiding a broken import.
   const result=spawnSync(process.execPath,['--input-type=module','-e',`
    import assert from 'node:assert/strict'
    import {readFileSync} from 'node:fs'
    import {pathToFileURL} from 'node:url'
    delete Uint8Array.prototype.toHex
    delete Promise.withResolvers
    assert.equal(Uint8Array.prototype.toHex,undefined)
    assert.equal(Promise.withResolvers,undefined)
    const [main,worker,fixture,workerOnly,compatibility,cjkFixture,assetRoot]=process.argv.slice(1)
    if(workerOnly==='true'){
     await import(pathToFileURL(worker).href)
     // Real browser workers have their own globals; the worker must supply its own compatibility layer.
     assert.equal(typeof Uint8Array.prototype.toHex,'function','PDF worker must polyfill toHex independently')
     assert.equal(typeof Promise.withResolvers,'function','PDF worker must polyfill withResolvers independently')
    }
    if(workerOnly!=='true')await import(pathToFileURL(compatibility).href)
    const pdfjs=await import(pathToFileURL(main).href)
    pdfjs.GlobalWorkerOptions.workerSrc=pathToFileURL(worker).href
    const task=pdfjs.getDocument({data:new Uint8Array(readFileSync(fixture)),enableXfa:false})
    try{
     const doc=await task.promise
     assert.equal(doc.numPages,1)
     assert.match(doc.fingerprints[0],/^[0-9a-f]{32}$/)
     const page=await doc.getPage(1)
     assert.ok((await page.getTextContent()).items.length>0)
    }finally{await task.destroy()}
    const cjk=pdfjs.getDocument({
     data:new Uint8Array(readFileSync(cjkFixture)),
     cMapUrl:assetRoot+'cmaps/',cMapPacked:true,
     standardFontDataUrl:assetRoot+'standard_fonts/',wasmUrl:assetRoot+'wasm/',
    })
    try{
     const doc=await cjk.promise
     const page=await doc.getPage(1)
     const text=(await page.getTextContent()).items.map(item=>item.str||'').join('')
     assert.equal(text,'简历测试','non-embedded CJK font must resolve its character maps')
     assert.ok((await page.getOperatorList()).fnArray.length>0)
    }finally{await cjk.destroy()}
   `,main,worker,fixture,String(workerOnly),compatibility,cjkFixture,assetRoot],{encoding:'utf8',timeout:30000})
   assert.equal(result.status,0,result.stderr||result.stdout||String(result.error))
  })
 }
}
