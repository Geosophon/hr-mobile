<script setup lang="ts">
import {ref,watch,onBeforeUnmount} from 'vue';import Pdf from './Pdf.vue';import Selector from '../ui/Selector.vue'
import {prepareResumeDownload,saveResumeDownload} from '../domain/resumeDownload'
const props=defineProps<{files:any[];loadFile:(file:any,signal:AbortSignal)=>Promise<any>}>(),page=ref(0),url=ref(''),name=ref(''),kind=ref(''),error=ref(''),busy=ref(false),resolvedFiles=ref<any[]>([]),downloading=ref(false),downloadError=ref('')
let controller:AbortController|undefined,downloadController:AbortController|undefined,sequence=0
async function load(){
 const token=++sequence;controller?.abort();const request=new AbortController();controller=request
 if(url.value)URL.revokeObjectURL(url.value);url.value='';error.value=''
 const file=resolvedFiles.value[page.value];if(!file){busy.value=false;return}busy.value=true
 try{
  const result=await props.loadFile(file,request.signal);if(token!==sequence)return
  if(result.blob.type.includes('json'))throw new Error(JSON.parse(await result.blob.text()).msg||'文件读取失败')
  if(token!==sequence)return
  if(props.files.length===1&&result.files?.[0]?.assetId===props.files[0]?.assetId)resolvedFiles.value=result.files
  url.value=URL.createObjectURL(result.blob);name.value=result.fileName||file.fileName;kind.value=result.blob.type.startsWith('image/')?'image':result.blob.type.includes('pdf')||/\.pdf$/i.test(name.value)?'pdf':'other'
 }catch(e){if(token===sequence&&!request.signal.aborted)error.value=e instanceof Error?e.message:'文件读取失败'}finally{if(token===sequence)busy.value=false}
}
async function download(){
 if(downloading.value||!resolvedFiles.value.length)return
 const request=new AbortController();downloadController=request;downloading.value=true;downloadError.value=''
 try{const file=await prepareResumeDownload(resolvedFiles.value,props.loadFile,request.signal);if(!request.signal.aborted)saveResumeDownload(file)}
 catch(e){if(!request.signal.aborted)downloadError.value=e instanceof Error?e.message:'下载失败，请重试'}finally{downloading.value=false}
}
watch(()=>JSON.stringify(props.files),()=>{downloadController?.abort();downloadError.value='';resolvedFiles.value=[...props.files];if(page.value!==0)page.value=0;else void load()},{immediate:true});watch(page,load)
onBeforeUnmount(()=>{sequence++;controller?.abort();downloadController?.abort();if(url.value)URL.revokeObjectURL(url.value)})
</script><template><section class="n-file-preview"><Selector v-if="resolvedFiles.length>1" v-model="page" label="原文件" :options="resolvedFiles.map((file,i)=>({value:i,label:file.fileName||'第 '+(i+1)+' 页'}))"/><van-loading v-if="busy"/><van-notice-bar v-if="error" :text="error" wrapable/><van-button v-if="error" class="n-link" @click="load">重新读取</van-button><van-notice-bar v-if="downloadError" :text="downloadError" wrapable/><template v-if="url"><Pdf v-if="kind==='pdf'" :key="url" :url="url" :label="name"/><van-image v-else-if="kind==='image'" :src="url" fit="contain" width="100%"/><p v-else class="n-muted">请下载此格式的文件查看内容。</p></template><van-button v-if="resolvedFiles.length" class="n-file-download" :loading="downloading" :disabled="downloading||busy" @click="download"><van-icon name="down"/> {{resolvedFiles.length>1?'下载全部原文件':'下载原文件'}}</van-button></section></template>
