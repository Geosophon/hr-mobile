// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';

export function useBusinessState(__props={},__emit=()=>{}) {
__props;
function stamp(value) {
    if (!value)
        return '保存时间未知';
    const date = new Date(String(value));
    return isNaN(date.getTime()) ? '保存时间未知' : date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
}
export {};
return {stamp};
}
