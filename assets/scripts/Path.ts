const { ccclass, property } = cc._decorator;

@ccclass
export class Path extends cc.Component {
    
    private _tex: cc.SpriteFrame | null = null;

    start() {
        
    }

    setTex(tex: cc.SpriteFrame | null) {
        if (tex && this._tex !== tex) {
            const sprite = this.node.getComponent(cc.Sprite);
            if (sprite) {
                sprite.spriteFrame = tex;
                this._tex = tex;
            }
        }
    }
}