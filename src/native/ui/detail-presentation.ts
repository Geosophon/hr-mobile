import {interviewTime} from '../domain/interviewTime'
export type DetailNode={key:string;label:string;kind:'value'|'object'|'array';value?:string;children?:DetailNode[]}
type Dictionary=Record<string,string>
const statusField=/^(?:state|status|health|phase|\w+State|\w+Status|stateLabel|statusLabel|statusText)$/
const testStates:Dictionary={untested:'未测试',running:'测试中',succeeded:'测试通过',failed:'测试未通过',unknown:'结果待核查'}
/** Translate only status fields; preserve names, free text and page-specific Chinese labels. */
export function statusValue(key:string,value:any,states:Dictionary={}):any {
 if(!statusField.test(key)||typeof value!=='string'||!value)return value
 if(/[\u3400-\u9fff]/.test(value))return value
 const labels=/^(?:lastTestState|testState)$/.test(key)?{...states,...testStates}:states
 if(Object.prototype.hasOwnProperty.call(labels,value))return labels[value]
 return /[a-z]/i.test(value)?'状态待确认':value
}
const hidden=new Set(['archived','revision','documentJson','documentHtml','draftHtml','capacityFormConfig','allowedActions','pageInfo','requestKey','idempotencyKey','requestProof','fingerprint','recordKind','pageOrder','split','resumeFields','agentCalls','providerReference','leaseUntil','leaseHash','dedupeKey','payloadHash','schemaVersion','errorCode'])
export function internalDetailField(key:string):boolean {
 return hidden.has(key)||/^(?:id|ids)$/i.test(key)||/(?:Id|Ids|ID|IDs)$/.test(key)||/_(?:id|ids)$/i.test(key)||/revision$/i.test(key)||/password|secret|token|credential$|credentials$|apiKey|authorization|cookie|ticket|hash$/i.test(key)
}
export function detailValue(key:string,value:any,states:Dictionary={}):string {
 if(['startAt','endAt'].includes(key))return interviewTime(value)
 if(typeof value==='boolean')return value?'是':'否'
 if(value instanceof Date||typeof value==='string'&&/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)){
  const date=value instanceof Date?value:new Date(value.replace(' ','T'))
  if(Number.isFinite(date.getTime())){const pad=(n:number)=>String(n).padStart(2,'0');return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`}
 }
 const text=String(value)
 if(statusField.test(key))return statusValue(key,text,states)
 if(key==='scoreSource')return ({manual:'人工修正',initial:'原始评分',original:'原始评分',ai:'智能体评分'} as Dictionary)[text]||'其他来源'
 if(key==='role'&&['system','user','assistant','tool'].includes(text))return ({system:'系统指令',user:'用户消息',assistant:'智能体回复',tool:'工具结果'} as Dictionary)[text]
 const knownKey=/^(?:source|responseSource|finishReason|resumeTextSource|evidenceSource|selectionState|agentKind|captureState|health|authentication|instructionRole|pdfInputMode|responseFormat|reasonPreset)$/i.test(key)
 const enumKey=/^(?:state|status|screenState|parseState|processingState|testState|lastTestState|meetingState|calendarState|sendState|approvalStatus|candidateState|staffState|fromState|toState|stateLabel|statusLabel|statusText|decision|recommendation|conclusion|mode|channel|kind|outcome|operation|eventType|selectionMode|salaryPeriod|suggestedSalaryPeriod|recipientKind|targetType|contactStatus|feedbackType|approvalRole|roleChain|sourceType|purpose|agentType|captureMode|type)$/i.test(key)
 if(key==='evidence'&&/^(?:resume|job|application|transcript|question)(?::.*)?$/.test(text))return ({resume:'简历资料',job:'岗位要求',application:'投递资料',transcript:'面试文字记录',question:'面试题目'} as Dictionary)[text.split(':')[0]]
 if((enumKey||knownKey)&&Object.prototype.hasOwnProperty.call(states,text))return states[text]
 if(enumKey&&/^[a-z][a-z0-9_]*$/.test(text))return /State|Status|^state$|^status$|stateLabel|statusLabel|statusText/i.test(key)?'状态待确认':'其他'
 return text
}
function unpack(value:any){if(typeof value==='string'&&/^\s*[\[{]/.test(value)){try{return JSON.parse(value)}catch{}}return value}
/** A business view of the response; never mutate the records used for actions and revisions. */
export function detailPresentation(input:any,labels:Dictionary,states:Dictionary={},key='',depth=0,ancestors=new Set<any>()):DetailNode|undefined {
 const value=unpack(input),label=(Object.prototype.hasOwnProperty.call(labels,key)?labels[key]:'')||(/[\u3400-\u9fff]/.test(key)?key:'')
 if(value==null||value===''||depth>12||key&&(internalDetailField(key)||!label))return
 if(typeof value!=='object'||value instanceof Date)return {key,label,kind:'value',value:detailValue(key,value,states)}
 if(ancestors.has(value))return
 const seen=new Set([...ancestors,value])
 if(Array.isArray(value)){
  const children=value.flatMap(item=>{const child=detailPresentation(item,labels,states,key,depth+1,seen);return child?[child]:[]})
  return children.length?{key,label,kind:'array',children}:undefined
 }
 const children=Object.entries(value).flatMap(([field,item])=>{
  if(field==='state'&&value.stateLabel||field==='status'&&(value.statusLabel||value.statusText)||field==='conclusion'&&value.conclusionLabel||field==='roundNo'&&value.roundLabel||field==='foundTime'&&value.createdAt||field==='updateTime'&&value.updatedAt)return []
  const child=detailPresentation(item,labels,states,field,depth+1,seen);return child?[child]:[]
 })
 return children.length?{key,label,kind:'object',children}:undefined
}
