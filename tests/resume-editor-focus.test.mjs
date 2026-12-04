import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import ts from 'typescript'
import {reactive} from 'vue'

const require=createRequire(import.meta.url)
const source=fs.readFileSync(new URL('../src/native/logic/components/resume/ResumeValueEditor.state.js',import.meta.url),'utf8')
const module={exports:{}}
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
new Function('require','module','exports',js)(id=>{
 if(id==='@native/logic/framework')return {}
 if(id==='@native/domain/resumeData')return {fieldLabels:{}}
 return require(id)
},module,module.exports)
const {useBusinessState}=module.exports
function editor(value,seed){
 const props=reactive({modelValue:value,seed,path:'jobIntent'})
 const state=useBusinessState(props)
 return {props,keys:state.keys}
}

test('first edits of missing fields keep their displayed position',()=>{
 const {props,keys}=editor({targetPosition:'开发',salaryMin:11,salaryMax:11,salaryUnit:'k'}, {targetJob:'',location:'',salaryMin:null,salaryMax:null,availability:''})
 const original=[...keys.value]
 for(const [key,value] of [['location','杭'],['availability','随'],['targetJob','工']]){
  props.modelValue={...props.modelValue,[key]:value}
  assert.deepEqual(keys.value,original,`${key} moved on its first edit`)
  props.modelValue={...props.modelValue,[key]:`${value}续填`}
  assert.deepEqual(keys.value,original)
  props.modelValue={...props.modelValue,[key]:''}
  assert.deepEqual(keys.value,original)
 }
})
test('updates still add and remove fields and honor aliases',()=>{
 const {props,keys}=editor({position:'开发',city:'杭州'}, {targetJob:'',location:'',availability:''})
 assert.deepEqual(keys.value,['position','city','availability'])
 props.modelValue={...props.modelValue,notes:'新增'}
 assert.deepEqual(keys.value,['position','city','availability','notes'])
 props.modelValue={position:'开发'}
 assert.deepEqual(keys.value,['position','availability','location'])
})
