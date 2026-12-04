<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue';import {useRoute,useRouter} from 'vue-router';import {useMobileMenus} from './menus'
import ScrollTop from './ui/ScrollTop.vue'
const route=useRoute(),router=useRouter(),{task,offers}=useMobileMenus(),content=ref<HTMLElement>()
const scrollTarget=ref<HTMLElement>()
function trackScroll(event:Event){const target=event.target;if(target instanceof HTMLElement&&(target===content.value||target.classList.contains('n-list-scroll')))scrollTarget.value=target}
const roots=['/dashboard','/mobile/menu','/mobile/me']
const tabs=computed(()=>[{path:'/dashboard',title:'工作台',icon:'wap-home-o'},...(task.value?[{path:task.value.path,title:'面试',icon:'calendar-o'}]:[]),{path:'/mobile/menu',title:'主菜单',icon:'apps-o'},...(offers.value?[{path:offers.value.path,title:'Offer',icon:'description'}]:[]),{path:'/mobile/me',title:'我的',icon:'user-o'}])
const active=computed(()=>tabs.value.find(tab=>tab.path===route.path)?.path||'/mobile/menu')
function back(){if(history.state?.back)router.back();else router.replace('/mobile/menu')}
function refresh(){window.dispatchEvent(new Event('hr:refresh-page'))}
watch(()=>route.fullPath,async()=>{await nextTick();content.value?.scrollTo({top:0});scrollTarget.value=content.value?.querySelector<HTMLElement>('.n-list-scroll')||content.value},{immediate:true})
</script>
<template>
 <div class="n-shell">
  <main ref="content" class="n-shell-main" @scroll.capture="trackScroll"><RouterView v-slot="{Component}"><component :is="Component" :key="route.path"/></RouterView></main>
  <ScrollTop :target="scrollTarget"/>
  <footer class="n-shell-footer">
   <div class="n-shell-actions" role="group" aria-label="页面操作">
    <button v-if="!roots.includes(route.path)" type="button" aria-label="返回上一页" title="返回上一页" @click="back"><van-icon name="arrow-left"/></button>
    <button type="button" aria-label="刷新当前页面" title="刷新当前页面" @click="refresh"><van-icon name="replay"/></button>
   </div>
   <van-tabbar :model-value="active" :fixed="false" safe-area-inset-bottom aria-label="移动端导航"><van-tabbar-item v-for="tab in tabs" :key="tab.path" :name="tab.path" :icon="tab.icon" @click="router.push(tab.path)">{{tab.title}}</van-tabbar-item></van-tabbar>
  </footer>
 </div>
</template>
