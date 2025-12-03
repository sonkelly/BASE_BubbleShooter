import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';

const { ccclass, property } = cc._decorator;

interface IRemoteConfig {
    AutoForceVideo: boolean;
    AutoForcePerStageCount: number;
}

interface ILoginResult {
    code: number;
    wxcode: string;
}

interface ISystemInfo {
    brand: string;
    model: string;
    benchmarkLevel: number;
}

@ccclass
class Platform {
    public static instance: Platform = new Platform();

    public version: string = "16";
    public Debug: boolean = false;
    public isHided: boolean = false;
    public isSupplementIndex: number = -1;
    public payValidFlag: boolean = false;
    public videoValidFlag: boolean = false;
    public remoteConfig: IRemoteConfig = {
        AutoForceVideo: true,
        AutoForcePerStageCount: 3
    };
    public ShowEndUICount: number = 0;
    public bannerFlag: boolean = false;
    public isShowBannerFlag: boolean = false;
    public preloadedRewardedVideo: any = null;
    public rewardedVideoIsReady: boolean = false;
    public rewardedVideoIsLoading: boolean = false;
    public preloadedInterstitial: any = null;
    public isInsertAdEnable: boolean = true;

    public readonly LogEventType = {
        GetCurrency: "GetCurrency",
        SpendCurrency: "SpendCurrency",
        LevelUp: "LevelUp",
        PostScore: "PostScore",
        SelectContent: "SelectContent"
    };

    public videoRewardCB: ((success: boolean) => void) | null = null;
    public videoCloseCB: (() => void) | null = null;
    public PayCallback: ((success: boolean, index: number) => void) | null = null;

    public login(callback?: (result: ILoginResult) => void): void {
        if ((cc.sys.isNative && cc.sys.OS.IOS === cc.sys.os) || 
            (cc.sys.isNative && cc.sys.OS.ANDROID === cc.sys.os) || 
            callback) {
            callback?.({ code: 0, wxcode: "qqq" });
        }
    }

    public launchInfo(): object {
        return {};
    }

    public exitMiniProgram(): void {}

    public startLoading(): boolean {
        return true;
    }

    public onLoading(): void {}

    public authenticLogin(callback?: (success: boolean) => void): void {
        callback?.(true);
    }

    public hideAuthenticLoginBtn(): void {}

    public createFeedbackButton(): void {}

    public setFeedbackButtonVisible(): void {}

    public openCustomerServiceConversation(): void {}

    public authorize(): void {}

    public isAuthorize(callback?: (authorized: boolean) => void): void {
        callback?.(true);
    }

    public destroyButton(): void {}

    public onShow(): void {}

    public onHide(): void {}

    public onShare(callback: { success: (success: boolean) => void }): void {
        callback.success(true);
    }

    public isSharing(): void {}

    public navigateToMiniProgram(): void {}

    public createBannerAd(): void {
        console.log("=============================================【展示Banner广告】");
        if (window.FBInstant) {
            FBAdManager.showBannerAsync().then(() => {
                console.log("显示Banner广告: 成功");
            }).catch(() => {
                console.log("显示Banner广告: 失败，原因: ");
            });
        }
    }

    public closeBannerAd(): void {
        console.log("closeBannerAd");
        if (window.FBInstant) {
            FBAdManager.hideBannerAsync().then(() => {
                console.log("隐藏Banner广告: 成功");
            }).catch(() => {
                console.log("隐藏Banner广告: 失败，原因: ");
            });
        }
    }

    public initRewardedVideoAd(): void {}

    public preloadRewardedVideoAd(): void {}

    public createRewardedVideoAd(id = "", successCallback?: (success: boolean) => void): void {
        console.log("createRewardedVideoAd");
        console.log("createRewardedVideoAd~~~~~~~~~~~~~~~~~~~~~~~");
        
        if (window.FBInstant) {
            if (!FBAdManager.isRewardedVideoReady()) {
                console.log("视频没有准备好");
                this.showToast("ad is not ready");
                return;
            }
            
            AudioMgr.instance.stopMusic();
            FBAdManager.showRewardedVideo().then(() => {
                console.log("播放激励视频广告: 成功");
                successCallback?.(true);
            }).catch((error: any) => {
                console.log("播放激励视频广告: 失败，原因: " + error.message);
                successCallback?.(false);
                this.showToast(error.message);
                if (AudioMgr.instance.instance.isAudioEnalbe()) {
                    AudioMgr.instance.playMusic(null, true);
                }
            });
        } else {
            successCallback?.(true);
        }
    }

    public preloadedInterstitialAd(): void {}

    public showInsertAd(): void {
        if (window.FBInstant) {
            if (FBAdManager.isInterstitialAdReady()) {
                FBAdManager.showInterstitialAd().then(() => {
                    console.log("播放插屏广告: 成功");
                }).catch((error: any) => {
                    console.log("播放插屏广告: 失败，原因: " + error.message);
                });
            } else {
                console.log("插屏没有准备好");
            }
        }
    }

