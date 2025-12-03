const { ccclass, property } = cc._decorator;

@ccclass
export class StageStar extends cc.Component {
    @property(cc.Node)
    star: cc.Node | null = null;

    private _cf: ((star: cc.Node | null) => void) | null = null;

    start(): void {
    }

    setAniEnd(callback: (star: cc.Node | null) => void): void {
        this._cf = callback;
    }

    starAni(): void {
        if (this._cf) {
            this._cf(this.star);
        }
    }
}