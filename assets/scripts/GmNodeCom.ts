import { GmBaseCom } from './GmBaseCom';
const { ccclass, property, executeInEditMode, inspector, requireComponent, menu, disallowMultiple } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_node.js')
@menu('Gm/Binder/NodeBind')
export class GmNodeCom extends GmBaseCom {
    @property
    templatestr: string = '';

    onLoad() {
        this.com_type = "cc.Node";
        this.modifycontrol_enable_show = false;
        super.onLoad();
    }

    comListenerFunc(e: any, i: any, o: any, n: any) {
        super.comListenerFunc(e, i, o, n);
    }
}