import { computed, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Constant, usePageParamStore } from '@skzz/libs-base'
export class FormConfig {
  configs: any[] = []
  constructor(rows:any[]=[]){this.configs=rows.map(row=>({...row,formItems:(row.formItems||[]).map(field=>({...field,attrs:{...field.attrs}}))}))}
  static fromRows(rows:any[]=[]){return new FormConfig(rows)}
  modify(change:any){for(const group of this.configs)for(const field of group.formItems||[])if(field.id===change.id||field.model===change.id){const attrs={...field.attrs,...change.attrs};Object.assign(field,change,{attrs})}return this}
  show(id:string){return this.modify({id,isHidden:false,attrs:{isHidden:false}})}
  hide(id:string){return this.modify({id,isHidden:true,attrs:{isHidden:true}})}
  disable(id:string,disabled=true){return this.modify({id,attrs:{disabled}})}
}
export function mobileDefaults(props:any,defaults:any){return new Proxy(props,{get:(object,key)=>object[key]===undefined?defaults[key]:object[key]})}
export function mobileModel(props:any,emit:Function,name:any='modelValue'){const key=typeof name==='string'?name:'modelValue';return computed({get:()=>props[key],set:value=>emit(`update:${key}`,value)})}
export const refreshBusinessKey=Symbol('native-refresh')
export function useZZButton(){
 const route=useRoute(),router=useRouter(),params=usePageParamStore(),menu=String(route.meta.menuId||'')
 const read=(key:string)=>params.getPageParam(menu,key)
 return {getRow:()=>read(Constant.KeyPageParamRow)||{},getButton:()=>read(Constant.KeyPageParamButton)||{},getOp:()=>read(Constant.KeyPageParamButton)?.op,toListPage:()=>router.back(),processOpen:(button:any,row:any)=>{if(button.openType===1){params.addPageParam(button.openMenuId,Constant.KeyPageParamRow,row);params.addPageParam(button.openMenuId,Constant.KeyPageParamButton,button);void router.push(button.openMenuPath)}},processModal:(button:any,modal:Ref<any>)=>{if(button.openType===2)modal.value.open()}}
}
export function useModal(){return {close:async()=>{window.dispatchEvent(new Event('native:close-dialog'))}}}
