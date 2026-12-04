import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {effectScope,nextTick,reactive,ref,watch} from 'vue'
import ts from 'typescript'
const transpile=source=>ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const source=await readFile(new URL('../src/native/domain/agentCallFeed.ts',import.meta.url),'utf8')
const {mergeCall,callStreamText}=await import('data:text/javascript;base64,'+Buffer.from(transpile(source)).toString('base64'))
test('reasoning appears before final content and extended grouped frames replace earlier text',()=>{
 let call=mergeCall(undefined,{id:'1',state:'running',streamEvents:[{sequence:1,type:'start'},{sequence:2,type:'reasoning',text:'读取'}]},true)
 assert.equal(callStreamText(call,'reasoning'),'读取');assert.equal(callStreamText(call,'content'),'')
 call=mergeCall(call,{id:'1',streamEvents:[{sequence:2,type:'reasoning',text:'读取简历'},{sequence:3,type:'content',text:'{"name":'}]})
 assert.equal(callStreamText(call,'reasoning'),'读取简历');assert.equal(callStreamText(call,'content'),'{"name":')
 call=mergeCall(call,{id:'1',streamEvents:[{sequence:3,type:'content',text:'{"name":"合成"}'}]})
 assert.equal(callStreamText(call,'content'),'{"name":"合成"}')
})
test('replay resets old frames and completed historical calls fall back to saved output',()=>{
 const old={streamEvents:[{sequence:1,type:'content',text:'旧内容'}]}
 const replay=mergeCall(old,{id:'1',streamEvents:[{sequence:1,type:'reasoning',text:'当前思考'}]},true)
 assert.equal(callStreamText(replay,'content'),'');assert.equal(callStreamText(replay,'reasoning'),'当前思考')
 assert.equal(callStreamText({outputText:'历史正文'},'content'),'历史正文')
 assert.equal(callStreamText({outputText:'历史正文'},'reasoning'),'')
})
test('active parsing opens the viewer while polling does not undo a manual collapse',async()=>{
 const file=await readFile(new URL('../src/native/features/Calls.vue',import.meta.url),'utf8')
 const script=file.match(/<script setup[^>]*>([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm,'')
 const props=reactive({defaultOpen:true}),scope=effectScope()
 try{
  const open=scope.run(()=>new Function('ref','watch','defineProps',transpile(script)+'\nreturn open')(ref,watch,()=>props))
  assert.equal(open.value,true)
  open.value=false;await nextTick();assert.equal(open.value,false)
  props.defaultOpen=false;await nextTick();assert.equal(open.value,false)
  props.defaultOpen=true;await nextTick();assert.equal(open.value,true)
 }finally{scope.stop()}
})
