import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { Platform } from './Platform';
import { PrefabMgr } from './PrefabMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class SignDayManager extends cc.Component {
    @property(cc.Node)
    signSp: cc.Node = null;

    @property(cc.Node)
    daySp: cc.Node = null;

    @property(cc.Node)
    addSign: cc.Node = null;

    @property(cc.Node)
    getToolNode: cc.Node = null;

    @property(cc.Label)
    signNumLabel: cc.Label = null;

    @property(cc.Node)
    notArrayTitle: cc.Node = null;

    @property(cc.Node)
    haSignTitle: cc.Node = null;

    @property
    days: number = 0;

    @property
    rewardToolArr: any[] = [];

    @property
    toolBaseUrl: string = "images/paopao/paopao_";

    @property
    daysBaseUrl: string = "images/sign/day_";

    private signManager: any = null;

    @property(cc.SpriteAtlas)
    uiAltas: cc.SpriteAtlas = null;

    private videoBtnClicked: boolean = false;

    initSignDayNode(days: number, state: any): void {
        this.node.active = true;
        this.days = days;
        this.rewardToolArr = GameCfg.signRewardArr[days];
        this.signNumLabel.string = ":" + this.rewardToolArr[0].num;

        switch (state) {
            case GameCfg.signDayState.unSignState:
                this.signSp.active = false;
                this.addSign.active = false;
                this.getToolNode.active = false;
                this.daySp.active = true;
                this.notArrayTitle.active = true;
                this.haSignTitle.active = false;
                break;
            case GameCfg.signDayState.addSignState:
                this.signSp.active = false;
                this.daySp.active = true;
                this.addSign.active = true;
                this.getToolNode.active = false;
                this.notArrayTitle.active = false;
                this.haSignTitle.active = false;
                break;
            case GameCfg.signDayState.todayState:
                this.signSp.active = false;
                this.daySp.active = true;
                this.addSign.active = false;
                this.getToolNode.active = true;
                this.notArrayTitle.active = false;
                this.haSignTitle.active = false;
                break;
            case GameCfg.signDayState.signState:
                this.signSp.active = true;
                this.daySp.active = false;
                this.addSign.active = false;
                this.getToolNode.active = false;
                this.notArrayTitle.active = false;
                this.haSignTitle.active = true;
        }

        this.notArrayTitle.active = false;
        this.haSignTitle.active = false;
    }

    start(): void {}

    getAsw(): void {
        this.signManager.getBtnAsw();
    }

    addSignBtnAsw(): void {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "签到补签按钮点击", "");
        this.addSign.getComponent(cc.Button)!.enabled = false;
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[10]);
        
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            this.addSign.getComponent(cc.Button)!.enabled = true;
            if (cc.isValid(this.node)) {
                this.videoBtnClicked = false;
                if (success) {
                    PaoPaoUtil.instance.changeSignDayState(this.days);
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "补签");
                    this.signManager.openSignDayNode(PaoPaoManager.instance.propId.Gold, this.rewardToolArr[0].num);
                    this.signManager.initDasState();
                }
            }
        }, () => {
            if (cc.isValid(this.node)) {
                this.addSign.getComponent(cc.Button)!.enabled = true;
                this.videoBtnClicked = false;
            }
        });
    }

    share(force: boolean): void {
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (success) {
                    PaoPaoUtil.instance.changeSignDayState(this.days);
                    this.signManager.getRewardTool(this.rewardToolArr);
                    this.signManager.openSignDayNode(GameCfg.signDoubleNodeType.againState, this.rewardToolArr);
                    this.signManager.initDasState();
                } else {
                    console.error("分享失败");
                    PaoPaoUtil.instance.showModal(() => {
                        this.share(true);
                    });
                }
            }, force);
        } else {
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    bindSingManager(manager: any): void {
        this.signManager = manager;
    }

    onDestroy(): void {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }
}