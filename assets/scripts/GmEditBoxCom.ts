import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";

const { ccclass, property, inspector, menu } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_editbox.js')
@menu('Gm/Binder/EditBoxBind')
export class GmEditBoxCom extends GmBaseCom {
    @property
    public comval_val: string = "gm_val";

    @property
    public templatestr: string = "";

    public onLoad(): void {
        this.com_type = "cc.EditBox";
        this.node_event = "text-changed";
        this.modifycontrol_enable = true;
        this.syntaxData.returntype_val = "number";
        this.msyntaxData.returntype_val = "void";
        super.onLoad();
    }

    public comListenerFunc(e: any, i: any, o: any, n: number): void {
        super.comListenerFunc(e, i, o, n);
        
        const a = new Map();
        a.set(this.compare_index, n);
        a.set(this.compare_len, this.coms.length);
        
        if (this.more_enable) {
            const s = this.coms[n];
            if (s) {
                s.string = GmBinderTool.format(this.templatestr, e, o, a);
            }
        } else {
            if (this.com) {
                this.com.string = GmBinderTool.format(this.templatestr, e, o, a);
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
                i.set(this.comval_val, o.string);
                GmBinderTool.syntax(o, this.msyntaxData.syntax_prop_str, undefined, this.msyntaxData.returntype_val, i);
            }
        } else {
            if (this.com) {
                i.set(this.comval_val, this.com.string);
                GmBinderTool.syntax(this.com, this.msyntaxData.syntax_prop_str, undefined, this.msyntaxData.returntype_val, i);
            }
        }
    }

    public setTemplateStr(t: string): void {
        this.templatestr = t;
    }
}