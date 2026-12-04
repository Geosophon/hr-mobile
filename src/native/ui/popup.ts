import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { activateDialog, isTopDialog, removeDialog } from '../../dialog-stack'
/** Closing a picker must not also close the editor behind it. */
export function useMobilePopup(open:Ref<boolean>){
  const key={}
  watch(open,value=>{if(value)activateDialog(key);else removeDialog(key)},{immediate:true,flush:'sync'})
  function escape(event:KeyboardEvent){if(event.key==='Escape'&&open.value&&isTopDialog(key)){event.stopImmediatePropagation();open.value=false}}
  onMounted(()=>window.addEventListener('keydown',escape))
  onBeforeUnmount(()=>{removeDialog(key);window.removeEventListener('keydown',escape)})
}
