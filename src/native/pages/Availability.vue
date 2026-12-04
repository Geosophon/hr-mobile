<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/interviewers/mine.state.js';import TimeWindows from '../features/TimeWindows.vue'
import InterviewJobs from '../features/InterviewJobs.vue'
import Field from '../ui/Field.vue'
import InterviewRounds from '../features/InterviewRounds.vue'
const vm:any=reactive(useBusinessState())
</script><template><section class="n-padded"><van-notice-bar v-if="vm.error||vm.notice" :text="vm.error||vm.notice" wrapable/><van-loading v-if="vm.busy"/><template v-else-if="vm.form"><InterviewJobs v-model="vm.form.jobIds" :options="vm.form.jobs||[]" :disabled="vm.busy"/><Field v-model="vm.form.weeklyLimit" :field="{model:'weeklyLimit',type:'ZZNumber',attrs:{label:'每周最多面试次数',min:1,max:30}}"/><InterviewRounds v-model:included="vm.form.includedRounds" v-model:excluded="vm.form.excludedRounds"/><TimeWindows :ref="el=>vm.timeRef=el" v-model="vm.form"/><van-button type="primary" block :loading="vm.busy" @click="vm.save">保存面试设置</van-button></template></section></template>
