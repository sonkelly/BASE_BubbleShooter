import { RankingManager } from './rankingManager';

const { ccclass, property } = cc._decorator;

interface ListItem {
    onlyID: number;
    Photo: number;
    Name: string;
    Score: number;
}

declare global {
    interface Window {
        ListData: ListItem[];
        endLessRanking: typeof EndLessRanking;
    }
}

@ccclass
export class EndLessRanking extends cc.Component {
    @property(cc.Sprite)
    selfPhoto: cc.Sprite | null = null;

    @property(cc.Sprite)
    otherPhoto: cc.Sprite | null = null;

    @property(cc.Label)
    otherName: cc.Label | null = null;

    @property(cc.Label)
    otherScore: cc.Label | null = null;

    @property(cc.Label)
    selfRank: cc.Label | null = null;

    @property(cc.Label)
    otherRank: cc.Label | null = null;

    @property(cc.SpriteAtlas)
    photoAtlas: cc.SpriteAtlas | null = null;

    @property(cc.Node)
    ui: cc.Node | null = null;

    @property(cc.Node)
    text: cc.Node | null = null;

    @property(cc.SpriteFrame)
    defaultPhoto: cc.SpriteFrame | null = null;

    private selfIndex: number = 0;

    onLoad(): void {
        this.init();
    }

    start(): void {
        cc.director.on('addScore', this.init, this);
    }

    onDestroy(): void {
        cc.director.off('addScore', this.init, this);
    }

    init(): void {
        this.updateSelfInfo();
    }

    updateSelfInfo(): void {
        const listData = window.ListData;
        let selfRank = 0;

        listData.forEach((item: ListItem, index: number) => {
            if (item.onlyID === 0) {
                selfRank = index + 1;
                this.selfIndex = index;
            }
        });

        if (this.selfRank) {
            this.selfRank.string = selfRank > 20 ? '20+' : selfRank.toString();
        }

        RankingManager.instance.getUserPhoto((spriteFrame: cc.SpriteFrame | null) => {
            if (this.selfPhoto) {
                this.selfPhoto.spriteFrame = spriteFrame || this.defaultPhoto;
            }
        });

        if (this.selfIndex === 0) {
            if (this.ui) this.ui.active = false;
            if (this.text) this.text.active = true;
            return;
        }

        if (this.ui) this.ui.active = true;
        if (this.text) this.text.active = false;
        this.updateOtherInfo();
    }

    updateOtherInfo(): void {
        const listData = window.ListData;
        const otherIndex = this.selfIndex > 19 ? 19 : this.selfIndex - 1;
        const otherData = listData[otherIndex];

        if (!otherData) return;

        const otherRank = this.selfIndex > 19 ? 20 : this.selfIndex;

        if (this.otherRank) {
            this.otherRank.string = otherRank.toString();
        }

        if (this.otherPhoto && this.photoAtlas) {
            const spriteFrame = this.photoAtlas.getSpriteFrame((otherData.Photo - 1).toString());
            this.otherPhoto.spriteFrame = spriteFrame;
        }

        if (this.otherName) {
            this.otherName.string = otherData.Name;
        }

        if (this.otherScore) {
            this.otherScore.string = otherData.Score.toString();
        }
    }
}

window.endLessRanking = EndLessRanking;