import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {computed} from 'vue'

const source=(await readFile(new URL('../src/native/logic/views/recruitment/MeetingText.state.js',import.meta.url),'utf8'))
 .replace(/^import .*$/gm,'').replace('export function','function')
const state=props=>new Function('computed','props',source+'\nreturn useBusinessState(props)')(computed,props)

test('mobile meeting text exposes HTTP and HTTPS links without restricting hosts',()=>{
 for(const url of ['http://localhost:1239/hr/#/live-interview/1','http://192.168.250.22/hr/#/live-interview/1','http://hr.example.test/hr/#/live-interview/1','https://hr.example.test/hr/#/live-interview/1']){
  const vm=state({meetingUrl:url,text:`进入会议：${url}`})
  assert.deepEqual(vm.parts.value,[{text:'进入会议',url}])
 }
})

test('mobile meeting text still rejects executable and credential URLs',()=>{
 for(const url of ['javascript:alert(1)','data:text/html,hello','http://user:password@hr.example.test/']){
  assert.equal(state({meetingUrl:url,text:url}).parts.value.some(part=>part.url),false)
 }
})
