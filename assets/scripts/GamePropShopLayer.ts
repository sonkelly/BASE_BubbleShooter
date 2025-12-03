import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { StageConfigManager } from './StageConfigManager';
import { Platform } from './Platform';
import { Events } from './Events';
const { ccclass, property } = cc._decorator;

@ccclass
export class GamePropShopLayer extends cc.Component {
    @property([cc.Sprite])
    icons: cc.Sprite[] = [];

    @property(cc.Label)
    item2Price: cc.Label | null = null;

    @property(cc.Label)
    item3Price: cc.Label | null = null;

    @property(cc.Label)
    item3SalePrice: cc.Label | null = null;

    @property(cc.Label)
    totalGold: cc.Label | null = null;

    @property(cc.Node)
    closeBtn: cc.Node | null = null;

    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;

    private _propid: number = 0;
    private videoBtnClicked: boolean = false;
    private playNode: cc.Node | null = null;

    private static readonly propConfig: { [key: number]: [number, number] } = {
        101: [20, 1001],
        102: [15, 1002],
        103: [25, 1003],
        104: [25, 1004]
    };

    start() {
        this.freshGoldNum();
        this.addEvt();
    }

    private addEvt() {
        cc.director.on(Events.FRESH_GOLD_NUM, this.freshGoldNum, this);
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        cc.director.targetOff(this);
        if (!GameCfg.debug) {
            PaoPaoUtil.instance.hideBannerAdd();
        }
    }

    setCfg(propid: number) {
        console.log("prop shop setCfg propid = ", propid);
        this._propid = propid;
        
        switch (propid) {
            case 1001:
                this._propid = 101;
                break;
            case 1002:
                this._propid = 102;
                break;
            case 1003:
                this._propid = 103;
                break;
            case 1004:
                this._propid = 104;
                break;
        }
        
        console.log("propid === ", propid);
        const config = GamePropShopLayer.propConfig[this._propid];
        const spriteId = config[1];
        
        for (let i = 0; i < 3; i++) {
            this.icons[i].spriteFrame = this.uiAtlas!.getSpriteFrame(`ui_zhuanpan_dj_${spriteId}`);
        }
        
        if (this.item2Price) {
            this.item2Price.string = config[0].toString();
        }
        
        if (this.item3Price) {
            this.item3Price.string = (3 * config[0] - 10).toString();
        }
        
        if (this.item3SalePrice) {
            this.item3SalePrice.string = (3 * config[0]).toString();
        }
    }

    private freshGoldNum() {
        if (this.totalGold) {
            this.totalGold.string = StageConfigManager.instance.getDiamondCount().toString();
        }
    }

    closeCallback() {
        const animNode = this.node.getChildByName("pramaNode");
        if (animNode) {
            const animation = animNode.getComponent(cc.Animation);
            if (animation) {
                animation.play("GameCloseProp");
                animation.on("finished", () => {
                    animation.targetOff(this);
                    this.node.destroy();
                }, this);
            }
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    videoCallback() {
        this.videoBtnClicked = true;
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "道具商店视频按钮", "");
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[0]);
        
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (this.node.isValid) {
                this.videoBtnClicked = false;
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "道具商店视频按钮");
                    this.getSuccess();
                }
            }
        }, () => {
            if (this.node.isValid) {
                this.videoBtnClicked = false;
            }
        });
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    item2Callback() {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "道具商店25", "propShopButton");
        
        if (this.item2Price) {
            const price = parseInt(this.item2Price.string);
            const diamondCount = StageConfigManager.instance.getDiamondCount();
            
            if (diamondCount >= price) {
                StageConfigManager.instance.costDiamond(price);
                StageConfigManager.instance.addProp(this._propid, 1);
            } else {
                Platform.instance.showToast("Insufficient gold coins", 5000);
            }
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    item3Callback() {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "道具商店75", "propShopButton");
        
        if (this.item3Price) {
            const price = parseInt(this.item3Price.string);
            const diamondCount = StageConfigManager.instance.getDiamondCount();
            
            if (diamondCount >= price) {
                StageConfigManager.instance.costDiamond(price);
                StageConfigManager.instance.addProp(this._propid, 3);
            } else {
                Platform.instance.showToast("Insufficient gold coins", 5000);
            }
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    private getSuccess() {
        StageConfigManager.instance.addProp(this._propid, 1);
    }
}