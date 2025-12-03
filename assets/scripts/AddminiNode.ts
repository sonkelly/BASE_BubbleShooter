import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class AddminiNode extends cc.Component {
    
    start() {
        // start logic here
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    onButtonCallFunc() {
        AudioMgr.instance.playEffect("btn.mp3");
    }
}