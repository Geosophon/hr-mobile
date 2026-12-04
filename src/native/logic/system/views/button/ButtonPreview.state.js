// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {useMessage} from '@native/services/client';
import { ref, watchEffect } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const message = useMessage();
const button = ref({});
const style = ref('');
const convert = (btn) => {
    button.value = {
        label: btn.label ? btn.label : btn.buttonLabel,
        icon: btn.icon ? btn.icon : btn.buttonIcon,
        color: btn.color ? btn.color : btn.buttonColor,
        bgColor: btn.bgColor ? btn.bgColor : btn.buttonBgColor,
        iconRight: btn.iconRight ? btn.iconRight : btn.buttonIconRight,
        type: btn.type ? btn.type : btn.buttonType,
        plain: btn.plain ? btn.plain : btn.buttonPlain,
        round: btn.round ? btn.round : btn.buttonRound,
        size: btn.size ? btn.size : btn.buttonSize,
        circle: btn.circle ? btn.circle : btn.buttonCircle,
        text: btn.text ? btn.text : btn.buttonText,
        link: btn.link ? btn.link : btn.buttonLink,
        style: btn.style ? btn.style : btn.buttonStyle,
        event: btn.event ? btn.event : btn.buttonEvent,
        isInfo: btn.isInfo ? btn.isInfo : btn.buttonIsInfo,
        info: btn.info ? btn.info : btn.buttonInfo,
        infoTitle: btn.infoTitle ? btn.infoTitle : btn.buttonInfoTitle,
    };
};
watchEffect(() => {
    convert(props.form);
    const arr = [button.value.style];
    if (button.value.color) {
        arr.push('color:' + button.value.color);
    }
    if (button.value.bgColor) {
        arr.push('background-color:' + button.value.bgColor);
    }
    style.value = arr.join(';');
});
const previewClick = async () => {
    if (!button.value.isInfo) {
        message.alert('事件: ' + button.value.event);
        return;
    }
    await message.confirm(button.value.info, button.value.infoTitle);
    message.alert('事件: ' + button.value.event);
};
return {props,message,button,style,convert,previewClick};
}
