const { ccclass, property } = cc._decorator;

@ccclass
export class PathPoint extends cc.Component {
    start() {}

    setTex(spriteFrame: cc.SpriteFrame | null) {
        if (spriteFrame) {
            const sprite = this.node.getComponent(cc.Sprite);
            if (sprite) {
                sprite.spriteFrame = spriteFrame;
            }
        }
    }
}