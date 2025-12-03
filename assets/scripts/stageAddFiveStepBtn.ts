import { Events } from './Events';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageAddFiveStepBtn extends cc.Component {
    start() {
    }

    onBtnCallfunc() {
        const event = new cc.Event.EventCustom(Events.OPEN_ADD_BULLET_LAYER);
        cc.director.dispatchEvent(event);
    }
}