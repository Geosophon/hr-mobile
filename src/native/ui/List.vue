<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useMenuStore } from '@skzz/libs-base'
import { authorizedButton } from '../../control-policy'
import { createListBuffer } from './list-buffer'
import { statusValue } from './detail-presentation'
import { stateLabels } from './labels'
import Form from './Form.vue'
import Action from './Action.vue'
import StatusValue from './StatusValue.vue'
const props=withDefaults(defineProps<{rows?:any[];columns?:any[];condition?:any;filters?:any;count?:number;page?:any;pagination?:any;ops?:any;menuId?:string;loading?:boolean;error?:string;create?:any;titleField?:string;titleAction?:string;format?:(row:any,column:any)=>any;description?:string;busy?:boolean;hideRecords?:boolean;hideSummary?:boolean;emptyDescription?:string}>(),{rows:()=>[],columns:()=>[],condition:()=>({})})
const emit=defineEmits<{'update:condition':[value:any];search:[];reset:[];refresh:[];more:[];create:[];action:[button:any,row:any]}>()
const route=useRoute(),menus=useMenuStore(),refreshing=ref(false),all=ref<any[]>([]),moreRow=ref<any>(),sheet=ref(false)
const filterForm=ref<InstanceType<typeof Form>>()
const menu=computed(()=>props.menuId||String(route.meta.menuId||'')),expanded=ref<Record<string,boolean>>({})
const count=computed(()=>Number(props.count??props.pagination?.count??props.pagination?.total??props.rows.length))
const buffer=createListBuffer()
watch(()=>props.rows,rows=>{all.value=buffer.set(props.page?.page||1,rows);refreshing.value=false},{immediate:true})
watch(()=>props.loading,value=>{if(!value)refreshing.value=false})
const fields=computed(()=>props.columns.filter(column=>column.visible!==false&&column.field&&column.title&&column.title!=='操作'))
const primary=computed(()=>fields.value.find(column=>column.field===props.titleField)||fields.value.find(column=>/^(name|title|candidateName|buttonName|roleName|menuName|subject|code)$/.test(column.field))||fields.value[0])
const secondary=computed(()=>fields.value.filter(column=>column!==primary.value))
function value(row:any,column:any){const result=statusValue(column.field,props.format?props.format(row,column):row[column.field],stateLabels);if(typeof result==='boolean')return /状态|启用/.test(column.title)?result?'启用':'停用':result?'是':'否';return result===undefined||result===null||result===''?'—':typeof result==='object'?Array.isArray(result)?result.map(value=>typeof value==='object'?value.label||value.name||'':value).join('、'):'—':result}
function actions(row:any){return (props.ops?.btns||[]).flatMap((entry:any)=>{let button=authorizedButton(menus.buttons?.[menu.value],entry.btn);if(button&&props.ops?.buttonTransform)button=props.ops.buttonTransform(button,row);return button&&(!props.ops?.filter||props.ops.filter(button,row))?[button]:[]})}
function headingAction(row:any){
 const field=primary.value?.field
 if(!props.titleAction||!field||field!==props.titleField||!row[field])return
 return actions(row).find(button=>button.buttonId===props.titleAction)
}
function showMore(row:any){moreRow.value=row;sheet.value=true}
function dispatch(button:any,row:any){sheet.value=false;emit('action',button,row)}
function refresh(){refreshing.value=true;emit('refresh')}
function externalRefresh(){emit('refresh')}
onMounted(()=>window.addEventListener('hr:refresh-page',externalRefresh))
onBeforeUnmount(()=>window.removeEventListener('hr:refresh-page',externalRefresh))
</script>
<template>
 <section class="n-list-page" :aria-busy="loading||busy">
  <header class="n-list-fixed">
   <Form v-if="filters" ref="filterForm" external-filter-actions :config="filters" :model-value="condition" inline @update:model-value="emit('update:condition',$event)" @change="emit('search')" />
   <div v-if="filters||create" class="n-list-toolbar"><div class="n-list-filter-actions"><van-button v-if="filterForm?.hasMoreFilters" class="n-link n-more-filters" native-type="button" :aria-expanded="filterForm.filtersExpanded" @click="filterForm.toggleFilters()">{{filterForm.filtersExpanded?'收起筛选':'更多筛选'}}<van-icon :name="filterForm.filtersExpanded?'arrow-up':'arrow-down'"/></van-button><van-button v-if="filters" class="n-link" icon="replay" native-type="button" @click="emit('update:condition',{});emit('reset')">重置条件</van-button></div><Action v-if="create" :menu-id="menu" :button="create" primary :disabled="!!error" @action="emit('create')" /></div>
   <slot name="top" />
   <div v-if="!hideSummary" class="n-list-summary"><strong>{{error?'记录未加载':'共 '+count+' 条'}}</strong><slot name="summary" /></div>
   <p v-if="description" class="n-muted n-list-description">{{description}}</p>
   <van-notice-bar v-if="error" :text="error" wrapable><template #right-icon><van-icon name="replay" @click="emit('refresh')" /></template></van-notice-bar>
  </header>
  <div class="n-list-scroll">
   <van-pull-refresh v-model="refreshing" :disabled="loading||hideRecords" @refresh="refresh"><van-list :loading="loading" :finished="hideRecords||all.length>=count" :immediate-check="false" error-text="读取失败，请重试" :error="!!error" @load="emit('more')" @update:error="!$event&&emit('refresh')">
    <van-empty v-if="!hideRecords&&!loading&&!all.length" :description="error?'暂时无法读取记录':emptyDescription||'暂无记录'" />
    <article v-for="(row,index) in (hideRecords?[]:all)" :key="String(row.id??row.roleId??row.menuId??index)" class="n-card">
     <slot name="card" :row="row" :index="index"><header class="n-card-heading"><h2>
      <Action v-if="headingAction(row)" :menu-id="menu" :button="{...headingAction(row),label:value(row,primary)}" class="n-card-title-action" :disabled="busy" @action="dispatch($event,row)" />
      <template v-else>{{primary?value(row,primary):row.name||row.title||row.id||'记录'}}</template>
     </h2><slot name="badge" :row="row" /></header><slot name="lead" :row="row" /><dl v-if="secondary.length" class="n-card-meta"><div v-for="column in (expanded[String(row.id??index)]?secondary:secondary.slice(0,4))" :key="column.field"><dt>{{column.title}}</dt><dd><StatusValue :field="column.field" :value="row[column.field]??value(row,column)" :label="value(row,column)"/></dd></div></dl><van-button v-if="secondary.length>4" class="n-link n-expand" @click="expanded[String(row.id??index)]=!expanded[String(row.id??index)]">{{expanded[String(row.id??index)]?'收起信息':'更多信息'}}<van-icon :name="expanded[String(row.id??index)]?'arrow-up':'arrow-down'" /></van-button></slot>
     <footer class="n-card-actions"><slot name="actions" :row="row"><Action v-for="button in actions(row).slice(0,3)" :key="button.buttonId" :menu-id="menu" :button="button" :busy="busy" @action="dispatch($event,row)" /><van-button v-if="actions(row).length>3" class="n-link" icon="ellipsis" @click="showMore(row)">更多</van-button></slot></footer>
    </article>
    <p v-if="!hideRecords&&!loading&&all.length&&all.length>=count" class="n-list-end">没有更多了</p>
    <slot name="footer" />
   </van-list></van-pull-refresh>
  </div>
  <slot />
  <van-action-sheet v-model:show="sheet" title="更多操作" teleport="body" cancel-text="取消" class="n-actions-sheet"><div v-if="moreRow" class="n-sheet-links"><Action v-for="button in actions(moreRow).slice(3)" :key="button.buttonId" :menu-id="menu" :button="button" @action="dispatch($event,moreRow)" /></div></van-action-sheet>
 </section>
</template>

<style scoped>
.n-card-title-action.n-link {
 height: auto;
 min-height: 0;
 padding: 0;
 font: inherit;
 text-align: left;
 overflow-wrap: anywhere;
}
</style>
