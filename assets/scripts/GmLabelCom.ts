import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";

const { ccclass, inspector, menu, property } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_label.js')
@menu('Gm/Binder/LabelBind')
export class GmLabelCom extends GmBaseCom {
    @property
    public templatestr: string = "";

    public onLoad(): void {
        this.com_type = "cc.Label";
        this.modifycontrol_enable_show = false;
        super.onLoad();
    }

    public comListenerFunc(e: any, i: any, o: any, n: number): void {
        super.comListenerFunc(e, i, o, n);
        
        const a = new Map();
        a.set(this.compare_index, n);
        a.set(this.compare_len, this.coms.length);
        a.set(this.rtfilter_val, this.filter_val);
        a.set(this.rtlistener_val, o);

        if (this.more_enable) {
            const s = this.coms[n];
            if (s) {
                (s as cc.Label).string = GmBinderTool.format(this.templatestr, e, o, a);
            }
        } else {
            if (this.com) {
                (this.com as cc.Label).string = GmBinderTool.format(this.templatestr, e, o, a);
            }
        }
    }

    public setTemplateStr(t: string): void {
        this.templatestr = t;
    }
}