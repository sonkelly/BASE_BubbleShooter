const { ccclass, property } = cc._decorator;

@ccclass
export class NewScript extends cc.Component {
    @property(cc.Label)
    label: cc.Label | null = null;

    @property
    text: string = "hello";

    start() {
        this.node.stopAllActions();
        
        const sequence = cc.tween(this.node)
            .then(cc.tween().to(0.5, { opacity: 255 }))
            .then(cc.tween().to(0.5, { opacity: 0 }))
            .repeatForever();
            
        sequence.start();
    }
}