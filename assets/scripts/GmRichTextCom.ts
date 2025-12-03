import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";

const { ccclass, property, inspector, menu } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_richtext.js')
@menu('Gm/Binder/RichTextBind')
export class GmRichTextCom extends GmBaseCom {
    @property
    templatestr: string = "";

    public onLoad(): void {
        this.com_type = "cc.RichText";
        this.modifycontrol_enable_show = false;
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

    public setTemplateStr(t: string): void {
        this.templatestr = t;
    }
}