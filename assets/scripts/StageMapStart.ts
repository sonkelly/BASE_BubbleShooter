import { AudioMgr } from "./AudioMgr";
import { PrefabMgr } from "./PrefabMgr";
import { StoreMgr } from "./StoreMgr";

const { ccclass, property } = cc._decorator;

@ccclass
export class StageMapStart extends cc.Component {
    @property(cc.Node)
    graySp: cc.Node = null;

    @property(cc.Node)
    lightSp: cc.Node = null;

    @property(cc.Node)
    grayGift: cc.Node = null;

    @property(cc.Node)
    lightGift: cc.Node = null;

    @property(cc.Node)
    gouSpNode: cc.Node = null;

    @property(cc.Label)
    numLabel: cc.Label = null;

    private indexNum: number = 0;
    private trueIndex: number | null = null;
    private startNum: number | null = null;
    private idx: number | null = null;
    private rewardIndex: number = 0;

    setData(data: { indexNum: number; rewardIndex: number }) {
        this.indexNum = data.indexNum;
        this.trueIndex = null;
        this.startNum = null;
        this.idx = null;
        this.rewardIndex = data.rewardIndex;
    }

    start() {}

    giftClick() {
        AudioMgr.instance.playEffect("btn.mp3");
        if (!this.gouSpNode.active) {
            StoreMgr.getInstance().saveGiftGet(this.trueIndex!);
            this.getReward();
            this.flush(this.startNum!, this.idx!);
        }
    }

    flush(t: number, e: number) {
        const o = this.indexNum + 11 * (e - 1);
        this.trueIndex = o;
        this.startNum = t;
        this.idx = e;
        console.log("idx", e);

        const n = "true" == StoreMgr.getInstance().getGiftGet(o);
        this.gouSpNode.active = n;

        const a = t >= this.indexNum;
        if (a && !n) {
            const sequence = cc.sequence(
                cc.scaleTo(0.4, 1.1),
                cc.scaleTo(0.4, 1)
            ).repeatForever();
            this.lightGift.runAction(sequence);
        } else {
            this.lightGift.stopAllActions();
        }

        this.lightSp.active = a;
        this.lightGift.active = a;
        this.graySp.active = !a;
        this.grayGift.active = !a;
    }

    getReward() {
        const t = [10, 12, 15][this.rewardIndex];
        const e = "doubleToolNode";
        
        PrefabMgr.instance.loadPrefab("prefab/" + e, (i: cc.Node) => {
            if (i) {
                const o = cc.instantiate(i);
                o.name = e;
                o.position = cc.v2(0, 0);
                o.parent = cc.find("Canvas");
                o.getComponent("DoubleGetManager")!.initDoubleNode(9001, t, null, "free", true);
            }
        });
    }
}