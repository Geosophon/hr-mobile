// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';

export function useBusinessState(__props={},__emit=()=>{}) {
__props;
function stamp(value) { return new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }); }
export {};
return {stamp};
}
