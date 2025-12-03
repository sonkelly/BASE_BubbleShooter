import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { StageConfigManager } from './StageConfigManager';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class PauseLayer extends cc.Component {
    @property(cc.Label)
    scoreLabel: cc.Label | null = null;

    @property(cc.Button)
    continueBtn: cc.Button | null = null;

    @property(cc.Node)
    fitNode: cc.Node | null = null;

    @property(cc.Node)
    homeBtn: cc.Node | null = null;

    @property(cc.Node)
    resetBtn: cc.Node | null = null;

    private sceneType: number = 0;
    private playNode: cc.Node | null = null;

    start(): void {
        Platform.instance.showInsertAd();
        Platform.instance.createBannerAd();
        
        if (this.sceneType === 1) {
            this.scoreLabel!.string = "" + StageConfigManager.instance.getScore();
        } else {
            this.scoreLabel!.string = "" + PaoPaoManager.instance.getScore();
        }
    }

    setSceneType(type: number): void {
        this.sceneType = type;
    }

    onDestroy(): void {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PrefabMgr.instance.unloadPrefab("playNode");
        cc.director.targetOff(this);
        
        if (!GameCfg.debug) {
            PaoPaoUtil.instance.hideBannerAdd();
        }
    }

    onContinueBtnCallfunc(): void {
        Platform.instance.closeBannerAd();
        this.node.destroy();
        AudioMgr.instance.playEffect("btn.mp3");
    }
}