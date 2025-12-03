const { ccclass, property } = cc._decorator;
import { GameSDK } from "./GameSDK";

interface AdEvent {
    adId: string;
    type?: number;
    success?: boolean;
    bannerAdId?: string;
    position?: any;
    interstitialAdId?: string;
    style?: any;
    videoAdId?: string;
    screenOrientation?: any;
}

interface AdCallbacks {
    onLoad?: (event: AdEvent) => void;
    onError?: (event: AdEvent) => void;
    onResize?: (event: AdEvent) => void;
    onClose?: (event: AdEvent) => void;
    mHandler?: (success: boolean) => void;
}

interface BannerAd extends AdCallbacks {
    adId: string;
    show(): Promise<void>;
    hide(): void;
    destroy(): void;
    offLoad(callback: (event: AdEvent) => void): void;
    offError(callback: (event: AdEvent) => void): void;
    offResize(callback: (event: AdEvent) => void): void;
}

interface InterstitialAd extends AdCallbacks {
    adId: string;
    show(): Promise<void>;
    hide(): void;
    destroy(): void;
    offLoad(callback: (event: AdEvent) => void): void;
    offError(callback: (event: AdEvent) => void): void;
    offResize(callback: (event: AdEvent) => void): void;
}

interface VideoAd extends AdCallbacks {
    adId: string;
    show(): Promise<void>;
    hide(): void;
    destroy(): void;
    offLoad(callback: (event: AdEvent) => void): void;
    offError(callback: (event: AdEvent) => void): void;
    offClose(callback: (event: AdEvent) => void): void;
}

@ccclass
export class AdSDK{
    public static instance: AdSDK = new AdSDK();
    
    private bannerAds: { [key: string]: BannerAd } = {};
    private interstitialAds: { [key: string]: InterstitialAd } = {};
    private videoAds: { [key: string]: VideoAd } = {};

    constructor() {
        this.init();
    }

    public init(): void {
        const self = this;

        GameSDK.instance.registerCallback("ad_banner_onLoad", (e: AdEvent) => {
            const ad = self.bannerAds[e.adId];
            ad && ad.onLoad && ad.onLoad(e);
        });

        GameSDK.instance.registerCallback("ad_banner_onError", (e: AdEvent) => {
            const ad = self.bannerAds[e.adId];
            ad && ad.onError && ad.onError(e);
        });

        GameSDK.instance.registerCallback("ad_banner_onResize", (e: AdEvent) => {
            const ad = self.bannerAds[e.adId];
            ad && ad.onResize && ad.onResize(e);
        });

        GameSDK.instance.registerCallback("ad_interstitial_onLoad", (e: AdEvent) => {
            const ad = self.interstitialAds[e.adId];
            ad && ad.onLoad && ad.onLoad(e);
        });

        GameSDK.instance.registerCallback("ad_interstitial_onError", (e: AdEvent) => {
            const ad = self.interstitialAds[e.adId];
            ad && ad.onError && ad.onError(e);
        });

        GameSDK.instance.registerCallback("ad_interstitial_onResize", (e: AdEvent) => {
            const ad = self.interstitialAds[e.adId];
            ad && ad.onResize && ad.onResize(e);
        });

        GameSDK.instance.registerCallback("ad_rewardedVideo_onLoad", (e: AdEvent) => {
            const ad = self.videoAds[e.adId];
            ad && ad.onLoad && ad.onLoad(e);
        });

        GameSDK.instance.registerCallback("ad_rewardedVideo_onError", (e: AdEvent) => {
            const ad = self.videoAds[e.adId];
            ad && ad.onError && ad.onError(e);
        });

        GameSDK.instance.registerCallback("ad_rewardedVideo_onClose", (e: AdEvent) => {
            const ad = self.videoAds[e.adId];
            ad && ad.onClose && ad.onClose(e);
        });

        GameSDK.instance.registerCallback("ad_onShow", (e: AdEvent) => {
            if (e.type === 1) {
                const ad = self.bannerAds[e.adId];
                ad && ad.mHandler && ad.mHandler(!!e.success);
            } else if (e.type === 2) {
                const ad = self.interstitialAds[e.adId];
                ad && ad.mHandler && ad.mHandler(!!e.success);
            } else if (e.type === 3) {
                const ad = self.videoAds[e.adId];
                ad && ad.mHandler && ad.mHandler(!!e.success);
            }
        });
    }

