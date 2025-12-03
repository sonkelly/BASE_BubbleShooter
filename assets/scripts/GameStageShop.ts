import { AudioMgr } from './AudioMgr';
const { ccclass, property } = cc._decorator;

@ccclass
export class GameStageShop extends cc.Component {
    @property(cc.Node)
    item: cc.Node = null;

    private propid: number = 0;

    onLoad() {
        for (let t = 0; t < 4; t++) {
            const e = cc.instantiate(this.item);
            e.parent = this.item.parent;
            const i = e.getComponent("GameStageShopItem");
            i.setData({
                index: t + 1
            });
            i.controlLightNode(t + 101 == this.propid);
        }
        this.item.destroy();
    }

    start() {}

    closeBtnClick() {
        AudioMgr.instance.playEffect("btn.mp3");
        this.node.destroy();
    }

    setData(t: number) {
        this.propid = t;
        console.log("propid", t);
    }
}