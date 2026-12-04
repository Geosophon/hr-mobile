import {createApp,defineComponent,h,ref,provide} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHashHistory} from 'vue-router'
import Vant from 'vant'
import 'vant/lib/index.css'
import {useMenuStore} from '@skzz/libs-base'
import {nativeServiceKey} from '../../src/native/services/client'
import Meeting from '../../src/native/features/Meeting.vue'
import {appointment,fixture} from '../../../hr-qw/tools/meeting-copy-demo/fixture'
import '../../src/native/native.css'
const app=createApp(defineComponent({setup(){provide(nativeServiceKey,()=>({button:()=>({query:fixture,exec:fixture})}));const row=ref({...appointment});return()=>h('main',{class:'n-page'},[h('section',{class:'n-section'},[h('h2','会议安排 · 合成验证'),h('p','合成资料，不发送真实消息。')]),h(Meeting,{appointment:row.value,onChanged:()=>row.value={...appointment}})])}}))
app.use(createPinia());app.use(Vant);useMenuStore().setButtons({appointmentList:['detail','meeting','confirmMeetingSend','meetingPreview'].map(buttonId=>({buttonId,label:buttonId}))} as any);app.use(createRouter({history:createWebHashHistory(),routes:[{path:'/:pathMatch(.*)*',component:{render:()=>null}}]}));app.mount('#app')
