const { ccclass } = cc._decorator;

@ccclass
export class FirebaseSdkManager extends cc.Component {
    
    private static instance: FirebaseSdkManager;
    
    public static get Instance(): FirebaseSdkManager {
        return this.instance;
    }
    
    protected onLoad(): void {
        if (!FirebaseSdkManager.instance) {
            FirebaseSdkManager.instance = this;
        } else {
            this.destroy();
            return;
        }
    }
    
    private _event(eventName: string, param: string): void {
        if (window.analytics) {
            window.logEvent(window.analytics, eventName, {
                name: param
            });
        }
    }
    
    public enterGame(): void {
        if (window.gtag) {
            window.gtag("event", "enter_first_scene");
        }
        console.log("首次进入场景调用------------------------");
    }
    
    public event(eventName: string, param: string): void {
        if (window.gtag) {
            window.gtag("event", eventName, {
                name: param
            });
            this._event(eventName, param);
        } else {
            console.warn("===> gtag not init");
        }
    }
}