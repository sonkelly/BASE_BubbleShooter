import { AudioMgr } from './AudioMgr';
const { ccclass, property } = cc._decorator;

@ccclass
export class VideoToast extends cc.Component {
    @property(cc.Node)
    uiNode: cc.Node | null = null;

    private callFunc: ((success: boolean) => void) | null = null;

    start() {
        if (this.uiNode) {
            this.uiNode.setScale(0.1, 0.1);
            cc.tween(this.uiNode)
                .to(0.1, { scale: new cc.Vec3(1.1, 1.1, 1) })
                .to(0.1, { scale: new cc.Vec3(1, 1, 1) })
                .start();
        }
    }

    setCallFunc(callback: (success: boolean) => void) {
        this.callFunc = callback;
    }

    watch() {
        AudioMgr.instance.playEffect('btn.mp3');
        if (this.callFunc) {
            this.callFunc(true);
        }
        this.node.destroy();
    }

    close() {
        AudioMgr.instance.playEffect('btn.mp3');
        if (this.callFunc) {
            this.callFunc(false);
        }
        this.node.destroy();
    }
}