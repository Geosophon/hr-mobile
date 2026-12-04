import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parse,compileScript} from 'vue/compiler-sfc'
import {createSSRApp} from 'vue'
import {renderToString} from 'vue/server-renderer'
import ts from 'typescript'

const require=createRequire(import.meta.url),root=fileURLToPath(new URL('..',import.meta.url)),cache=new Map()
function load(path){
 if(cache.has(path))return cache.get(path)
 const source=readFileSync(path,'utf8')
 const script=path.endsWith('.vue')?compileScript(parse(source,{filename:path}).descriptor,{id:path,inlineTemplate:true}).content:source
 const code=ts.transpileModule(script,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 const module={exports:{}};cache.set(path,module.exports)
 new Function('require','module','exports',code)(id=>{
  if(id.endsWith('ResumeWorkspace.state.js'))return {useBusinessState:()=>({files:[]})}
  if(/\/(?:ResumeFile|PageOrder|ResumeSplit)\.vue$/.test(id))return {default:{render:()=>null}}
  if(id.startsWith('.')||id.startsWith('@native/')){
   let target=id.startsWith('@native/')?resolve(root,'src/native',id.slice(8)):resolve(dirname(path),id)
   if(!/\.(?:vue|ts)$/.test(target))target+='.ts'
   return load(target)
  }
  return require(id)
 },module,module.exports)
 cache.set(path,module.exports);return module.exports
}
const Resume=load(resolve(root,'src/native/features/Resume.vue')).default
const PCView=load(resolve(root,'../hr-qw/src/components/resume/ResumeDataView.vue')).default
const sections=['baseInfo','jobIntent','education','workExperience','projects','skills','certificates','supplementary','otherInfo']
const labels=['基本信息与联系方式','求职意向','教育经历','工作与实习经历','项目经历','专业技能','证书与成果','补充信息','其它信息']
const scrambled=Object.fromEntries([...sections].reverse().map(key=>[key,{description:'合成资料 '+key}]))
async function render(component,props){return renderToString(createSSRApp(component,props))}
function assertOrder(html,titles){
 let previous=-1
 for(const title of titles){const index=html.indexOf(title);assert.ok(index>previous,`章节顺序错误：${title}`);previous=index}
}
for(const field of ['resumeData','data',null]){
 test(`mobile resume sections match PC order for ${field||'direct data'} without mutating the record`,async()=>{
  const record=field?{[field]:structuredClone(scrambled)}:structuredClone(scrambled),before=JSON.stringify(record)
  const pc=await render(PCView,{modelValue:scrambled}),mobile=await render(Resume,{record})
  assertOrder(pc,labels);assertOrder(mobile,labels)
  for(const key of sections)assert.ok(mobile.includes('合成资料 '+key))
  assert.equal(JSON.stringify(record),before)
 })
}
test('partial resumes keep populated sections in PC order and retain fallback text',async()=>{
 const html=await render(Resume,{record:{resumeData:{skills:['Vue'],baseInfo:{name:'合成候选人'},education:[{school:'合成大学'}]}}})
 assertOrder(html,['基本信息与联系方式','教育经历','专业技能'])
 assert.ok(html.includes('合成候选人'));assert.ok(html.includes('合成大学'));assert.ok(html.includes('Vue'))
 const fallback=await render(Resume,{record:{resumeText:'原始简历文字'}})
 assert.ok(fallback.includes('原始简历文字'))
})
