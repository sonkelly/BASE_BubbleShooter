import { GmBindData } from './GmBindData';
import { GmBinder } from './GmBinder';
import { GmBinderTool } from './GmBinderTool';
import GmObserveData from './GmObserveData';

const { ccclass, property, executeInEditMode, inspector } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/observe/com_binder.js')
@executeInEditMode
export class GmObserveCom extends cc.Component {
    @property({ type: [GmObserveData] })
    public observelist: GmObserveData[] = [];

    @property
    public editor_enable: boolean = false;

    private _binderCallFuncMap: Map<GmBindData, Function> = new Map();
    private _comsListener: Function[] = [];

    public onLoad(): void {}

    public start(): void {
        for (const observeData of this.observelist) {
            if (observeData.key === '') {
                continue;
            }

            const bindData = GmBinder.getBindDataByKey(observeData.key);
            if (!bindData) {
                continue;
            }

            const callback = (value: any) => {
                if (observeData.filter_enable) {
                    GmBindData.notifyEnable = false;
                    value = GmBinderTool.syntax(
                        this.node,
                        observeData.syntaxData.syntax_prop_str,
                        value,
                        observeData.syntaxData.returntype_val
                    );
                }

                for (const listener of this._comsListener) {
                    listener(observeData.key, value);
                }

                if (observeData.notify_enable) {
                    GmBinderTool.executeNodeFunc(observeData.notifyData, [observeData.key, value, this.node]);
                }
            };

            bindData.bindObserveFunc(callback, this);
            this._binderCallFuncMap.set(bindData, callback);
            callback(bindData.val);
        }
    }

    public onDestroy(): void {
        this._binderCallFuncMap.forEach((callback, bindData) => {
            if (bindData) {
                bindData.unBindObserveFunc(callback);
            }
        });
    }

    public registerComListener(listener: Function): void {
        this._comsListener.push(listener);
    }

    public setEditorEnable(enable: boolean): void {
        this.editor_enable = enable;
    }

    public addObserve(): void {
        const observeData = new GmObserveData();
        this.observelist.push(observeData);
    }

    public removeAllObserve(): void {
        this.observelist = [];
    }

    public setFilterEnableByIndex(index: number, enable: boolean): void {
        if (this.observelist[index]) {
            this.observelist[index].filter_enable = enable;
        }
    }

    public setNotifyEnableByIndex(index: number, enable: boolean): void {
        if (this.observelist[index]) {
            this.observelist[index].notify_enable = enable;
        }
    }

    public removeObserveByIndex(index: number): void {
        this.observelist.splice(index, 1);
    }

    public setKeyStrByIndex(index: number, key: string): void {
        if (this.observelist[index]) {
            this.observelist[index].key = key;
        }
    }

    public setNotifyNodeUuidByIndex(index: number, uuid: string): void {
        if (this.observelist[index]) {
            this.observelist[index].notifyData.setNotifyNodeUuid(uuid);
        }
    }

    public setNotifySelectComByIndex(index: number, com: any): void {
        if (this.observelist[index]) {
            this.observelist[index].notifyData.setNotifySelectCom(com);
        }
    }

    public setNotifySelectFuncByIndex(index: number, func: string): void {
        if (this.observelist[index]) {
            this.observelist[index].notifyData.setNotifySelectFunc(func);
        }
    }

    public setNotifyCustomByIndex(index: number, value: any): void {
        if (this.observelist[index]) {
            this.observelist[index].notifyData.custom_val = value;
        }
    }

    public setSyntaxPropStrByIndex(index: number, propStr: string): void {
        if (this.observelist[index]) {
            this.observelist[index].syntaxData.syntax_prop_str = propStr;
        }
    }

    public setReturnTypeStrByIndex(index: number, returnType: string): void {
        if (this.observelist[index]) {
            this.observelist[index].syntaxData.returntype_val = returnType;
        }
    }
}