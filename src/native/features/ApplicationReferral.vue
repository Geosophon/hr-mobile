<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {showFailToast,showSuccessToast} from 'vant'
import {useDataService} from '../services/client'
import Action from '../ui/Action.vue'
const props=defineProps<{record:any;menu:string}>()
const emit=defineEmits<{changed:[]}>()
const service=useDataService(props.menu)
const editing=ref(false),busy=ref(false),isReferral=ref(false),referrerName=ref('')
const history=computed(()=>(props.record.events||[]).filter((event:any)=>event.eventType==='referral_updated').slice().reverse())
watch(()=>[props.record.id,props.record.revision],()=>{editing.value=false})
function edit(){isReferral.value=props.record.snapshot?.isReferral===true;referrerName.value=props.record.snapshot?.referrerName||'';editing.value=true}
async function save(){
  if(busy.value||!props.record.canEditReferral)return
  if(isReferral.value&&!referrerName.value.trim()){showFailToast('请填写推荐人姓名');return}
  busy.value=true
  try{
    await service.button('audit').exec({'recruitment.saveReferral':{id:props.record.id,expectedRevision:props.record.revision,isReferral:isReferral.value,referrerName:isReferral.value?referrerName.value.trim():''}})
    editing.value=false;showSuccessToast('内推信息已保存');emit('changed')
  }catch(e:unknown){showFailToast(e instanceof Error?e.message:'保存失败，请刷新详情后重试')}
  finally{busy.value=false}
}
function stamp(value:any){if(!value)return '';const raw=String(value).replace(' ','T'),date=new Date(/[zZ]|[+-]\d\d:\d\d$/.test(raw)?raw:raw+'Z');return Number.isNaN(date.getTime())?String(value):new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(date)}
</script>
<template>
  <section class="n-section application-referral" aria-label="内推信息">
    <h3>内推信息</h3>
    <template v-if="!editing">
      <p>是否内推：{{record.snapshot?.isReferral===undefined?'未填写':record.snapshot.isReferral?'是':'否'}}</p>
      <p v-if="record.snapshot?.isReferral">推荐人：{{record.snapshot.referrerName||'未填写'}}</p>
      <Action v-if="record.canEditReferral" :menu-id="menu" :button="{buttonId:'audit',label:'修改内推信息'}" @action="edit"/>
    </template>
    <van-form v-else @submit="save">
      <van-field label="是否内推"><template #input><van-switch v-model="isReferral" aria-label="是否内推" :disabled="busy" size="22" @change="referrerName=''"/></template></van-field>
      <van-field v-if="isReferral" v-model="referrerName" label="推荐人" aria-label="推荐人" placeholder="请输入推荐人姓名" maxlength="80" required clearable :disabled="busy"/>
      <div class="n-card-actions"><van-button native-type="button" :disabled="busy" @click="editing=false">取消</van-button><van-button type="primary" native-type="submit" :loading="busy">保存内推信息</van-button></div>
    </van-form>
    <details v-if="history.length"><summary>内推修改记录（{{history.length}}）</summary><article v-for="event in history" :key="event.id"><p>{{event.reason}}</p><small>{{event.founderName}} · {{stamp(event.foundTime)}}</small></article></details>
  </section>
</template>
<style scoped>.application-referral{overflow-wrap:anywhere}.application-referral .n-card-actions{margin-top:12px}.application-referral details{margin-top:12px}.application-referral article{border-top:1px solid var(--van-border-color);padding:8px 0}.application-referral small{color:var(--van-text-color-2)}</style>
