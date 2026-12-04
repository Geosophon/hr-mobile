import {createApp,defineComponent,h,provide,ref} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHashHistory,RouterView,useRoute} from 'vue-router'
import Vant,{Button,NavBar} from 'vant'
import {Constant,useMenuStore,usePlatformStore} from '@skzz/libs-base'
import {nativeServiceKey} from '../src/native/services/client'
import SystemList from '../src/native/pages/SystemList.vue'
import MailConnections from '../src/native/pages/MailConnections.vue'
import Scheduling from '../src/native/features/Scheduling.vue'
import Record from '../src/native/ui/Record.vue'
import Cascader from '../src/native/ui/Cascader.vue'
import Field from '../src/native/ui/Field.vue'
import TimeWindows from '../src/native/features/TimeWindows.vue'
import ResumePool from '../src/native/pages/ResumePool.vue'
import Recruitment from '../src/native/pages/Recruitment.vue'
import {fixture as interestFixture,buttonsByMenu as interestButtons} from './interview-interest-fixture'
import Categories from '../src/native/pages/Categories.vue'
import 'vant/lib/index.css'
import '../src/native/native.css'
const width=Math.max(320,Math.min(480,Number(new URL(location.href).searchParams.get('width'))||390))
document.body.style.maxWidth=width+'px';document.body.style.margin='auto'
const writes=ref<any[]>([]),requests=ref(0),scheduleScenario=ref('empty'),scheduleAttempts=ref(0)
const records=ref([{id:'fixture-1',buttonId:'fixture',buttonName:'合成按钮 A',buttonLabel:'合成按钮 A',buttonEvent:'fixture',buttonIdx:0,applicationId:'hr',isSys:0},{id:'fixture-2',buttonId:'other',buttonName:'合成按钮 B',buttonLabel:'合成按钮 B',buttonEvent:'other',buttonIdx:1,applicationId:'hr',isSys:0}])
const mailRecords=ref<any[]>([]),mailMode=ref('empty')
const mailButtons=['search','save','detail','test','enable','disable','sync','resync','folders','owners'].map(buttonId=>({buttonId,label:buttonId}))
const field=(model:string,label:string,type='ZZInput')=>({id:model,model,type,attrs:{label,clearable:true}})
const fields=[field('buttonId','按钮编号'),field('buttonName','按钮名称'),field('buttonLabel','按钮标签'),field('buttonIdx','排序号','ZZNumber'),field('buttonEvent','事件'),field('applicationId','所属应用')]
const buttons=[{buttonId:'increase',label:'新增'}, {buttonId:'detail',label:'详情'}, {buttonId:'preview',label:'预览'}, {buttonId:'remove',label:'删除',type:'danger',isInfo:true,infoTitle:'删除合成按钮',info:'只修改当前合成验证页面的数据'}, {buttonId:'modify',label:'编辑'}]
const categoryRecords=ref([{id:'cat-1',name:'合成技术分类',code:'tech',status:'enabled',sortOrder:0,revision:3},{id:'cat-2',name:'合成前端分类',code:'frontend',parentId:'cat-1',parentName:'合成技术分类',status:'enabled',sortOrder:1,revision:5}])
function fake(menu:string,button='search'):any{
 const api:any={button:(id:string)=>fake(menu,id),menu:(id:string)=>fake(id,button)}
 for(const method of ['query','invoke','exec','increase','modify','remove'])api[method]=async(input:any)=>{if(['resumePool','applicationList'].includes(menu)||menu==='appointmentList'&&location.hash.startsWith('#/recruitment/appointments'))return interestFixture(input);
  requests.value++;const output:any={}
  for(const [key,raw] of Object.entries(input)){const value:any=raw
   if(key.startsWith('mailConnection.')){
    const name=key.split('.')[1],schema=[field('name','连接名称'),field('email','邮箱地址'),field('host','服务器'),field('port','端口','ZZNumber'),field('ownerId','负责人','ZZSelect'),field('folder','文件夹')];
    if(name==='list')output[key]={data:mailRecords.value, pagination:{count:mailRecords.value.length},config:{columns:[{field:'name',title:'连接名称'},{field:'email',title:'采集邮箱'},{field:'enabled',title:'启用'},{field:'health',title:'连接状态'}],conditionFormConfig:[{formItems:[field('name','连接名称')]}],formConfig:[{formItems:schema}],ruleConfig:{name:[{required:true,message:'填写名称'}],email:[{required:true,message:'填写邮箱'}],ownerId:[{required:true,message:'选择负责人'}]}}};
    else if(name==='owners')output[key]={data:{employees:[{value:'fixture-owner',label:'合成负责人'}],captureEnabled:true,defaults:{name:'合成采集邮箱',email:'example@example.test',host:'imap.example.test',port:993,ownerId:'fixture-owner',folder:'INBOX',captureMode:'new_only',intervalSeconds:300,rulesConfig:{jobWords:[],excludePhrases:[]}}}};
    else if(name==='detail')output[key]={data:{...mailRecords.value.find(row=>row.id===value.id),host:'imap.example.test',port:993,ownerId:'fixture-owner',captureMode:'new_only',intervalSeconds:300,rulesConfig:{jobWords:[],excludePhrases:[]}}};
    else {writes.value=[...writes.value,{menu,button,method,input:JSON.parse(JSON.stringify(input))}];let row=mailRecords.value.find(row=>row.id===value.id);
     if(name==='save'){if(row)Object.assign(row,value,{revision:row.revision+1});else{row={...value,id:'fixture-mail',revision:1,enabled:false,health:'untested'};mailRecords.value=[row]}}
     else if(name==='enable')Object.assign(row,{enabled:true,revision:row.revision+1,health:'ready'});
     else if(name==='disable')Object.assign(row,{enabled:false,revision:row.revision+1,health:'disabled'});
     else if(name==='test'||name==='folders')Object.assign(row,{health:'tested',testedRevision:row.revision});
     output[key]={data:name==='folders'?['INBOX','Recruitment']:row||{accepted:true}};
    }
   }else if(key==='schedule.applications'){
    scheduleAttempts.value++;
    if(scheduleScenario.value==='retry'&&scheduleAttempts.value===1||String(value.keyword).includes('失败'))throw new Error('候选人查询失败，请重试');
    const rows=scheduleScenario.value==='empty'||value.keyword&&!String(value.keyword).includes('合成')?[]:[{id:'fixture-application',candidateName:'合成候选人',title:'前端开发工程师',nextRoundNo:1,revision:2}];
    output[key]={data:{rows,total:rows.length}};
   }else if(key==='button.list'){
    if(['increase','modify','remove'].includes(method)){writes.value=[...writes.value,{menu,button,method,input:JSON.parse(JSON.stringify(input))}];if(method==='remove')records.value=records.value.filter(row=>row.id!==value.rows[0].id);else if(method==='increase')records.value=[...records.value,{...value.rows[0],id:'fixture-'+(writes.value.length+2)}];else records.value=records.value.map(row=>row.id===value.rows[0].id?{...value.rows[0]}:row);output[key]={data:[]}}
    else output[key]={data:records.value.filter(row=>!value.buttonName||row.buttonName.includes(value.buttonName)),pagination:{count:records.value.length,page:1,pageSize:20},config:{columns:[{field:'buttonName',title:'按钮名称'},{field:'buttonId',title:'按钮编号'},{field:'buttonIdx',title:'排序号'}],conditionFormConfig:[{formItems:[field('buttonId','按钮编号'),field('buttonName','按钮名称')]}],formConfig:[{formItems:fields}],button:{btns:buttons.slice(1).map(btn=>({btn}))}}}
   }else if(key==='jobCategory.list')output[key]={data:categoryRecords.value,pagination:{count:categoryRecords.value.length},config:{columns:[{field:'name',title:'分类名称'},{field:'code',title:'分类编码'},{field:'parentName',title:'上级分类'}],conditionFormConfig:[{formItems:[field('name','分类名称')]}],formConfig:[{formItems:[field('name','名称'),field('code','编码'),field('parentId','上级分类','ZZSelect')]}],rule:{name:[{required:true,message:'填写分类名称'}]},button:{btns:[{btn:{buttonId:'modify',label:'编辑'}}]}}}
   else if(key==='jobCategory.options')output[key]={data:categoryRecords.value.map(row=>({value:row.id,label:row.name,parentId:row.parentId}))}
   else if(key==='jobCategory.detail')output[key]={data:categoryRecords.value.find(row=>row.id===value.id)}
   else if(key==='jobCategory.save'){writes.value=[...writes.value,{menu,button,method,input:JSON.parse(JSON.stringify(input))}];categoryRecords.value=categoryRecords.value.map(row=>row.id===value.id?{...row,...value}:row);output[key]={data:{saved:true}}}
   else output[key]={data:[]}
  }return output
 }
 return api
}
const Time=defineComponent({setup(){const model=ref({windows:[1,2,3,4,5].map(weekday=>({weekday,start:'09:00',end:'12:00'})),exceptions:[]}),form=ref<any>(),result=ref('');return()=>h('section',{class:'n-padded'},[h(TimeWindows,{ref:form,modelValue:model.value,'onUpdate:modelValue':(value:any)=>{model.value=value}}),h(Button,{type:'primary',block:true,onClick:()=>{result.value=form.value.validate()?'校验通过':'请修正时间设置'}},()=> '检查时间设置'),h('output',{'data-testid':'time-result'},result.value),h('details',null,[h('summary',null,'合成数据'),h('pre',{'data-testid':'time-model',style:'white-space:pre-wrap'},JSON.stringify(model.value))])])}})
const CascadeDemo=defineComponent({setup(){const selected=ref<any>(2),multiple=ref<any[]>([]),path=ref<any>(['p','c','a']);const options=[{value:1,label:'技术研发',children:[{value:2,label:'前端',children:[{value:3,label:'移动端'}]},{value:4,label:'后端'}]},{value:5,label:'职能管理',disabled:true,children:[{value:6,label:'停用部门'}]}];return()=>h('section',{class:'n-padded'},[h(Cascader,{modelValue:selected.value,options,label:'单选分类','onUpdate:modelValue':(value:any)=>selected.value=value}),h(Cascader,{modelValue:multiple.value,options,label:'多选分类',multiple:true,'onUpdate:modelValue':(value:any)=>multiple.value=value}),h(Field,{field:{model:'region',type:'ZZCascader',attrs:{label:'省市区',props:{value:'code',label:'name',children:'items'}} ,options:[{code:'p',name:'合成省',items:[{code:'c',name:'合成市',items:[{code:'a',name:'合成区'}]}]}]},modelValue:path.value,'onUpdate:modelValue':(value:any)=>path.value=value}),h('pre',{'data-testid':'cascade-model',style:'white-space:pre-wrap'},JSON.stringify({selected:selected.value,multiple:multiple.value,path:path.value}))])}})
const DetailDemo=defineComponent({setup(){const active=ref('投递详情');const cases:any={
 '投递详情':{id:'hidden-1',candidateId:'hidden-2',jobId:'hidden-3',jobVersionId:'hidden-4',resumeVersionId:'hidden-5',candidateName:'合成候选人',jobTitle:'前端开发工程师',state:'screening_manual',stateLabel:'screening_manual',revision:2,archived:false,foundTime:'2026-10-21T08:15:53Z',updateTime:'2026-10-21T08:15:54Z',screeningScore:{initialScore:80,finalScore:85,history:[{id:'hidden-h',eventType:'screen_score_adjusted',reason:'已核对项目经验',founderName:'合成人员'}]},pageOrder:{pages:[1]},agentCalls:[{id:'hidden-call'}],events:[{id:'hidden-event',eventType:'screen_requested',fromState:'screening_pending',toState:'screening_manual',foundTime:'2026-10-21T08:15:54Z'}]},
 '面试详情':{id:'hidden-interview',candidateName:'合成候选人',jobTitle:'前端开发工程师',employeeName:'合成面试官',state:'awaiting_interviewer',mode:'human',roundNo:1,startAt:'2026-10-23T01:00:00Z',evaluationDetails:{communication:'表达清晰',professionalSkills:'掌握 Vue 和 TypeScript',suggestedSalaryPeriod:'monthly'}},
 'Offer详情':{id:'hidden-offer',applicationRecordId:'hidden-application',candidateName:'合成候选人',state:'offer_approval_pending',approval:{status:'pending',approvalRole:'hr_approver',roleChain:['hr_recruiter','hr_manager']},draftData:{position:'前端开发工程师',salary:10000,salaryPeriod:'monthly'},responseSource:'hr'},
 '邮件详情':{id:'hidden-mail',connectionName:'合成采集邮箱',subject:'前端工程师岗位投递',state:'source_missing',receivedAt:'2026-10-21T08:15:53Z',parts:[{id:'hidden-part',assetId:'hidden-asset',fileName:'合成简历.pdf',available:false}],classificationResult:{decision:'resume'}}
 };return()=>h('section',{class:'n-padded'},[h('div',{class:'n-card-actions'},Object.keys(cases).map(name=>h(Button,{size:'small',onClick:()=>active.value=name},()=>name))),h('section',{class:'n-section','data-testid':'detail-preview'},[h('h3',active.value),h(Record,{value:cases[active.value]})])])}})
