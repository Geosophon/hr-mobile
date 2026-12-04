import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const source=fs.readFileSync(new URL('../src/native/logic/views/manual/manual.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const mod={exports:{}}
new Function('require','exports','module',js)(require,mod.exports,mod)
const {readManual,searchManual,renderSection}=mod.exports
const manual=fs.readFileSync(new URL('../../docs/manual-mobile.md',import.meta.url),'utf8')
const sections=readManual(manual)
test('mobile entry indexes only its independent mobile operations manual',()=>{
 const entry=fs.readFileSync(new URL('../src/native/logic/views/manual/index.state.js',import.meta.url),'utf8')
 assert.ok(entry.includes('@hr-docs/manual-mobile.md?raw'))
 assert.equal(entry.includes('@hr-docs/manual.md?raw'),false)
 assert.equal(entry.includes('@hr-docs/images/manual/*'),false)
 assert.ok(entry.includes('@hr-docs/images/manual-mobile/*.jpg'))
 assert.equal(sections.filter(section=>section.level===2).length,17)
 assert.equal(new Set(sections.map(section=>section.id)).size,sections.length)
 assert.equal(searchManual(sections,'PC业务列表使用表格').length,0)
 assert.equal(searchManual(sections,'系统管理沿用平台表格').length,0)
 assert.equal(searchManual(sections,'平台端租户设置').length,0)
 assert.doesNotMatch(manual,/见[0-9]+\.[0-9]+|第十一章|附录/)
})
test('mobile navigation, recruitment and configuration workflows are searchable and renderable',()=>{
 for(const term of ['底部导航','更多筛选','多级选择','候选人查询失败','新增采集邮箱','全部按钮','交互测试','应用排序','Offer','保存答复'])assert.ok(searchManual(sections,term).length,term)
 for(const section of sections)assert.equal(typeof renderSection(section.source,{}),'string')
 const page=fs.readFileSync(new URL('../src/native/pages/Manual.vue',import.meta.url),'utf8')
 assert.ok(page.includes('{{section.title}}'))
 assert.ok(page.includes('打开手册目录'))
})

test('mobile illustrated steps resolve all 26 phone screenshots and support image zoom',()=>{
 const paths=[...manual.matchAll(/!\[[^\]]*\]\((images\/manual-mobile\/[^)]+)\)/g)].map(match=>match[1])
 assert.equal(paths.length,26)
 assert.equal(new Set(paths).size,26)
 for(const path of paths){
  const file=fs.readFileSync(new URL('../../docs/'+path,import.meta.url))
  assert.equal(file.subarray(0,3).toString('hex'),'ffd8ff',path)
  let offset=2,frame
  while(offset<file.length){
   assert.equal(file[offset],255,path)
   const marker=file[offset+1],length=file.readUInt16BE(offset+2)
   if([0xc0,0xc1,0xc2].includes(marker)){frame={height:file.readUInt16BE(offset+5),width:file.readUInt16BE(offset+7)};break}
   offset+=2+length
  }
  assert.deepEqual(frame,{height:844,width:390},path)
 }
 const images=Object.fromEntries(paths.map(path=>[path,'/assets/'+path.split('/').at(-1)]))
 const html=sections.map(section=>renderSection(section.source,images)).join('')
 assert.equal((html.match(/<img /g)||[]).length,26)
 assert.ok(html.includes('aria-label="查看大图：'))
 assert.ok(html.includes('tabindex="0"'))
 const page=fs.readFileSync(new URL('../src/native/pages/Manual.vue',import.meta.url),'utf8')
 assert.ok(page.includes('showImagePreview'))
})
