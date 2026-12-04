// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
function safeUrl(value) {
    if (!value)
        return '';
    try {
        const url = new URL(value);
        return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? value : '';
    }
    catch {
        return '';
    }
}
function escaped(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
const parts = computed(() => {
    const links = [{ url: safeUrl(props.meetingUrl), label: '进入会议', prefix: '(?:会议链接|进入会议)' }, { url: safeUrl(props.taskUrl), label: '查看面试任务', prefix: '(?:登录查看面试任务|查看面试任务)' }].filter(link => link.url);
    let text = props.text || '';
    for (const link of links)
        text = text.replace(new RegExp(`${link.prefix}[：:]\\s*${escaped(link.url)}`, 'g'), () => link.url);
    if (!links.length)
        return [{ text }];
    return text.split(new RegExp(`(${links.map(link => escaped(link.url)).join('|')})`, 'g')).filter(Boolean).map(text => {
        const link = links.find(link => link.url === text);
        return link ? { text: link.label, url: link.url } : { text };
    });
});
async function copy(url) {
    try {
        await navigator.clipboard.writeText(url);
        ElMessage.success('链接已复制');
    }
    catch {
        ElMessage.error('复制失败，请允许浏览器访问剪贴板后重试');
    }
}
return {props,safeUrl,escaped,parts,copy};
}
