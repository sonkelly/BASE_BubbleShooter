const { ccclass, property } = cc._decorator;

@ccclass
export class CellOtherGame extends cc.Component {
    @property(cc.Sprite)
    icon: cc.Sprite | null = null;

    @property(cc.Label)
    gameName: cc.Label | null = null;

    @property(cc.Label)
    desc: cc.Label | null = null;

    start(): void {
    }

    updateCell(): void {
    }

    onClickCallFunc(): void {
    }
}