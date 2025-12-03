import { AudioMgr } from './AudioMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class Toast extends cc.Component {
    @property(cc.Node)
    uiNode: cc.Node | null = null;

    @property(cc.Label)
    infoLable: cc.Label | null = null;

    start() {
        if (this.uiNode) {
            this.uiNode.setScale(0.1, 0.1);
            this.uiNode.runAction(cc.sequence(cc.scaleTo(.1, 1.1), cc.scaleTo(.1, 1)))
        }
    }

    setInfoLabelText(text: string) {
        if (this.infoLable) {
            this.infoLable.string = text;
        }
    }

    close() {
        AudioMgr.instance.playEffect('btn.mp3');
        this.node.destroy();
    }
}