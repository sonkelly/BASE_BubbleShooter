import { GmBinderTool } from "./GmBinderTool";
import { GmBaseCom } from "./GmBaseCom";

const { ccclass, property, executeInEditMode, inspector, requireComponent, menu, disallowMultiple } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_pageview.js')
@menu('Gm/Binder/PageViewBind')
export class GmPageViewCom extends GmBaseCom {
    @property
    public comval_val: string = "gm_val";

    public onLoad(): void {
        this.com_type = "cc.PageView";
        this.node_event = "page-turning";
        super.onLoad();
    }

    public comListenerFunc(e: any, i: any, o: number, n: number): void {
        super.comListenerFunc(e, i, o, n);
        
        if (this.more_enable) {
            const component = this.coms[n];
            if (component) {
                component.setCurrentPageIndex(o);
            }
        } else {
            if (this.com) {
                this.com.setCurrentPageIndex(o);
            }
        }
    }

    public eventCallBack(e: number): void {
        super.eventCallBack(e);
        
        const dataMap = new Map();
        dataMap.set(this.compare_index, e);
        dataMap.set(this.compare_len, this.coms.length);
        dataMap.set(this.comval_val, 0);

        if (this.more_enable) {
            const component = this.coms[e];
            if (component) {
                const currentPageIndex = parseInt(component.getCurrentPageIndex().toString());
                dataMap.set(this.comval_val, currentPageIndex);
                GmBinderTool.syntax(
                    component,
                    this.msyntaxData.syntax_prop_str,
                    undefined,
                    this.msyntaxData.returntype_val,
                    dataMap
                );
            }
        } else {
            if (this.com) {
                const currentPageIndex = parseInt(this.com.getCurrentPageIndex().toString());
                dataMap.set(this.comval_val, currentPageIndex);
                GmBinderTool.syntax(
                    this.com,
                    this.msyntaxData.syntax_prop_str,
                    undefined,
                    this.msyntaxData.returntype_val,
                    dataMap
                );
            }
        }
    }
}