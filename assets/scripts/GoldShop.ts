import { PaoPaoUtil } from './PaoPaoUtil';
import { GameCfg } from './GameCfg';
import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { StageConfigManager } from './StageConfigManager';
import { Events } from './Events';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class GoldShop extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    @property(cc.Label)
    goldNum: cc.Label = null;

    @property(cc.Node)
    content: cc.Node = null;

    @property(cc.Button)
    item1BuyBtn: cc.Button = null;

    @property(cc.Button)
    item2BuyBtn: cc.Button = null;

    private _item1Info: any = null;
    private _item2Info: any = null;
    private formMain: boolean = false;

    start() {
        const config = StageConfigManager.instance.getGoldShopCfg();
        this.updateItem1Info(config.item1);
        this.updateItem2Info(config.item2);
        this.addList(config.list);
        this.freshGoldNum();
        this.addEvt();
        PaoPaoUtil.instance.showBannerAdd(true);
    }

    addEvt() {
        cc.director.on(Events.FRESH_GOLD_NUM, this.freshGoldNum, this);
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        cc.director.targetOff(this);
        
        if (this.formMain) {
            this.formMain = null;
            const event = new cc.Event.EventCustom(Events.Event_OpenVideo);
            cc.director.dispatchEvent(event);
        }
        
        if (!GameCfg.debug) {
            PaoPaoUtil.instance.hideBannerAdd();
        }
    }

    addList(list: any[]) {
        PrefabMgr.instance.loadPrefab("prefab/goldShop/goldShopItem", (prefab: any) => {
            if (prefab) {
                list.forEach((item: any) => {
                    const node = cc.instantiate(prefab);
                    node.parent = this.content;
                    node.getComponent("GoldShopItem")!.updateInfo(item);
                });
            }
        });
    }

    updateItem1Info(info: any) {
        this._item1Info = info;
    }

    updateItem2Info(info: any) {
        this._item2Info = info;
    }

    item1BtnCallfunc() {
        this.buy(this._item1Info);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    item2BtnCallfunc() {
        this.buy(this._item2Info);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    buy(itemInfo: any) {
        Platform.instance.payProduct(itemInfo.index, (success: boolean, productId: string) => {
            console.log("payProduct  index === ", success, productId);
            if (success) {
                console.log("util.requestMidasPayment    true");
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, `商店购买了套餐-${productId}`, "");
                Platform.instance.logEvent(Platform.instance.LogEventType.GetCurrency, "获得了金币", "" + itemInfo.nowNumber);
                StageConfigManager.instance.addDiamond(itemInfo.nowNumber);
                StageConfigManager.instance.saveShopItemFirstBuy(itemInfo.id);
                Platform.instance.showToast("Success purchase!");
            } else {
                Platform.instance.showToast("Failed purchase!");
            }
        });
    }

    freshGoldNum() {
        this.goldNum.string = "" + StageConfigManager.instance.getDiamondCount();
    }

    onCloseBtnCallfunc() {
        AudioMgr.instance.playEffect("btn.mp3");
        this.node.destroy();
    }
}