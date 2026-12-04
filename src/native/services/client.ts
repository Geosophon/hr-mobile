import { inject } from 'vue'
import { useRoute } from 'vue-router'
import { Constant, DataService } from '@skzz/libs-base'
import { ElMessage, ElMessageBox } from '../ui/feedback'
export const nativeServiceKey=Symbol('native-business-service')
export function useMessage(){return {success:ElMessage.success,error:ElMessage.error,warning:ElMessage.warning,info:ElMessage.info,toast:async(message:string)=>{ElMessage(message)},alert:(message:string,title='提示')=>ElMessageBox.alert(message,title).then(()=>true),confirm:(message:string,title='确认',confirmText='确认',cancelText='取消')=>ElMessageBox.confirm(message,title,{confirmButtonText:confirmText,cancelButtonText:cancelText}).then(()=>true)}}
const inflight=new Map<string,Promise<any>>()
/** Business transport only. Each operation owns its menu/button scope and uses native loading UI. */
export function useDataService(menuId?:string):any{
 const route=inject<any>(Constant.KeyRoute,undefined)||useRoute()
 const local=inject<any>(nativeServiceKey,undefined)
 if(local)return local(menuId||String(route?.meta.menuId||''))
 return scoped(menuId||String(route?.meta.menuId||''),'search')
}
function scoped(menu:string,button:string,application?:string,client?:string):any{
 const api:any={menu:(value:string)=>scoped(value,button,application,client),button:(value:string)=>scoped(menu,value,application,client),application:(value:string)=>scoped(menu,button,value,client),client:(value:string)=>scoped(menu,button,application,value)}
 for(const method of ['query','exec','invoke','increase','modify','remove','queryDatasetRow','queryDatasetRows'])api[method]=(...args:any[])=>{
  const raw:any=new DataService(menu,button)
  if(application)raw.application(application)
  if(client)raw.client(client)
  const optionsIndex=method.startsWith('queryDataset')?2:1
  args[optionsIndex]={...args[optionsIndex],showLoading:{show:false}}
  const read=method.startsWith('query')&&['search','detail','history','options'].includes(button)
  const key=read?JSON.stringify([menu,button,method,args]):''
  if(read&&inflight.has(key))return inflight.get(key)
  const request=Promise.resolve().then(()=>raw[method](...args)).finally(()=>{if(read)inflight.delete(key)})
  if(read)inflight.set(key,request)
  return request
 }
 return api
}
