import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class SignDoubleManager extends cc.Component {
    @property(cc.Sprite)
    title: cc.Sprite | null = null;

    @property(cc.Node)
    singleNode: cc.Node | null = null;

    @property(cc.Sprite)
    singleToolSp: cc.Sprite | null = null;

    @property(cc.Label)
    singleLabel: cc.Label | null = null;

    @property(cc.Node)
    moneyNode: cc.Node | null = null;

    @property(cc.Node)
    turnPlateNode: cc.Node | null = null;

    @property(cc.Node)
    getBtn: cc.Node | null = null;

    @property(cc.Node)
    againBtn: cc.Node | null = null;

    @property(cc.Node)
    closeBtn: cc.Node | null = null;

    @property(cc.Node)
    closeBtn2: cc.Node | null = null;

    @property(cc.SpriteAtlas)
    uiAltas: cc.SpriteAtlas | null = null;

    @property(cc.SpriteAtlas)
    signAltas: cc.SpriteAtlas | null = null;

    private signManager: any = null;
    private getRewardArr: any[] = [];
    private videoBtnClicked: boolean = false;
    private _schedule: any = null;

    initSignDoubleNode(t: any, e: any[], i: number = 1): void {
        console.log("rewardArr = ", e);
        this.getRewardArr = e;

        if (e.length > 1) {
            this.singleNode!.active = false;
            this.moneyNode!.active = true;
            this.turnPlateNode!.active = false;
        } else if (e[0].type !== 1008) {
            this.singleNode!.active = true;
            this.moneyNode!.active = false;
            this.turnPlateNode!.active = false;
            
            const o: number = e[0].num * i;
            this.singleLabel!.string = "" + o;
            this.singleToolSp!.spriteFrame = this.uiAltas!.getSpriteFrame("ui_gold_icon_" + e[0].icon);
            this.singleToolSp!.node.active = true;
        } else {
            this.singleNode!.active = false;
            this.moneyNode!.active = false;
            this.turnPlateNode!.active = true;
        }

        this.title!.spriteFrame = this.signAltas!.getSpriteFrame("sign_gx");
        this.title!.node.active = true;
        this.getBtn!.active = false;
        this.againBtn!.active = true;
        this.scheduleOnce(this.showCloseBtn, 5);
    }

    showCloseBtn(): void {
        this.closeBtn2!.active = true;
    }

    sureBtnAsw(): void {
        console.log("sureCallBack");
        this.sureCallBack();
        console.log("sureCallBack");
        AudioMgr.instance.playEffect("btn.mp3");
    }

    sureCallBack(): void {
        console.log("sureCallBack");
        this.initSignDoubleNode(GameCfg.signDoubleNodeType.againState, this.getRewardArr);
    }

    againBtnAsw(): void {
        const t = this;
        this.againBtn!.getComponent(cc.Button)!.enabled = false;
        
        Platform.instance.createRewardedVideoAd("", (e: boolean) => {
            t.againBtn!.getComponent(cc.Button)!.enabled = true;
            
            if (t.node.isValid && (t.videoBtnClicked = false, e)) {
                const i = t.getRewardArr;
                t.signManager.getRewardTool(i);
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "签到再来一份");
                t.close();
            }
        }, () => {
            if (t.node.isValid) {
                t.videoBtnClicked = false;
                t.againBtn!.getComponent(cc.Button)!.enabled = true;
            }
        });
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    share(t: boolean): void {
        const e = this;
        
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (success) {
                    const i = e.getRewardArr;
                    e.signManager.getRewardTool(i);
                    e.close();
                } else {
                    console.error("分享失败");
                    PaoPaoUtil.instance.showModal(() => {
                        e.share(true);
                    });
                }
            }, t);
        } else {
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    close(): void {
        this.getRewardArr = [];
        this.node.destroy();
        AudioMgr.instance.playEffect("btn.mp3");
    }

    bindSignManager(t: any): void {
        this.signManager = t;
    }

    start(): void {
        const t = this;
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[9]);
        this.closeBtn!.active = false;
        PaoPaoUtil.instance.showBannerAdd(true);
        
        this._schedule = this.scheduleOnce(() => {
            t._schedule = null;
        }, 0.1 * PaoPaoManager.instance.random(10, 20));
    }

    onDestroy(): void {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }
}