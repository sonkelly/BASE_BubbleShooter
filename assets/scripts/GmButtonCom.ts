import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";
const { ccclass, executeInEditMode, inspector, requireComponent, menu, disallowMultiple, property } = cc._decorator;

@ccclass
@executeInEditMode
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_button.js')
@menu('Gm/Binder/ButtonBind')
@requireComponent(cc.Button)
@disallowMultiple
export class GmButtonCom extends GmBaseCom {
    
    protected onLoad(): void {
        this.com_type = "cc.Button";
        this.node_event = "click";
        super.onLoad();
    }

    protected comListenerFunc(e: any, i: any, o: any, n: any): void {
        super.comListenerFunc(e, i, o, n);
    }

    protected eventCallBack(e: cc.Event): void {
        super.eventCallBack(e);
        
        if (this.modifycontrol_enable) {
            const i = new Map();
            i.set(this.compare_index, e);
            i.set(this.compare_len, this.coms.length);
            GmBinderTool.syntax(
                this.com, 
                this.msyntaxData.syntax_prop_str, 
                undefined, 
                this.msyntaxData.returntype_val, 
                i
            );
        }
    }
}