<script setup lang="ts">
import {computed,reactive,ref} from 'vue'
import {useMenuStore} from '@skzz/libs-base'
import {useBusinessState} from '../logic/views/settings/mail-connections/index.state.js'
import {captureLabels,mailTime} from '../logic/views/recruitment/mail-capture/mailCapture'
import {authorizedButton} from '../../control-policy'
import List from '../ui/List.vue';import Dialog from '../ui/Dialog.vue';import Form from '../ui/Form.vue';import Action from '../ui/Action.vue'
const vm:any=reactive(useBusinessState()),folders=ref(false),menus=useMenuStore()
const canSave=computed(()=>!!authorizedButton(menus.buttons?.mailConnectionList,{buttonId:'save'}))
const locked=computed(()=>vm.saving||!!vm.form.enabled||!canSave.value)
async function load(reset=false){if(reset)vm.page.page=1;await vm.load()}
async function more(){vm.page.page++;await vm.load();if(vm.error)vm.page.page--}
async function action(button:any,row:any){if(['modify','detail'].includes(button.buttonId))return vm.edit(row);const success=await vm.action(button.buttonId,row);if(success&&button.buttonId==='folders')folders.value=true}
function format(row:any,column:any){const value=row[column.field];return column.field==='health'?(captureLabels[value]||'状态待确认'):column.field==='lastSyncAt'?mailTime(value):value}
</script>
<template>
 <List v-model:condition="vm.condition" :rows="vm.data.datas" :columns="vm.data.columns" :filters="vm.conditionFC" :page="vm.page" :pagination="vm.data.pageInfo" :create="{buttonId:'save',label:'新增采集邮箱'}" :format="format" :loading="vm.busy" :error="vm.error" empty-description="尚未配置采集邮箱" description="添加采集邮箱后，请先测试连接，再启用采集。保存和修改配置前需停用连接。" @search="load(true)" @reset="load(true)" @refresh="load(true)" @more="more" @create="vm.edit()">
  <template #top><p v-if="!vm.busy&&!vm.error&&!canSave" class="n-muted" role="status">当前账号没有新增或保存邮箱配置的权限。</p></template>
  <template #actions="{row}">
   <Action :button="{buttonId:'detail',label:'编辑配置'}" :busy="vm.busy" @action="action($event,row)"/>
   <Action :button="{buttonId:'test',label:'测试连接'}" :busy="vm.busy" @action="action($event,row)"/>
   <Action :button="{buttonId:row.enabled?'disable':'enable',label:row.enabled?'停用':'启用'}" :busy="vm.busy" @action="action($event,row)"/>
   <Action v-if="row.enabled" :button="{buttonId:'sync',label:'立即同步'}" :busy="vm.busy" @action="action($event,row)"/>
   <Action v-else :button="{buttonId:'resync',label:'重建起点'}" :busy="vm.busy" @action="action($event,row)"/>
  </template>
  <Dialog v-model="vm.editor" :title="vm.form.id?'编辑采集邮箱':'新增采集邮箱'" :busy="vm.saving">
   <van-notice-bar v-if="vm.options.captureEnabled===false" text="服务端采集总开关尚未开启，可先保存并测试配置。" wrapable/>
   <van-notice-bar v-if="vm.form.enabled" text="连接正在启用中，请先返回列表停用连接，再修改配置。" wrapable/>
   <Form :ref="el=>vm.formRef=el" v-model="vm.form" :config="vm.editorFC" :rules="vm.data.ruleConfig||vm.data.rules" :disabled="locked" :show-actions="false"/>
   <p v-if="vm.form.id" class="n-muted">授权凭据留空表示保留已保存的值；更换邮箱账号或服务器后需重新填写。</p>
   <section v-if="vm.form.id" class="n-section"><h3>邮箱文件夹</h3><p class="n-muted">使用已保存账号读取文件夹，不采集邮件内容。</p><Action :button="{buttonId:'folders',label:'读取已保存账号的文件夹'}" :busy="vm.busy" @action="action($event,vm.form)"/></section>
   <section class="n-section"><h3>采集规则</h3><van-field v-model="vm.jobWords" label="职位关键词" type="textarea" placeholder="每行一个关键词" rows="4" :disabled="locked"/><van-field v-model="vm.excludePhrases" label="排除短语" type="textarea" placeholder="每行一个短语" rows="4" :disabled="locked"/></section>
   <template #footer><Action :button="{buttonId:'save',label:'保存配置'}" primary :busy="vm.saving" :disabled="locked" @action="vm.save"/></template>
  </Dialog>
  <Dialog v-model="folders" title="采集文件夹"><van-cell v-for="folder in vm.folders" :key="folder" :title="folder" :is-link="!locked" :clickable="!locked" @click="!locked&&(vm.form.folder=folder,folders=false)"/><van-empty v-if="!vm.folders.length" description="未读取到文件夹"/></Dialog>
 </List>
</template>
