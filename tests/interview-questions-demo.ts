import {createApp,defineComponent,h,provide,ref} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHashHistory,RouterView,useRoute} from 'vue-router'
import Vant from 'vant'
import {Constant,useMenuStore,usePlatformStore} from '@skzz/libs-base'
import {nativeServiceKey} from '../src/native/services/client'
import Questions from '../src/native/features/InterviewQuestions.vue'
import Bank from '../src/native/pages/InterviewQuestionBank.vue'
import {buttons,fixture} from './interview-questions-fixture'
import 'vant/lib/index.css'
import '../src/native/native.css'
const Prep=defineComponent({setup(){const open=ref(true);return()=>open.value?h(Questions,{task:{kind:'appointment',id:'1'},onClose:()=>open.value=false}):h('button',{onClick:()=>open.value=true},'打开面试题目')}})
const router=createRouter({history:createWebHashHistory(),routes:[{path:'/',redirect:'/questions'},{path:'/questions',component:Prep,meta:{menuId:'interviewTaskList',title:'面试题目'}},{path:'/bank',component:Bank,meta:{menuId:'interviewQuestionBank',title:'面试题库'}}]})
const app=createApp(defineComponent({setup(){provide(nativeServiceKey,()=>({button:()=>({query:fixture,exec:fixture})}));provide(Constant.KeyRoute,useRoute());return()=>h('main',{style:'height:100vh;max-width:480px;margin:auto;display:flex;flex-direction:column'},[h('nav',{style:'padding:16px'},[h('a',{href:'#/questions'},'面试题目'),h('a',{href:'#/bank',style:'margin-left:24px'},'公司面试题库')]),h(RouterView)])}}))
app.use(createPinia()).use(Vant);useMenuStore().setButtons(buttons);usePlatformStore().setApplication({applicationId:'hr',client:{qw:{}}} as any);usePlatformStore().setTenant({tenantId:'zz'} as any);app.use(router);app.mount('#app')
