import { GmNotifyData } from './GmNotifyData';
import { GmSyntaxData } from './GmSyntaxData';

const { ccclass, property, executeInEditMode, inspector } = cc._decorator;

@ccclass
@executeInEditMode
@inspector('packages://inspector/inspectors/comps/camera.js')
export default class GmObserveData extends cc.Component {
    @property
    public key: string = "";

    @property
    public filter_enable: boolean = false;

    @property
    public notify_enable: boolean = false;

    @property({ type: GmSyntaxData })
    public syntaxData: GmSyntaxData = new GmSyntaxData();

    @property({ type: GmNotifyData })
    public notifyData: GmNotifyData = new GmNotifyData();
}