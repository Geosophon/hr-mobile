<script setup lang="ts">
import {reactive} from 'vue'
import {useBusinessState} from '../logic/views/interviewers/index.state.js'
import List from '../ui/List.vue';import Form from '../ui/Form.vue';import Field from '../ui/Field.vue';import Dialog from '../ui/Dialog.vue';import TimeWindows from '../features/TimeWindows.vue'
import InterviewJobs from '../features/InterviewJobs.vue'
import InterviewRounds from '../features/InterviewRounds.vue'
const vm:any=reactive(useBusinessState())
async function more(){vm.page.page++;await vm.load();if(vm.error)vm.page.page--}
</script><template><List v-model:condition="vm.condition" :rows="vm.data.datas" :columns="vm.data.columns" :filters="vm.conditionFC" :page="vm.page" :pagination="vm.data.pageInfo" :ops="vm.operations" :loading="vm.busy" :error="vm.error" @search="vm.load(true)" @reset="vm.reset" @refresh="vm.load(true)" @more="more" @action="vm.action"><Dialog v-model="vm.editor" title="编辑面试官" :busy="vm.busy"><Form :ref="el=>vm.formRef=el" v-model="vm.form" :config="vm.editorFC" :rules="vm.data.ruleConfig||vm.data.rules" :show-actions="false"><template #jobIds><InterviewJobs v-model="vm.form.jobIds" :options="vm.options.jobs||[]" :disabled="vm.busy"/></template></Form><InterviewRounds v-model:included="vm.form.includedRounds" v-model:excluded="vm.form.excludedRounds"/><TimeWindows :ref="el=>vm.timeRef=el" v-model="vm.form"/><template #footer><van-button type="primary" :loading="vm.busy" @click="vm.save">保存设置</van-button></template></Dialog></List></template>
