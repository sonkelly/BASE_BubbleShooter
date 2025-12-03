import { PaoPaoUtil } from './PaoPaoUtil';
import { GameCfg } from './GameCfg';
import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { StageConfigManager } from './StageConfigManager';
import { Events } from './Events';

const { ccclass, property } = cc._decorator;

@ccclass
export class PropShop extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    @property(cc.Label)
    propName: cc.Label = null;

    @property(cc.Label)
    propDesc: cc.Label = null;

    @property(cc.Sprite)
    propIcon: cc.Sprite = null;

    @property(cc.Label)
    goldNum: cc.Label = null;

    @property(cc.Node)
    content: cc.Node = null;

    start() {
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
        if (!GameCfg.debug) {
            PaoPaoUtil.instance.hideBannerAdd();
        }
    }

    setCfg(t: number) {
        const e = StageConfigManager.instance.getPropShopCfg(t);
        this.propName.string = StageConfigManager.instance.propName[t];
        this.propDesc.string = e.desc;
        
        const iconMap: { [key: number]: string } = {
            101: "images/ui/prop_bomb_stage.png",
            102: "images/ui/prop_same_color_stage.png", 
            103: "images/ui/prop_arrow_stage.png",
            104: "images/ui/prop_row_eli_stage.png"
        };
        
        PaoPaoUtil.instance.paoPao_changePic(this.propIcon, iconMap[t], true);
        this.addList(e, t);
        this.addDiamondItem();
    }

    addList(t: any, e: number) {
        PrefabMgr.instance.loadPrefab("prefab/propShop/propShopItem", (o: cc.Node) => {
            if (o) {
                t.list.forEach((item: any) => {
                    const n = cc.instantiate(o);
                    n.parent = this.content;
                    n.getComponent("PropShopItem")!.updateInfo(item, e);
                });
            }
        });
    }

    addDiamondItem() {
        // 空实现
    }

    onBtnCloseCallfunc() {
        const e = this.bg.getComponent(cc.Animation);
        if (e) {
            e.play("bgClose");
            e.on("finished", () => {
                e.targetOff(this);
                this.node.destroy();
            }, this);
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    freshGoldNum() {
        this.goldNum.string = StageConfigManager.instance.getDiamondCount().toString();
    }

    onAddGoldBtnCallfunc() {
        const t = new cc.Event.EventCustom(Events.OPEN_GOLD_SHOP);
        cc.director.dispatchEvent(t);
        AudioMgr.instance.playEffect("btn.mp3");
    }
}