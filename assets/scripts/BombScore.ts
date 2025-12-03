const { ccclass, property } = cc._decorator;

@ccclass
export class BombScore extends cc.Component {
    start() {
        
    }

    setText(text: string) {
        const label = this.node.getComponent(cc.Label);
        if (label) {
            label.string = text;
        }
    }
}