const SchedulingDemo=defineComponent({setup(){const open=ref(false);function start(scenario:string){scheduleScenario.value=scenario;scheduleAttempts.value=0;open.value=true}return()=>h('section',{class:'n-padded'},[h('h3','候选人查询验证'),h('div',{class:'n-card-actions'},[h(Button,{onClick:()=>start('empty')},()=> '暂无候选人'),h(Button,{onClick:()=>start('full')},()=> '有候选人'),h(Button,{onClick:()=>start('retry')},()=> '查询失败后重试')]),open.value?h(Scheduling,{open:open.value,'onUpdate:open':(value:boolean)=>open.value=value}):null])}})
const MailDemo=defineComponent({setup(){const revision=ref(0);function scenario(mode:string){mailMode.value=mode;mailRecords.value=mode==='empty'?[]:[{id:'fixture-mail',name:'合成采集邮箱',email:'example@example.test',folder:'INBOX',enabled:false,health:'untested',revision:1}];useMenuStore().setButtons({...useMenuStore().buttons,mailConnectionList:mode==='readonly'?mailButtons.filter(row=>['search','detail'].includes(row.buttonId)):mailButtons});revision.value++}scenario('empty');return()=>h('section',{style:'height:100%;display:flex;flex-direction:column;min-height:0'},[h('div',null,[h(Button,{size:'small',onClick:()=>scenario('empty')},()=> '空配置'),h(Button,{size:'small',onClick:()=>scenario('full')},()=> '已有配置'),h(Button,{size:'small',onClick:()=>scenario('readonly')},()=> '只读权限')]),h(MailConnections,{key:revision.value})])}})
const router=createRouter({history:createWebHashHistory(),routes:[{path:'/pool',component:ResumePool,meta:{menuId:'resumePool'}},{path:'/applications',component:Recruitment,props:{kind:'applications'},meta:{menuId:'applicationList'}},{path:'/recruitment/appointments',component:Recruitment,props:{kind:'appointments'},meta:{menuId:'appointmentList'}},{path:'/mail',component:MailDemo,meta:{menuId:'mailConnectionList'}},{path:'/scheduling',component:SchedulingDemo},{path:'/details',component:DetailDemo},{path:'/trees',component:CascadeDemo},{path:'/',redirect:'/system/buttons'},{path:'/system/buttons',component:SystemList,props:{kind:'button'},meta:{menuId:'buttonList'}},{path:'/time',component:Time},{path:'/categories',component:Categories,meta:{menuId:'jobCategoryList'}}]})
const app=createApp(defineComponent({setup(){provide(Constant.KeyRoute,useRoute());provide(Constant.KeyRouter,router);provide(nativeServiceKey,fake);return()=>h('div',{class:'n-shell'},[h(NavBar,{title:'Vant 合成验证'}),h('div',{class:'n-fixture-nav'},[h(Button,{size:'small',to:'/pool'},()=> '面试官简历'),h(Button,{size:'small',to:'/applications'},()=> 'HR投递'),h(Button,{size:'small',to:'/system/buttons'},()=> '按钮'),h(Button,{size:'small',to:'/time'},()=> '时间'),h(Button,{size:'small',to:'/trees'},()=> '多级选择'),h(Button,{size:'small',to:'/details'},()=> '详情'),h(Button,{size:'small',to:'/scheduling'},()=> '排期'),h(Button,{size:'small',to:'/mail'},()=> '邮箱配置'),h(Button,{size:'small',to:'/categories'},()=> '分类')]),h('main',{class:'n-shell-main'},[h(RouterView,{},{default:({Component,route}:any)=>Component?h(Component,{key:route.path}):null})]),h('footer',{'data-testid':'fixture-status',style:'font-size:11px;padding:8px;background:white'},`合成写入 ${writes.value.length} 次 · 请求 ${requests.value} 次`),h('details',{style:'font-size:11px'},[h('summary',null,'合成提交参数'),h('pre',{'data-testid':'fixture-writes',style:'white-space:pre-wrap'},JSON.stringify(writes.value))])])}}))
app.use(createPinia());app.use(Vant)
useMenuStore().setButtons({...interestButtons,buttonList:buttons,jobCategoryList:[...buttons,{buttonId:'save',label:'保存'}]})
usePlatformStore().setApplication({applicationId:'hr',client:{qw:{}}} as any)
usePlatformStore().setTenant({tenantId:'zz'} as any)
app.use(router);app.mount('#app')
