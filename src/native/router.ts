import {createRouter,createWebHashHistory,type RouteRecordRaw} from 'vue-router'
import {useSessionStore,useMenuStore,usePlatformStore,useAuthService,useSsoService,setOp} from '@skzz/libs-base'
import Shell from './Shell.vue'
import {mobileRoutes} from './route-catalog'
import {enterHrContext,LoginError} from './services/wecom-login'
import {resolveHrContext} from './services/hr-context'
import {recoverExpiredSession} from './services/session-expiry'
import {oauthParameters,safeLoginTarget} from './services/login-policy'
const pages=import.meta.glob('./pages/*.vue')
const child=(path:string,title:string,component:string,meta:any={},props:any={})=>({path,component:pages['./pages/'+component+'.vue'],meta:{title,...meta},props}) as RouteRecordRaw
const router=createRouter({history:createWebHashHistory(import.meta.env.BASE_URL),routes:[
 { ...child('/ai-digests/:digestId','AI前沿快递','AiDigestDetail',{menuId:'aiDigestView',hidden:true}),name:'AiDigestDetail'},
 { ...child('/meeting-copies/:sendId','会议安排抄送','MeetingCopyDetail',{menuId:'meetingCopyView',hidden:true}),name:'MeetingCopyDetail'},
 { ...child('/evaluation-copies/:copyId','面试评价抄送','EvaluationCopyDetail',{menuId:'evaluationCopyView',hidden:true}),name:'EvaluationCopyDetail'},
 child('/live-interview/:appointmentId','视频面试','LiveInterview',{menuId:'interviewTaskList'}),
 {path:'/',component:Shell,redirect:'/dashboard',children:[child('/dashboard','工作台','Home',{menuId:'dashboard'}),child('/mobile/menu','主菜单','Menu'),child('/mobile/me','我的','Me'),...mobileRoutes.map(([path,menuId,title,page,props])=>child(path,title,page,{menuId},props))]},
 child('/login','登录','Login'),child('/login/wecom','企业微信登录','Login'),child('/login/initial-password','设置新密码','InitialPassword'),{path:'/initial-password',redirect:'/login/initial-password'},child('/switch','进入 HR','Switch'),child('/401','访问权限','Error'),child('/:pathMatch(.*)*','页面不存在','Error'),
]})
let checkedSession='',pending:Promise<void>|undefined
async function initialize(){if(pending)return pending;pending=(async()=>{const platform=usePlatformStore(),applications=await useSsoService().listApplicationsWithTenants();const {application,tenant}=resolveHrContext(applications);platform.setApplications(applications);platform.setApplication(application as any);platform.setTenant(tenant as any);await useAuthService().init()})().finally(()=>{pending=undefined});return pending}
router.beforeEach(async to=>{
 if(to.path.startsWith('/live-interview/'))to.meta.menuId=['appointmentList','meetingList','interviewTaskList'].includes(String(to.query.menu))?String(to.query.menu):'interviewTaskList'
 document.title=String(to.meta.title||'智子 HR')+' · 移动工作台'
 try{const callback=oauthParameters(location.href);if(callback.state&&(callback.code||callback.error)&&to.path!=='/login/wecom')return {path:'/login/wecom',query:callback,replace:true}}catch(cause){if(to.path!=='/login')return {path:'/login',query:{authError:String(cause)},replace:true}}
 if(to.path.startsWith('/login'))return true
 const session=useSessionStore(),id=session.getSessionId,target=safeLoginTarget(to.fullPath)
 if(!id)return {path:'/login',query:{redirect:target},replace:true}
 try{if(checkedSession!==id){const passwordPage=await enterHrContext();if(passwordPage)return passwordPage;checkedSession=session.getSessionId}if(['EvaluationCopyDetail','MeetingCopyDetail','AiDigestDetail'].includes(String(to.name)))return true;if(!useMenuStore().getMenuTree?.length)await initialize();const menus=useMenuStore();let menuId=String(to.meta.menuId||'');const map=menus.getMenuMap()||{};const matching=Object.values(map).find((item:any)=>item.routerPath===to.path) as any;if(matching){menuId=matching.menuId;to.meta.menuId=menuId;to.meta.title=matching.menuName||to.meta.title}if(menuId&&!map[menuId]&&!menus.buttons?.[menuId]?.length)return '/401';if(menuId)setOp(menuId,'search');return true}catch(cause){if(cause instanceof LoginError&&cause.code===401){checkedSession='';await recoverExpiredSession(id,target);return false}return {path:'/login',query:{redirect:target,authError:cause instanceof Error?cause.message:'登录检查失败'},replace:true}}
})
export default router