    public createBannerAd(adId: string, bannerAdId: string, position: any): BannerAd {
        const self = this;
        const ad: BannerAd = {
            adId: adId
        } as BannerAd;

        const createData = {
            adId: adId,
            bannerAdId: bannerAdId,
            position: position
        };

        GameSDK.instance.callNative("ad_banner_create", createData);

        ad.show = function(): Promise<void> {
            const showData = { adId: adId };
            GameSDK.instance.callNative("ad_banner_show", showData);
            
            return new Promise<void>((resolve, reject) => {
                self.bannerAds[adId].mHandler = (success: boolean) => {
                    success ? resolve() : reject();
                };
            });
        };

        ad.hide = function(): void {
            const hideData = { adId: adId };
            GameSDK.instance.callNative("ad_banner_hide", hideData);
        };

        ad.destroy = function(): void {
            const destroyData = { adId: adId };
            self.bannerAds[adId] = null as any;
            GameSDK.instance.callNative("ad_banner_destroy", destroyData);
        };

        ad.onLoad = function(callback: (event: AdEvent) => void): void {
            (ad as any).onLoad = callback;
        };

        ad.onError = function(callback: (event: AdEvent) => void): void {
            (ad as any).onError = callback;
        };

        ad.onResize = function(callback: (event: AdEvent) => void): void {
            (ad as any).onResize = callback;
        };

        ad.offLoad = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onLoad === callback) {
                (ad as any).onLoad = null;
            }
        };

        ad.offError = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onError === callback) {
                (ad as any).onError = null;
            }
        };

        ad.offResize = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onResize === callback) {
                (ad as any).onResize = null;
            }
        };

        self.bannerAds[adId] = ad;
        return ad;
    }

    public createInterstitialAd(adId: string, interstitialAdId: string, style: any): InterstitialAd {
        const self = this;
        const ad: InterstitialAd = {
            adId: adId
        } as InterstitialAd;

        const createData = {
            adId: adId,
            interstitialAdId: interstitialAdId,
            style: style
        };

        GameSDK.instance.callNative("ad_interstitial_create", createData);

        ad.show = function(): Promise<void> {
            const showData = { adId: adId };
            GameSDK.instance.callNative("ad_interstitial_show", showData);
            
            return new Promise<void>((resolve, reject) => {
                self.interstitialAds[adId].mHandler = (success: boolean) => {
                    success ? resolve() : reject();
                };
            });
        };

        ad.hide = function(): void {
            const hideData = { adId: adId };
            GameSDK.instance.callNative("ad_interstitial_hide", hideData);
        };

        ad.destroy = function(): void {
            const destroyData = { adId: adId };
            self.interstitialAds[adId] = null as any;
            GameSDK.instance.callNative("ad_interstitial_destroy", destroyData);
        };

        ad.onLoad = function(callback: (event: AdEvent) => void): void {
            (ad as any).onLoad = callback;
        };

        ad.onError = function(callback: (event: AdEvent) => void): void {
            (ad as any).onError = callback;
        };

        ad.onResize = function(callback: (event: AdEvent) => void): void {
            (ad as any).onResize = callback;
        };

        ad.offLoad = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onLoad === callback) {
                (ad as any).onLoad = null;
            }
        };

        ad.offError = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onError === callback) {
                (ad as any).onError = null;
            }
        };

        ad.offResize = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onResize === callback) {
                (ad as any).onResize = null;
            }
        };

        self.interstitialAds[adId] = ad;
        return ad;
    }

    public createRewardedVideoAd(adId: string, videoAdId: string, screenOrientation: any): VideoAd {
        const self = this;
        const ad: VideoAd = {
            adId: adId
        } as VideoAd;

        const createData = {
            adId: adId,
            videoAdId: videoAdId,
            screenOrientation: screenOrientation
        };

        GameSDK.instance.callNative("ad_rewardedVideo_create", createData);

        ad.show = function(): Promise<void> {
            const showData = { adId: adId };
            GameSDK.instance.callNative("ad_rewardedVideo_show", showData);
            
            return new Promise<void>((resolve, reject) => {
                self.videoAds[adId].mHandler = (success: boolean) => {
                    success ? resolve() : reject();
                };
            });
        };

        ad.hide = function(): void {
            const hideData = { adId: adId };
            GameSDK.instance.callNative("ad_rewardedVideo_hide", hideData);
        };

        ad.destroy = function(): void {
            const destroyData = { adId: adId };
            self.videoAds[adId] = null as any;
            GameSDK.instance.callNative("ad_rewardedVideo_destroy", destroyData);
        };

        ad.onLoad = function(callback: (event: AdEvent) => void): void {
            (ad as any).onLoad = callback;
        };

        ad.onError = function(callback: (event: AdEvent) => void): void {
            (ad as any).onError = callback;
        };

        ad.onClose = function(callback: (event: AdEvent) => void): void {
            (ad as any).onClose = callback;
        };

        ad.offLoad = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onLoad === callback) {
                (ad as any).onLoad = null;
            }
        };

        ad.offError = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onError === callback) {
                (ad as any).onError = null;
            }
        };

        ad.offClose = function(callback: (event: AdEvent) => void): void {
            if ((ad as any).onClose === callback) {
                (ad as any).onClose = null;
            }
        };

        self.videoAds[adId] = ad;
        return ad;
    }
}