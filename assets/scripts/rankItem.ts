const { ccclass, property } = cc._decorator;

@ccclass
export class rankItem extends cc.Component {
    @property(cc.SpriteAtlas)
    photoAtlas: cc.SpriteAtlas | null = null;

    @property(cc.Sprite)
    photoSprit: cc.Sprite | null = null;

    @property(cc.Label)
    nameLabel: cc.Label | null = null;

    @property(cc.Label)
    scoreLabel: cc.Label | null = null;

    @property(cc.Sprite)
    rankSprite: cc.Sprite | null = null;

    @property(cc.Label)
    rankLabel: cc.Label | null = null;

    @property([cc.SpriteFrame])
    rankSpriteFrame: cc.SpriteFrame[] = [];

    @property(cc.SpriteFrame)
    defaultPhoto: cc.SpriteFrame | null = null;

    public photo: string | number | null = null;
    //private name: string = '';
    public score: number = 0;

    onLoad(): void {}

    start(): void {}

    init(data: any): void {
        this.setPhoto();
        this.setName();
        this.setScore();
        this.setRank(data);
    }

    setPhoto(): void {
        if (!this.photoSprit) return;

        if (typeof this.photo === 'number') {
            const index = this.photo - 1;
            if (this.photoAtlas) {
                this.photoSprit.spriteFrame = this.photoAtlas.getSpriteFrame(index.toString());
            }
        } else {
            this.photoSprit.spriteFrame = this.photo ? this.photo as cc.SpriteFrame : this.defaultPhoto;
        }
    }

    setName(): void {
        if (this.nameLabel) {
            this.nameLabel.string = this.name;
        }
    }

    setRank(rank: number): void {
        if (!this.rankSprite || !this.rankLabel) return;

        if (rank <= 2) {
            this.rankLabel.node.active = false;
            this.rankSprite.node.active = true;
            if (this.rankSpriteFrame[rank]) {
                this.rankSprite.spriteFrame = this.rankSpriteFrame[rank];
            }
        } else {
            this.rankLabel.node.active = true;
            this.rankSprite.node.active = false;
            this.rankLabel.string = (rank + 1).toString();
        }
    }

    setScore(): void {
        if (this.scoreLabel) {
            this.scoreLabel.string = this.score.toString();
        }
    }
}