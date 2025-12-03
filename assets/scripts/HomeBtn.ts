import { AudioMgr } from './AudioMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { Events } from './Events';

const { ccclass, property } = cc._decorator;

@ccclass
export class HomeBtn extends cc.Component {
    start() {}

    onClick() {
        PaoPaoUtil.instance.hideBannerAdd();
        this.node.parent.parent.destroy();

        if (GameCfg.debug) {
            const event = new cc.Event.EventCustom(Events.EXIT_GAME_LAYER);
            event.setUserData("startLayer");
            cc.director.dispatchEvent(event);
        } else {
            const event = new cc.Event.EventCustom(Events.EXIT_STAGE_GAME_LAYER);
            event.setUserData("startLayer");
            cc.director.dispatchEvent(event);
        }

        AudioMgr.instance.playEffect("btn.mp3");
    }
}