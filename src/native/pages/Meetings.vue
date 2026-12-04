<script setup lang="ts">
import {interviewTime} from '@native/domain/interviewTime'
import {ref,onMounted} from 'vue'
import {dataset,type Row,useMenuStore} from '@skzz/libs-base'
import {useDataService} from '../services/client'
const service=useDataService('meetingList'),menus=useMenuStore(),rows=ref<Row[]>([]),error=ref(''),busy=ref(false),query=ref(''),page=ref(1),total=ref(0)
const names:Record<string,string>={livekit:'系统视频面试',wecom:'企业微信',tencent:'腾讯会议',manual:'手动链接',prepared:'已准备',active:'进行中',ending:'结束中',ended:'已结束',pending:'等待处理',auto_ready:'已准备',manual_ready:'已准备',blocked:'待配置或处理'}
async function load(reset=false){if(reset)page.value=1;busy.value=true;try{const response=await service.button('search').query({'rtcMeeting.search':{query:query.value,page:page.value,pageSize:20}});const value=dataset(response,'rtcMeeting.search') as Row,data=value?.data??value;rows.value=data.rows;total.value=Number(data.total);error.value=''}catch(e){error.value=e instanceof Error?e.message:'列表读取失败'}finally{busy.value=false}}
onMounted(()=>load())
</script><template><main class="n-list"><h2>面试会议</h2><van-search v-model="query" placeholder="候选人或职位" @search="load(true)"/><van-notice-bar v-if="error" :text="error" wrapable/><van-loading v-if="busy"/><section v-for="row in rows" :key="row.id" class="n-section"><h3>{{row.candidateName}} · {{row.jobTitle}}</h3><p>{{interviewTime(row.startAt)}}</p><p>{{names[row.meetingProvider||'manual']}} · {{names[row.rtcState||row.meetingState]||row.meetingState}}</p><router-link v-if="row.meetingProvider==='livekit'&&menus.buttons?.meetingList?.some(b=>b.buttonId==='rtcJoinToken')" :to="'/live-interview/'+row.id+'?menu=meetingList'">面试工作台</router-link><p v-else>从面试安排查看会议详情</p></section><van-pagination v-model="page" :total-items="total" :items-per-page="20" @change="load()"/></main></template>
