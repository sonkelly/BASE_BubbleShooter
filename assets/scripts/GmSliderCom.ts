import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";

const { ccclass, property, executeInEditMode, inspector, requireComponent, menu, disallowMultiple } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_slider.js')
@menu('Gm/Binder/SliderBind')
export class GmSliderCom extends GmBaseCom {
    @property
    public comval_val: string = "gm_val";

    @property
    public min_num: number = 0;

    @property
    public max_num: number = 1;

    @property
    public fixed_num: number = 2;

    public onLoad(): void {
        this.com_type = "cc.Slider";
        this.node_event = "slide";
        super.onLoad();
    }

    public comListenerFunc(e: any, i: any, o: any, n: any): void {
        super.comListenerFunc(e, i, o, n);
        
        let a = parseFloat(o);
        a = a < this.min_num ? this.min_num : a;
        a = a > this.max_num ? this.max_num : a;
        
        const normalizedValue = (a - this.min_num) / (this.max_num - this.min_num);
        
        if (this.more_enable) {
            const r = this.coms[n];
            if (r) {
                (r as cc.Slider).progress = normalizedValue;
            }
        } else {
            if (this.com) {
                (this.com as cc.Slider).progress = normalizedValue;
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
                let n = (o as cc.Slider).progress * (this.max_num - this.min_num) + this.min_num;
                n = Number(n.toFixed(this.fixed_num));
                i.set(this.comval_val, n);
                GmBinderTool.syntax(o, this.msyntaxData.syntax_prop_str, undefined, this.msyntaxData.returntype_val, i);
            }
        } else {
            if (this.com) {
                let n = (this.com as cc.Slider).progress * (this.max_num - this.min_num) + this.min_num;
                n = Number(n.toFixed(this.fixed_num));
                i.set(this.comval_val, n);
                GmBinderTool.syntax(this.com, this.msyntaxData.syntax_prop_str, undefined, this.msyntaxData.returntype_val, i);
            }
        }
    }
}