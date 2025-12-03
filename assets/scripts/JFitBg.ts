const { ccclass, property } = cc._decorator;

@ccclass
export class JFitBg extends cc.Component {
    start() {
        if (cc.sys.platform === cc.sys.WECHAT_GAME) {
            // @ts-ignore
            const systemInfo = wx.getSystemInfoSync();
            this.node.setContentSize(systemInfo.screenWidth * 2, systemInfo.screenHeight * 2);
        } else {
            const winSize: cc.Size = cc.view.getVisibleSize();
            this.node.setContentSize(winSize.width, winSize.height);
        }
    }
}