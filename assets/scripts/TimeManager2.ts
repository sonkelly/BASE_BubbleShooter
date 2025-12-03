const { ccclass } = cc._decorator;

@ccclass
export class TimeManager2 extends cc.Component {
    onLoad() {
        cc.game.addPersistRootNode(this.node);
        this.schedule(() => {}, 1);
    }

    start() {
        
    }
}