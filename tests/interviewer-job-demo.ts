import {createApp,defineComponent,h,provide} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHashHistory,RouterView,useRoute} from 'vue-router'
import Vant,{Button} from 'vant'
import {Constant,useMenuStore,usePlatformStore} from '@skzz/libs-base'
import {nativeServiceKey} from '../src/native/services/client'
import Jobs from '../src/native/pages/Jobs.vue'
import People from '../src/native/pages/Interviewers.vue'
import Mine from '../src/native/pages/Availability.vue'
import {buttonsByMenu,fixture} from '../../hr-qw/tools/interviewer-job-demo/fixture'
import 'vant/lib/index.css'
import '../src/native/native.css'
document.body.style.maxWidth='390px';document.body.style.margin='auto'
const fake:any=()=>({button:fake,menu:fake,query:fixture,exec:fixture})
const router=createRouter({history:createWebHashHistory(),routes:[{path:'/',redirect:'/jobs'},{path:'/jobs',component:Jobs,meta:{menuId:'jobList'}},{path:'/people',component:People,meta:{menuId:'interviewerList'}},{path:'/mine',component:Mine,meta:{menuId:'myAvailability'}}]})
const app=createApp(defineComponent({setup(){provide(Constant.KeyRoute,useRoute());provide(Constant.KeyRouter,router);provide(nativeServiceKey,fake);return()=>h('div',{class:'n-shell'},[h('nav',{style:'padding:12px'},[['/jobs','职位管理'],['/people','面试官'],['/mine','本人设置']].map(([path,title])=>h(Button,{size:'small',to:path},()=>title))),h('main',{class:'n-shell-main'},[h(RouterView,{},{default:({Component,route}:any)=>Component?h(Component,{key:route.path}):null})])])}}))
app.use(createPinia()).use(Vant)
useMenuStore().setButtons(buttonsByMenu);usePlatformStore().setApplication({applicationId:'hr',client:{qw:{}}} as any);usePlatformStore().setTenant({tenantId:'zz'} as any)
app.use(router);app.mount('#app')
