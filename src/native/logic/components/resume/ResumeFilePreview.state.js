// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import axios from "axios";
import { getBusinessBaseUrl } from "@native/services";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = mobileDefaults(__props, { menu: 'applicationList' });
const service = useDataService(props.menu);
const PdfPreview = void 0;
async function loadFile(file, signal) {
    const copy = props.task?.kind === 'evaluationCopy';
    const pool = props.task?.kind === 'resumePool';
    const key = pool ? 'interviewInterest.download' : copy ? 'evaluationCopy.download' : props.offerId ? 'offer.resumeDownload' : props.task ? 'schedule.download' : 'recruitment.download';
    const button = props.offerId || props.task || ['applicationList', 'interviewList'].includes(props.menu) ? 'download' : 'detail';
    const result = await service.button(button).query({ [key]: pool || copy ? { id: props.task.id, assetId: file.assetId } : props.offerId ? { id: props.offerId, assetId: file.assetId } : props.task ? { ...props.task, assetId: file.assetId } : { assetId: file.assetId } });
    const value = dataset(result, key), permit = value?.data ?? value;
    if (signal.aborted)
        throw new DOMException('已取消', 'AbortError');
    const response = await axios.get(getBusinessBaseUrl().replace(/\/$/, '') + permit.path, { headers: { 'X-HR-Asset-Ticket': permit.ticket }, responseType: 'blob', signal });
    return { blob: response.data, fileName: permit.fileName, files: permit.files };
}
return {props,service,PdfPreview,loadFile};
}
