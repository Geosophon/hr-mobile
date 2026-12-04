<script setup lang="ts">
import {ref,watch} from 'vue';import {getSessionId} from '@skzz/libs-base';import {getBusinessBaseUrl} from '../services';import CallStream from './CallStream.vue'
const props=defineProps<{target:any;title?:string;business?:boolean;defaultOpen?:boolean}>(),open=ref(!!props.defaultOpen)
watch(()=>props.defaultOpen,value=>{if(value)open.value=true})
</script><template><details :open="open" class="n-section" @toggle="open=($event.target as HTMLDetailsElement).open"><summary>{{title||'智能体调用过程与记录'}}</summary><CallStream v-if="open" :url="getBusinessBaseUrl().replace(/\/$/,'')+'/agent-calls/stream'" :headers="{sessionId:getSessionId()||'',applicationId:'hr',clientId:'qw'}" :target="target" :business="business"/></details></template>
