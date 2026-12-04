import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {ref,watch,nextTick} from 'vue'
const source=(await readFile(new URL('../src/native/logic/views/recruitment/applications/OfflineHistoryList.state.js',import.meta.url),'utf8')).replace(/^import .*$/gm,'').replace('export function','function')
test('mobile file-type filtering is sent to the server and resets page and latest-intake filters',async()=>{
 const requests=[];let mount,unmount
 const bindings={ref,watch,onMounted:fn=>{mount=fn},onBeforeUnmount:fn=>{unmount=fn},useDataService:()=>({button:()=>({query:async payload=>{requests.push(payload);return {'offline.list':{data:[],pageInfo:{count:0}}}}})}),dataset:(res,key)=>res[key],intakeActive:()=>false}
 const vm=new Function(...Object.keys(bindings),source+'\nreturn useBusinessState()')(...Object.values(bindings))
 vm.autoRefresh.value=false;mount();await nextTick()
 try{
  vm.page.value=4;vm.fileType.value='pdf';vm.keyword.value='简历';vm.state.value='blocked'
  await vm.load(true)
  assert.deepEqual(requests.at(-1),{'offline.list':{page:1,pageSize:20,keyword:'简历',processingState:'blocked',fileType:'pdf'}})
  vm.fileType.value='word';await vm.load();assert.equal(requests.at(-1)['offline.list'].fileType,'word')
  vm.showLatest();await nextTick()
  assert.deepEqual(requests.at(-1),{'offline.list':{page:1,pageSize:20,keyword:'',processingState:''}})
 }finally{unmount()}
})
