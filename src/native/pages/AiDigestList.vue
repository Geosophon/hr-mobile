<script setup lang="ts">
import {computed,reactive,ref} from 'vue'
import {useRouter} from 'vue-router'
import {Constant,dataset,resolveDataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
import {FormConfig} from '../logic/framework'
import {useAiDigest,digestLabels,digestTime} from '../domain/aiDigest'
import List from '../ui/List.vue'
import Dialog from '../ui/Dialog.vue'
import Calls from '../features/Calls.vue'
import Action from '../ui/Action.vue'
const service=useDataService('aiDigestList'),router=useRouter(),keyword=ref('')
const vm=reactive(useAiDigest(async(action,input)=>{const button=action==='list'?'search':action,key='aiDigest.'+action;if(action==='list')input={...input,requireConfig:input.requireConfig?Constant.RequireAllConfig:Constant.RequireDataConfig};const response=await service.button(button).query({[key]:input});if(action==='list')return resolveDataset(response,key);const result:any=dataset(response,key);return result?.data??result}))
const filters=computed(()=>FormConfig.fromRows(vm.data.conditionFormConfig||[]))
function display(row:any,column:any){const value=row[column.field];return column.field==='foundTime'?digestTime(value):digestLabels[value]||value}
</script>
<template>
  <List menu-id="aiDigestList" title-field="title" :create="{buttonId:'settings',label:'设置'}" @create="vm.openSettings" v-model:condition="vm.condition" :rows="vm.rows" :columns="vm.data.columns||[]" :filters="filters" :page="vm.page" :pagination="vm.data.pageInfo" :format="display" :loading="vm.busy" :error="vm.error" description="每日精选 AI 前沿资讯，北京时间 09:00 发送。" @search="vm.load(true)" @reset="vm.reset" @refresh="vm.load(true)" @more="vm.more">
    <template #summary><span class="n-muted">自动刷新</span><van-switch v-model="vm.autoRefresh" size="18" aria-label="列表自动刷新"/></template>
    <template #actions="{row}"><Action menu-id="aiDigestList" :button="{buttonId:'detail',label:'查看详情'}" @action="router.push('/ai-digests/'+row.id)"/></template>
    <Dialog v-model="vm.settingsOpen" title="AI前沿快递设置" :busy="vm.settingsBusy">
      <van-notice-bar v-if="vm.settingsError" :text="vm.settingsError" wrapable/>
      <van-notice-bar v-if="vm.message" :text="vm.message" wrapable/>
      <van-loading v-if="vm.settingsBusy&&!vm.settingsLoaded"/>
      <template v-if="vm.settingsLoaded">
        <van-notice-bar v-if="!vm.form.enabled||!vm.form.agentReady" text="采集前请启用快递功能并发布资讯智能体。" wrapable/>
        <van-notice-bar v-if="!vm.form.wecomEnabled" text="采集与总结可独立进行，发送前需启用企微 API。" wrapable/>
        <section v-for="category in vm.form.categories" :key="category.code" class="n-section digest-category"><header><h3>{{category.name}}</h3><van-stepper v-model="category.count" :min="0" :max="20" integer :disabled="vm.settingsBusy" :aria-label="category.name+'数量'"/></header><van-field v-model="category.prompt" label="提示词" type="textarea" rows="3" maxlength="4000" show-word-limit :disabled="vm.settingsBusy"/></section>
        <p class="n-muted">每期目标 {{vm.quantity}} 条，0 条分类跳过，最多 30 条。</p>
        <section class="n-section"><h3>接收人</h3><p class="n-muted">已选 {{vm.form.recipientIds.length}} 人，最多20人</p><van-tag v-for="person in vm.people.filter(p=>vm.form.recipientIds.includes(p.value))" :key="person.value" class="digest-person" closeable :show="true" @close="!vm.settingsBusy&&(vm.form.recipientIds=vm.form.recipientIds.filter((id:string)=>id!==person.value))">{{person.label}}</van-tag><van-search v-model="keyword" placeholder="搜索内部员工" :disabled="vm.settingsBusy" @search="vm.searchPeople(keyword)" @clear="vm.searchPeople('')"/><van-loading v-if="vm.peopleBusy"/><van-checkbox-group v-model="vm.form.recipientIds" :max="20" :disabled="vm.settingsBusy"><van-cell-group><van-cell v-for="person in vm.people" :key="person.value" :title="person.label"><template #right-icon><van-checkbox :name="person.value"/></template></van-cell></van-cell-group></van-checkbox-group></section>
        <p class="n-muted">保存后用于每日定时发送。请先采集并总结，核对内容后发送。修改数量或提示词后需重新采集。</p>
      </template>
      <section v-if="vm.draft" class="n-section">
        <h3>{{digestLabels[vm.draft.state]||vm.draft.state}} · {{vm.draft.itemCount||0}} / {{vm.draft.targetCount||vm.quantity}} 条</h3>
        <van-notice-bar v-if="vm.progressError||vm.draft.errorMessage" :text="vm.progressError||vm.draft.errorMessage" wrapable/>
        <van-notice-bar v-if="vm.draft.degradation" :text="vm.draft.degradation" wrapable/>
        <Calls v-if="vm.settingsOpen" :key="vm.draft.id" :target="{scope:'ai_digest',id:vm.draft.id}" title="实时采集与总结过程" default-open business/>
        <article v-for="(item,index) in vm.draft.items||[]" :key="item.candidateId" class="n-card"><h4>{{Number(index)+1}}. {{item.title}}</h4><p>{{item.summary}}</p><p>{{item.analysis}}</p><a :href="item.sourceUrl" target="_blank" rel="noopener noreferrer">{{item.sourceName}}</a></article>
      </section>
      <template #footer><Action menu-id="aiDigestList" :button="{buttonId:'saveSettings',label:'保存设置'}" :disabled="!vm.settingsLoaded" :busy="vm.settingsBusy" @action="vm.save"/><Action menu-id="aiDigestList" :button="{buttonId:'collect',label:vm.collecting?'采集总结中…':'采集并总结'}" :disabled="!vm.settingsLoaded||vm.collecting" :busy="vm.settingsBusy" @action="vm.collect"/><Action menu-id="aiDigestList" :button="{buttonId:'sendNow',label:'发送'}" primary :disabled="!vm.canSend" :busy="vm.settingsBusy" @action="vm.send"/></template>
    </Dialog>
  </List>
</template>
<style scoped>.digest-category header{display:flex;align-items:center;justify-content:space-between;gap:12px}.digest-category h3{font-size:15px}.digest-person{margin:4px}</style>
