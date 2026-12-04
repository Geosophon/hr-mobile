import { h, ref } from 'vue'
import { Field, closeToast, showConfirmDialog, showDialog, showFailToast, showSuccessToast, showToast } from 'vant'
type Options=Record<string,any>
function message(value:unknown){return typeof value==='string'?value:String((value as Options)?.message??value??'')}
function toast(value:unknown,type='text'){const options=typeof value==='object'?value as Options:{};return (type==='success'?showSuccessToast:type==='error'?showFailToast:showToast)({message:message(value),duration:options.duration??2500,onClose:options.onClose})}
export const ElMessage=Object.assign((value:unknown)=>toast(value),{success:(value:unknown)=>toast(value,'success'),error:(value:unknown)=>toast(value,'error'),warning:(value:unknown)=>toast(value),info:(value:unknown)=>toast(value),closeAll:closeToast})
function dialogOptions(content:string,title:string,options:Options={}){return {title,message:content,confirmButtonText:options.confirmButtonText||'确认',cancelButtonText:options.cancelButtonText||'取消',closeOnClickOverlay:!!options.closeOnClickModal,...(options.showCancelButton!=null?{showCancelButton:options.showCancelButton}:{}),className:'mobile-confirm-dialog'}}
export const ElMessageBox={
  confirm:(content:string,title='确认',options:Options={})=>showConfirmDialog(dialogOptions(content,title,options)),
  alert:(content:string,title='提示',options:Options={})=>showDialog(dialogOptions(content,title,options)),
  async prompt(content:string,title='请输入',options:Options={}){
    const value=ref(String(options.inputValue??'')),error=ref('')
    await showConfirmDialog({...dialogOptions(content,title,options),message:()=>h('div',{class:'mobile-prompt-content'},[h('p',null,content),h(Field,{modelValue:value.value,'onUpdate:modelValue':(next:string)=>{value.value=next;error.value=''},type:options.inputType==='textarea'?'textarea':'text',placeholder:options.inputPlaceholder,autosize:options.inputType==='textarea',errorMessage:error.value,'aria-label':title})]),beforeClose:async(action)=>{
      if(action!=='confirm')return true
      const valid=options.inputValidator?await options.inputValidator(value.value):options.inputPattern?!options.inputPattern.test(value.value)?options.inputErrorMessage||'输入格式不正确':true:true
      if(valid!==true&&valid!==undefined){error.value=typeof valid==='string'?valid:options.inputErrorMessage||'请检查输入内容';return false}
      return true
    }})
    return {value:value.value,action:'confirm'}
  }
}
