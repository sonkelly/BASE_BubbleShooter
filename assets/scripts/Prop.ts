const { ccclass, property } = cc._decorator;

@ccclass
export class Prop extends cc.Component {
    @property(cc.Sprite)
    icon: cc.Sprite | null = null;

    @property(cc.Sprite)
    light: cc.Sprite | null = null;

    private _tex: cc.SpriteFrame | null = null;

    start() {
        // initialization code here
    }

    setTex(tex: cc.SpriteFrame | null) {
        if (tex && this._tex !== tex && this.icon) {
            this.icon.spriteFrame = tex;
            this._tex = tex;
        }
    }
}