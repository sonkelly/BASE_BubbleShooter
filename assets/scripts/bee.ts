import { BeeType, BeeDataManager } from './beeDataManager';
import { PaoPaoManager } from './PaoPaoManager';
import { PrefabMgr } from './PrefabMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class Bee extends cc.Component {
    @property(cc.Label)
    timeLabel: cc.Label | null = null;

    private id: number = 0;
    private time: number = 0;
    private score: number = 0;
    private index: number = 0;
    private speed: number = 20;
    private type!: BeeType;

    onLoad(): void {
        this.init();
    }

    start(): void {}

    onDisable(): void {
        this.node.stopAllActions();
    }

    private init(): void {
        this.timeOut();
        this.getCurNodeIndex();
        this.playAnimationByType();
        cc.director.getCollisionManager().enabled = true;
    }

    private playAnimationByType(): void {
        const callback = cc.callFunc(() => {
            this.setDir();
        });

        switch (this.type) {
            case BeeType.bee_1:
                this.node.setPosition(-450, BeeDataManager.instance.getRandomNumber(-60, 45));
                this.node.runAction(cc.repeatForever(cc.sequence(
                    cc.moveTo(this.speed, 350, this.node.position.y),
                    callback,
                    cc.moveTo(this.speed, -350, this.node.position.y),
                    callback
                )));
                break;
            case BeeType.bee_2:
                this.node.setPosition(450, BeeDataManager.instance.getRandomNumber(-60, 45));
                this.node.runAction(cc.repeatForever(cc.sequence(
                    cc.moveTo(this.speed, -350, this.node.position.y),
                    callback,
                    cc.moveTo(this.speed, 350, this.node.position.y),
                    callback
                )));
                break;
        }
    }

    private setDir = function() {
        const isFacingLeft = this.node.scaleX === -0.5;

        if (isFacingLeft) {
            this.node.scaleX = 0.5;
            this.timeLabel.node.scaleX = 1;
        } else {
            this.node.scaleX = -0.5;
            this.timeLabel.node.scaleX = -1;
        }
    };

    public initProperty(data: any): void {
        this.id = data.id;
        this.time = data.time;
        this.score = data.score;
        this.type = data.type;
    }

    private timeOut(): void {
        this.schedule(() => {
            if (this.time <= 1) {
                this.unscheduleAllCallbacks();
                this.deleteData();
                BeeDataManager.instance.createBee();
                this.deleteNode();
                return;
            }
            this.time--;
            this.updateDataTime(this.time);
            this.updateTimeLabel();
        }, 1);
    }

    private updateDataTime(time: number): void {
        const beesData = BeeDataManager.instance.getBeesData();
        if (beesData[this.index]) {
            beesData[this.index].time = time;
            BeeDataManager.instance.setBeesData(beesData);
        }
    }

    private getCurNodeIndex(): void {
        const beesData = BeeDataManager.instance.getBeesData();
        beesData.forEach((data, index) => {
            if (data.id === this.id) {
                this.index = index;
            }
        });
    }

    private Event(): void {
        cc.director.emit("createNewBee", this);
    }

    private updateTimeLabel(): void {
        if (this.timeLabel) {
            this.timeLabel.string = this.time.toString();
        }
    }

    private deleteNode(): void {
        this.node.destroy();
    }

    private deleteData(): void {
        const beesData = BeeDataManager.instance.getBeesData();
        beesData.forEach((data, index) => {
            if (data.id === this.id) {
                beesData.splice(index, 1);
                BeeDataManager.instance.curHaveBees.splice(index, 1);
                BeeDataManager.instance.setBeesData(beesData);
            }
        });
    }

    onCollisionEnter(other: any): void {
        if (other.tag !== 1) {
            PrefabMgr.instance.loadPrefab("prefab/bombScore", (prefab: any) => {
                if (prefab) {
                    const bombScore = cc.instantiate(prefab);
                    bombScore.getComponent("BombScore").setText(this.score.toString());
                    bombScore.position = this.node.position.clone();
                    bombScore.parent = this.node.parent;
                    bombScore.runAction(cc.sequence(
                        cc.delayTime(0.5),
                        cc.spawn(
                            cc.fadeOut(0.1),
                            cc.moveBy(0.1, new cc.Vec2(0, 15))
                        ),
                        cc.removeSelf()
                    ));
                }
            });

            this.unscheduleAllCallbacks();
            PaoPaoManager.instance.addScore(this.score);
            this.deleteData();
            BeeDataManager.instance.createBee();
            this.deleteNode();
        }
    }
}