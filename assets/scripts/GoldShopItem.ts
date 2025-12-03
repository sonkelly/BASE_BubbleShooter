const { ccclass, property } = cc._decorator;
import { AudioMgr } from "./AudioMgr";
import { Platform } from "./Platform";
import { StageConfigManager } from "./StageConfigManager";
@ccclass
export class GoldShopItem extends cc.Component {
    @property(cc.Sprite)
    goldIcon: cc.Sprite | null = null;
    
    @property(cc.Label)
    oldNumber: cc.Label | null = null;
    
    @property(cc.Label)
    newNumber: cc.Label | null = null;
    
    @property(cc.Label)
    price: cc.Label | null = null;
    
    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;

    private _data: any = null;

    start() {}

    updateInfo(t: any) {
        this._data = t;
        
        if (this.goldIcon && this.uiAtlas) {
            const spriteFrame = this.uiAtlas.getSpriteFrame(t.icon);
            if (spriteFrame) {
                this.goldIcon.spriteFrame = spriteFrame;
            }
        }
        
        if (this.oldNumber) {
            this.oldNumber.string = "" + t.oldNumber;
        }
        
        if (this.newNumber) {
            this.newNumber.string = ":" + t.nowNumber;
        }
        
        if (this.price) {
            this.price.string = "" + t.price;
        }
    }

    buyBtnCallFunc() {
        AudioMgr.instance.playEffect("btn.mp3");

        if (Platform && this._data) {
            Platform.instance.payProduct(this._data.index, (e: boolean, i: any) => {
                console.log("payProduct  index === ", i);
                
                if (e) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "商店购买了套餐-" + i, "");
                    Platform.instance.logEvent(Platform.instance.LogEventType.GetCurrency, "获得了金币", "" + this._data.nowNumber);
                    
                    const stageConfigManager = StageConfigManager.instance;
                    if (stageConfigManager) {
                        stageConfigManager.addDiamond(this._data.nowNumber);
                    }
                    
                    Platform.instance.showToast("Success purchase!");
                } else {
                    Platform.instance.showToast("Failed purchase!");
                }
            });
        }
    }
}