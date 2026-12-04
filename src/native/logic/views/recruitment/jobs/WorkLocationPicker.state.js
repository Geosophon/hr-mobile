// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const index = computed(() => new Map(props.regions.map(r => [r.code, r])));
const groups = computed(() => {
    try {
        const value = JSON.parse(props.modelValue || '[]');
        return Array.isArray(value) ? value : [];
    }
    catch {
        return [];
    }
});
const options = computed(() => {
    const children = new Map();
    for (const region of props.regions)
        children.set(region.parentCode, [...(children.get(region.parentCode) || []), region]);
    return props.regions.filter(r => r.level === '1').map(province => ({
        value: province.code, label: province.name,
        children: (children.get(province.code) || []).map(city => ({
            value: city.code, label: ['市辖区', '县'].includes(city.name) ? province.name : city.name,
            children: (children.get(city.code) || []).map(county => ({ value: county.code, label: county.name })),
        })),
    }));
});
const selectedPaths = computed(() => groups.value.flatMap(group => group.cityCodes.flatMap(city => {
    const counties = group.countyCodes.filter(code => index.value.get(code)?.parentCode === city);
    return counties.length ? counties.map(code => [group.provinceCode, city, code]) : [[group.provinceCode, city]];
})));
const cascaderProps = { multiple: true, checkStrictly: true, emitPath: true, expandTrigger: 'click' };
const inputPaths = ref([]);
let isOpen = false;
watch(selectedPaths, value => {
    if (!isOpen)
        inputPaths.value = value;
}, { immediate: true });
function visibleChanged(open) {
    isOpen = open;
    if (!open)
        inputPaths.value = selectedPaths.value;
}
function changed(raw) {
    const paths = (Array.isArray(raw) ? raw : []).filter(Array.isArray).map(path => path.map(String));
    const previous = new Set(inputPaths.value.map(path => path.join('/')));
    inputPaths.value = paths;
    const expanded = paths.flatMap(path => path.length === 1
        ? props.regions.filter(r => r.level === '2' && r.parentCode === path[0]).map(r => [path[0], r.code])
        : [path]);
    const selected = new Map();
    const names = [];
    const provinces = [...new Set(expanded.map(path => path[0]))];
    for (const provinceCode of provinces) {
        const province = index.value.get(provinceCode);
        if (!province)
            continue;
        const group = { provinceCode, cityCodes: [], countyCodes: [] };
        for (const cityCode of [...new Set(expanded.filter(p => p[0] === provinceCode).map(p => p[1]))]) {
            const city = index.value.get(cityCode);
            if (!city || city.parentCode !== provinceCode)
                continue;
            const wholeCity = expanded.some(p => p.length === 2 && p[1] === cityCode);
            const counties = [...new Set(expanded.filter(p => p.length === 3 && p[1] === cityCode).map(p => p[2]))]
                .filter(code => index.value.get(code)?.parentCode === cityCode);
            const newCity = !previous.has([provinceCode, cityCode].join('/'));
            // Checking a county narrows an existing whole-city selection; checking the city covers all counties.
            const chosen = wholeCity && newCity ? [] : counties;
            group.cityCodes.push(cityCode);
            group.countyCodes.push(...chosen);
            const title = ['市辖区', '县'].includes(city.name) ? province.name : province.name + ' / ' + city.name;
            names.push(title + (chosen.length ? ' / ' + chosen.map(code => index.value.get(code).name).join('、') : ''));
        }
        if (group.cityCodes.length)
            selected.set(provinceCode, group);
    }
    emit('update:modelValue', JSON.stringify([...selected.values()]));
    emit('update:location', names.join('；'));
}
return {props,emit,index,groups,options,selectedPaths,cascaderProps,inputPaths,isOpen,visibleChanged,changed};
}
