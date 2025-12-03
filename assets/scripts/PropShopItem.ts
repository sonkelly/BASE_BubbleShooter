import { PaoPaoUtil } from './PaoPaoUtil';
import { GameCfg } from './GameCfg';
import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { StageConfigManager } from './StageConfigManager';
import { Events } from './Events';
import { Platform } from './Platform';
const { ccclass, property } = cc._decorator;

@ccclass
export class PropShopItem extends cc.Component {
    @property(cc.Sprite)
    propIcon: cc.Sprite = null;

    @property(cc.Label)
    propNum: cc.Label = null;

    @property(cc.Label)
    price: cc.Label = null;

    @property(cc.Label)
    discoutPrice: cc.Label = null;

    private _data: any = null;
    private _propid: number = 0;
    private videoBtnClicked: boolean = false;

    start() {}

    updateInfo(data: any, propid: number) {
        this._data = data;
        this._propid = propid;

        const iconMap = {
            101: "images/ui/prop_bomb_stage.png",
            102: "images/ui/prop_same_color_stage.png", 
            103: "images/ui/prop_arrow_stage.png",
            104: "images/ui/prop_row_eli_stage.png"
        };

        PaoPaoUtil.instance.paoPao_changePic(this.propIcon, iconMap[propid], true);
        this.propNum.string = "x" + data.count;

        if (data.discount > 0) {
            this.discoutPrice.node.active = true;
            this.discoutPrice.string = "" + data.price;
            this.price.string = "" + data.discount;
        } else {
            this.price.string = "" + data.price;
        }
    }

    onBuyBtnCallfunc() {
        const price = parseInt(this.price.string);
        
        if (StageConfigManager.instance.getDiamondCount() >= price) {
            StageConfigManager.instance.costDiamond(price);
            StageConfigManager.instance.addProp(this._propid, this._data.count);
        } else {
            Platform.instance.showToast("Insufficient gold coins, please go to the store to buy!");
            const event = new cc.Event.EventCustom(Events.OPEN_GOLD_SHOP);
            cc.director.dispatchEvent(event);
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onVideoBtnCallfunc() {
        this.videoBtnClicked = true;
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[0]);
        
        Platform.instance.createRewardedVideoAd("", 
            (success: boolean) => {
                if (cc.isValid(this.node)) {
                    this.videoBtnClicked = false;
                    if (success) {
                        this.getSuccess();
                    }else{
                        this.videoBtnClicked = false;
                    }
                }
            }
        );
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    getSuccess() {
        StageConfigManager.instance.addDiamond(10);
    }
}