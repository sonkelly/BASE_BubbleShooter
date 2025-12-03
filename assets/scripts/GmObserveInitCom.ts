import { GmBinder } from "./GmBinder";
const { ccclass, property, executeInEditMode, inspector, menu } = cc._decorator;

@ccclass("GmObserveInitData")
class GmObserveInitData {
    @property()
    com_uuid: string = "";

    @property()
    com_index: number = 0;

    @property()
    key: string = "";

    @property()
    val: string = "";

    @property()
    explain: string = "";

    @property()
    type: string = "string";
}

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/observe/com_observeinit.js')
@executeInEditMode
@menu('Gm/Binder/GmObserveInitCom')
export class GmObserveInitCom extends cc.Component {
    @property({ type: [GmObserveInitData] })
    observeInitDataList: GmObserveInitData[] = [];

    onLoad() {
        for (const data of this.observeInitDataList) {
            if (data.key !== "") {
                GmBinder.createBinder(data.key, data.val, null, null, data.type);
            }
        }
    }

    start() {}

    addObserveData() {
        const data = new GmObserveInitData();
        data.com_uuid = this.uuid;
        data.com_index = this.observeInitDataList.length;
        this.observeInitDataList.push(data);
    }

    removeObserveByIndex(index: number) {
        this.observeInitDataList.splice(index, 1);
        this.flushObserveIndex();
    }

    flushObserveIndex() {
        for (let i = 0; i < this.observeInitDataList.length; i++) {
            this.observeInitDataList[i].com_index = i;
        }
    }

    setkeyStrByIndex(index: number, key: string) {
        this.observeInitDataList[index].key = key;
    }

    setExplainStrByIndex(index: number, explain: string) {
        this.observeInitDataList[index].explain = explain;
    }

    setTypeStrByIndex(index: number, type: string) {
        this.observeInitDataList[index].type = type;
    }

    setValStrByIndex(index: number, val: string) {
        this.observeInitDataList[index].val = val;
    }
}