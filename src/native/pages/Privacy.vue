<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/operations/privacy/index.state.js'
import List from '../ui/List.vue';import Dialog from '../ui/Dialog.vue';import Action from '../ui/Action.vue';import Selector from '../ui/Selector.vue';import Record from '../ui/Record.vue'
const vm:any=reactive(useBusinessState())
const columns=[{field:'candidateName',title:'申请人'},{field:'type',title:'申请类型'},{field:'state',title:'处理状态'},{field:'createdAt',title:'申请时间'}]
const format=(row:any,col:any)=>col.field==='type'?vm.types[row.type]||row.type:col.field==='state'?vm.labels[row.state]||row.state:row[col.field]
</script><template><List :rows="vm.records" :columns="columns" :format="format" :loading="vm.busy" :error="vm.error" @refresh="vm.load"><template #actions="{row}"><Action button="respondPrivacy" @action="vm.edit(row)"/></template><Dialog v-model="vm.editor" title="处理资料申请" :busy="vm.busy"><Record :value="vm.selected"/><van-form @submit="vm.save"><Selector v-model="vm.state" label="处理状态" :options="Object.entries(vm.labels).map(([value,label])=>({value,label}))"/><van-field v-model="vm.response" label="答复内容" type="textarea" rows="5" :rules="[{required:true,message:'请填写答复内容'}]"/><van-button type="primary" block native-type="submit" :loading="vm.busy">保存答复</van-button></van-form></Dialog></List></template>
