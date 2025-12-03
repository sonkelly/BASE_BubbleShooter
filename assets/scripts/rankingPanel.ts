import List from './List';
import { RankingManager } from './rankingManager';
import { rankItem } from './rankItem';
import { StoreMgr } from './StoreMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export default class rankingPanel extends cc.Component {
    @property(List)
    list: List = null;

    @property(cc.Node)
    content: cc.Node = null;

    @property(cc.Label)
    score: cc.Label = null;

    @property(cc.Node)
    rankSprite: cc.Node = null;

    @property(cc.Node)
    rankLabel: cc.Node = null;

    @property([cc.SpriteFrame])
    rankSpriteFrame: cc.SpriteFrame[] = [];

    @property(cc.Sprite)
    selfPhoto: cc.Sprite = null;

    @property(cc.Label)
    selfName: cc.Label = null;

    @property(cc.SpriteFrame)
    defaultPhoto: cc.SpriteFrame = null;

    private ListData: any[] = [];

    onLoad() {
        this.ListData = (window as any).ListData;
        if (this.list) {
            this.list.numItems = 20;
        }
    }

    start() {
        this.updateSelfUi();
    }

    updateSelfUi() {
        let rankIndex = 0;
        const highestScore = StoreMgr.getInstance().getHighestScore();
        
        if (this.score) {
            this.score.string = highestScore.toString();
        }

        this.ListData.forEach((data, index) => {
            if (data.onlyID === 0) {
                rankIndex = index;
            }
        });

        if (this.rankLabel && this.rankSprite) {
            if (rankIndex <= 2) {
                this.rankLabel.active = false;
                this.rankSprite.active = true;
                const sprite = this.rankSprite.getComponent(cc.Sprite);
                if (sprite && this.rankSpriteFrame[rankIndex]) {
                    sprite.spriteFrame = this.rankSpriteFrame[rankIndex];
                }
            } else {
                this.rankLabel.active = true;
                this.rankSprite.active = false;
                const label = this.rankLabel.getComponent(cc.Label);
                if (label) {
                    label.string = rankIndex + 1 > 20 ? "20+" : (rankIndex + 1).toString();
                }
            }
        }

        RankingManager.instance.getUserPhoto((photo: cc.SpriteFrame) => {
            if (this.selfPhoto) {
                this.selfPhoto.spriteFrame = photo || this.defaultPhoto;
            }
        });

        if (this.selfName) {
            this.selfName.string = RankingManager.instance.getUserName();
        }
    }

    renderEvent(item: cc.Node, index: number) {
        const itemComp = item.getComponent(rankItem);
        if (itemComp && this.ListData[index]) {
            itemComp.score = this.ListData[index].Score;
            itemComp.name = this.ListData[index].Name;
            itemComp.photo = this.ListData[index].Photo;
            itemComp.init(index);
        }
    }

    closeBtn() {
        this.node.destroy();
    }
}