    public canCreateShortcutAsync(): void {
        console.log("canCreateShortcutAsync~~~~~~~~~~~~~~~~~~~~~~~");
        if (window.FBInstant) {
            console.info("Try Create shortcut");
            FBInstant.canCreateShortcutAsync().then((canCreate: boolean) => {
                console.info("canShortcutAsync: ", canCreate);
                if (canCreate) {
                    FBInstant.createShortcutAsync().then(() => {
                        console.info("Call createShortcutAsync done");
                    }).catch((error: any) => {
                        console.warn("Call createShortcutAsync Failed: ", error);
                    });
                }
            }).catch((error: any) => {
                console.info("canShortcutAsync Failed: ", error);
            });
        }
    }

    public shareAsync(): void {
        console.log("shareAsync~~~~~~~~~~~~~~~~~~~~~~~");
        if (window.FBInstant) {
            FBInstant.shareAsync({
                intent: "SHARE",
                image: (window as any).fbImage,
                text: "happy games!",
                data: {}
            }).then(() => {});
        }
    }

    public payProduct(): void {}

    public showInsertAdStrategy1(): void {}

    public isForceVideo(): boolean {
        const config = this.remoteConfig;
        console.log("isForceVideo  remoteData ======= ", JSON.stringify(config));
        return config.AutoForceVideo;
    }

    public showToast(text: string): void {
        PrefabMgr.instance.loadPrefab("prefab/common/toast", (prefab: any) => {
            if (prefab) {
                const canvas = cc.director.getScene()?.getChildByName("cc.Canvas");
                if (canvas?.getChildByName("toast")) {
                    return;
                }
                
                const toast = cc.instantiate(prefab);
                toast.zIndex = Number.MAX_VALUE;
                toast.name = "toast";
                toast.parent = cc.Canvas.instance.node;
                toast.getComponent("Toast").setInfoLabelText(text);
            }
        });
    }

    public showVideoToast(callback: () => void): void {
        PrefabMgr.instance.loadPrefab("prefab/common/videoToast", (prefab: any) => {
            if (prefab) {
                const canvas = cc.director.getScene()?.getChildByName("cc.Canvas");
                if (canvas?.getChildByName("videotoast")) {
                    return;
                }
                
                const videoToast = cc.instantiate(prefab);
                videoToast.zIndex = 90001;
                videoToast.name = "videotoast";
                videoToast.parent = cc.Canvas.instance.node;
                videoToast.getComponent("VideoToast").setCallFunc(callback);
            }
        });
    }

    public logEvent(eventType: string, ...args: any[]): void {
        console.log("logEvent eventType = " + eventType + "     " + JSON.stringify(args));
    }

    public vibrateShort(): void {}

    public vibrateLong(): void {}

    public destroyFeedBackBtn(): void {}

    public setUserCloudStorage(): void {}

    public getOpenDataContext(): any {}

    public postMessage(): void {}

    public getSystemInfoSync(): ISystemInfo {
        return {
            brand: "PC",
            model: "web",
            benchmarkLevel: 100
        };
    }

    public showLoading(text: string = ""): void {}

    public hideLoading(): void {}

    public createVideo(): void {}

    public videoHide(): void {}

    public GetAndroidId(): string {
        return "";
    }

    public GetSystemModel(): string {
        return "";
    }

    public showMarket(): void {}
}

// Global callbacks
(window as any).cc._My_Reward_video_CB = function(success: boolean) {
    if (Platform.instance && Platform.instance.videoRewardCB) {
        console.log(" JS  get  reward ================== ", success);
        Platform.instance.videoRewardCB(success);
        Platform.instance.videoRewardCB = null;
    }
};

(window as any).cc._My_Reward_video_Close_CB = function() {
    if (Platform.instance && Platform.instance.videoCloseCB) {
        console.log(" JS  video  close ================== ");
        Platform.instance.videoCloseCB();
        Platform.instance.videoCloseCB = null;
    }
};

(window as any).cc._My_Pay_CB = function(success: boolean, index: number) {
    if (Platform.instance) {
        console.log(" JS  _My_Pay_CB ==================1111 ");
        if (Platform.instance.PayCallback) {
            console.log(" JS  _My_Pay_CB ================== 222   ", success, index);
            Platform.instance.PayCallback(success, index);
        } else {
            Platform.instance.isSupplementIndex = index;
        }
    }
};

(window as any).cc._My_Remote_Config_CB = function(jsonStr: string) {
    if (Platform.instance && (jsonStr != null || jsonStr !== "")) {
        console.log(" JS  _My_Remote_Config_CB =================jsonStr =  ", jsonStr);
        const config = JSON.parse(jsonStr);
        if (config[Platform.instance.version]) {
            Platform.instance.remoteConfig = config[Platform.instance.version];
        }
    }
};

export { Platform };
