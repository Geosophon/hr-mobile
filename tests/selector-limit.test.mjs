import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse} from 'vue/compiler-sfc'
import {ref,computed,watch,reactive,nextTick} from 'vue'
import ts from 'typescript'
const script=parse(readFileSync(new URL('../src/native/ui/Selector.vue',import.meta.url),'utf8')).descriptor.scriptSetup.content.replace(/^import .*$/gm,'')
const js=ts.transpileModule(script,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
function picker(props,events=[]){return new Function('defineProps','defineEmits','ref','computed','watch','useMobilePopup',js+';return {draft,toggle,optionDisabled,text,choose,query,filtered}')(()=>props,()=>(...args)=>events.push(args),ref,computed,watch,()=>{})}
test('multi select stops at three while allowing deselection and replacement',()=>{
 const view=picker({multiple:true,max:3}),options=[1,2,3,4].map(value=>({value}))
 options.forEach(view.toggle)
 assert.deepEqual([...view.draft.value],[1,2,3])
 assert.equal(view.optionDisabled(options[3]),true)
 assert.equal(view.optionDisabled(options[0]),false)
 view.toggle(options[1]);view.toggle(options[3])
 assert.deepEqual([...view.draft.value],[1,3,4])
})
test('unlimited selectors retain existing behavior and respect disabled choices',()=>{
 const view=picker({multiple:true})
 for(let value=1;value<=4;value++)view.toggle({value})
 view.toggle({value:5,disabled:true})
 assert.deepEqual([...view.draft.value],[1,2,3,4])
})

test('remote multi select preserves names selected across different searches',async()=>{
 const queries=[],events=[],props=reactive({multiple:true,modelValue:[],remoteMethod:keyword=>queries.push(keyword),options:[{value:'31',label:'赵面试官'}]})
 const view=picker(props,events)
 view.toggle(view.filtered.value[0]);view.query.value='钱';await nextTick()
 assert.deepEqual(queries,['钱'])
 props.options=[{value:'32',label:'钱面试官'}];await nextTick()
 assert.deepEqual(view.filtered.value.map(option=>option.label),['钱面试官'])
 view.toggle(view.filtered.value[0]);view.choose(view.draft.value)
 props.modelValue=events.find(event=>event[0]==='update:modelValue')[1];await nextTick()
 assert.equal(view.text.value,'赵面试官、钱面试官')
 assert.deepEqual(events.find(event=>event[0]==='select')[1].map(option=>option.value),['31','32'])
})
