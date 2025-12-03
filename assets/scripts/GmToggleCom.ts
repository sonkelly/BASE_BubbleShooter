import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";

const { ccclass, property, executeInEditMode, inspector, requireComponent, menu, disallowMultiple } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_toggle.js')
@menu('Gm/Binder/ToggleBind')
export class GmToggleCom extends GmBaseCom {
    @property
    public comval_val: string = "gm_val";

    public onLoad(): void {
        this.com_type = "cc.Toggle";
        this.node_event = "toggle";
        super.onLoad();
    }

    public comListenerFunc(e: any, i: any, o: boolean, n: number): void {
        super.comListenerFunc(e, i, o, n);
        
        const a = new Map();
        a.set(this.compare_index, n);
        a.set(this.compare_len, this.coms.length);
        
        if (this.more_enable) {
            const r = this.coms[n];
            if (r) {
                r.isChecked = o;
            }
        } else {
            if (this.com) {
                this.com.isChecked = o;
            }
        }
    }

    public eventCallBack(e: any): void {
        super.eventCallBack(e);
        
        const i = new Map();
        i.set(this.compare_index, e);
        i.set(this.compare_len, this.coms.length);
        i.set(this.comval_val, 0);
        
        if (this.more_enable) {
            const o = this.coms[e];
            if (o) {
                i.set(this.comval_val, o.isChecked);
                GmBinderTool.syntax(o, this.msyntaxData.syntax_prop_str, undefined, this.msyntaxData.returntype_val, i);
            }
        } else {
            if (this.com) {
                i.set(this.comval_val, this.com.isChecked);
                GmBinderTool.syntax(this.com, this.msyntaxData.syntax_prop_str, undefined, this.msyntaxData.returntype_val, i);
            }
        }
    }
}