import { StageMapStart } from './StageMapStart';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageMapGift extends cc.Component {
    @property(cc.Label)
    pLabel: cc.Label | null = null;

    @property(cc.Sprite)
    barSp: cc.Sprite | null = null;

    @property(cc.Node)
    startItem: cc.Node | null = null;

    private startList: StageMapStart[] = [];
    private numList: number[] = [10, 20, 30];

    onLoad() {
        this.startList = [];
        
        if (!this.barSp || !this.startItem) return;

        const barWidth = this.barSp.node.width;

        this.numList.forEach((num: number, index: number) => {
            const startNode = cc.instantiate(this.startItem);
            startNode.parent = this.startItem.parent;
            startNode.x = (num / 33) * barWidth + this.startItem.x;

            const stageMapStart = startNode.getComponent(StageMapStart);
            if (stageMapStart) {
                stageMapStart.numLabel.string = num.toString();
                this.startList.push(stageMapStart);
                
                stageMapStart.setData({
                    indexNum: num,
                    rewardIndex: index
                });
            }
        });

        if (this.startItem) {
            this.startItem.destroy();
        }
    }

    flush(t: number, e: number) {
        console.log(`idx ${e}`);
        
        if (this.pLabel) {
            this.pLabel.string = `${t}/33`;
        }
        
        if (this.barSp) {
            this.barSp.fillRange = t / 33;
        }

        this.numList.forEach((num: number, index: number) => {
            this.startList[index]?.flush(t, e, index);
        });
    }

    start() {
        // Initialization code if needed
    }
}