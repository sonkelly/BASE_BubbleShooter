const { ccclass, property } = cc._decorator;

enum AdType {
    INTERSTITIAL = 0,
    REWARDED_VIDEO = 1,
    BANNER = 2
}

enum AdState {
    NONE = 0,
    NEW = 1,
    LOADING = 2,
    LOADED = 3,
    PLAYING = 4
}

function getStateName(state: AdState): string {
    switch (state) {
        case AdState.NEW: return "NEW";
        case AdState.LOADING: return "LOADING";
        case AdState.LOADED: return "LOADED";
        case AdState.PLAYING: return "PLAYING";
        default: return "NONE";
    }
}

function delay(t: number, callback?: Function): Promise<void> {
    return new Promise(resolve => {
        setTimeout(() => {
            callback?.();
            resolve();
        }, t * 1000);
    });
}

function getValue<T>(obj: any, key: string, defaultValue: T): T {
    return obj && obj[key] !== undefined ? obj[key] : defaultValue;
}

class RefreshTimer {
    private _lastShowTime: number = 0;
    private _refreshInterval: number = 0;

    constructor(refreshInterval: number, delayForFirstAd: number = 0) {
        this._refreshInterval = refreshInterval > 0 ? refreshInterval : 0;
        this._lastShowTime = 0;
        if (delayForFirstAd > 0) {
            this._lastShowTime = Date.now() + delayForFirstAd * 1000 - this._refreshInterval * 1000;
        }
    }

    isReadyToRefresh(): boolean {
        return this.getNextRefreshInterval() <= 0;
    }

    getNextRefreshInterval(): number {
        let interval = 0;
        if (this._refreshInterval > 0 && this._lastShowTime > 0) {
            const now = Date.now();
            interval = this._refreshInterval - (now - this._lastShowTime) / 1000;
        }
        return interval;
    }

    updateLastShowTime(): void {
        this._lastShowTime = Date.now();
    }
}

class BaseAd {
    protected _adId: string;
    protected _state: AdState = AdState.NONE;
    protected _type: AdType;
    protected _sharedTimer: RefreshTimer;
    protected _maxLoadError: number = 0;
    protected _errorCounter: number = 0;
    protected _fatalError: boolean = false;

    constructor(adId: string, type: AdType, sharedTimer: RefreshTimer, options?: any) {
        this._adId = adId;
        this._state = AdState.NONE;
        this._type = type;
        this._sharedTimer = sharedTimer;
        this._fatalError = false;
        console.assert(!!sharedTimer, "sharedTimer is invalid", sharedTimer);
        this._maxLoadError = getValue(options, "maxLoadError", 0);
    }

    getStateName(): string {
        return getStateName(this._state);
    }

    getAdTypeName(): string {
        switch (this._type) {
            case AdType.INTERSTITIAL: return "插屏广告";
            case AdType.REWARDED_VIDEO: return "激励视频广告";
            case AdType.BANNER: return "Banner";
            default: return "UNKNOWN";
        }
    }

    getInfo(): string {
        return `[${this.getAdTypeName()}:${this._adId}:${this.getStateName()}]`;
    }

    isReadyToRefresh(): boolean {
        return this._sharedTimer.isReadyToRefresh();
    }

    getNextRefreshInterval(): number {
        return this._sharedTimer.getNextRefreshInterval();
    }

    updateLastShowTime(): void {
        this._sharedTimer.updateLastShowTime();
    }

    increaseErrorCounter(): void {
        this._errorCounter++;
    }

    resetErrorCounter(): void {
        this._errorCounter = 0;
    }

    setFatalError(): void {
        this._fatalError = true;
    }

    isErrorTooMany(): boolean {
        return this._fatalError || (this._maxLoadError > 0 && this._errorCounter >= this._maxLoadError);
    }
}

class InterstitialAd extends BaseAd {
    private _adInstance: any = null;
    private _autoLoadOnPlay: boolean;

    constructor(adId: string, sharedTimer: RefreshTimer, options?: any) {
        super(adId, AdType.INTERSTITIAL, sharedTimer, options);
        this._autoLoadOnPlay = getValue(options, "autoLoadOnPlay", false);
    }

    async loadAsync(): Promise<boolean> {
        if (this._adInstance !== null) {
            return false;
        }

        if (this._state !== AdState.NONE) {
            console.log(`当前状态未满足加载条件, 正在获取广告对象: ${this.getInfo()}`);
            return false;
        }

        if (this._state === AdState.NONE) {
            this._state = AdState.NEW;
            console.log(`获取广告对象: ${this.getInfo()}`);
            this._adInstance = await this.createAdInstanceAsync();
        }

        if (this._state !== AdState.NEW) {
            console.log(`当前状态未满足加载条件: ${this.getInfo()}`);
            if (this._state === AdState.LOADING) {
                console.log(`广告正在加载中，不要重复加载${this.getInfo()}`);
                throw { code: "AD_IS_LOADING", message: "广告正在加载" };
            }
            throw { code: "NOT_READY_FOR_LOAD", message: "当前状态不允许再次加载" };
        }

        if (this.isErrorTooMany()) {
            console.log(`太多错误，停止加载: ${this.getInfo()}`);
            throw { code: "TOO_MANY_ERRORS", message: "太多错误, 停止操作" };
        }

        try {
            this._state = AdState.LOADING;
            console.log(`开始加载广告: ${this.getInfo()}`);
            await this._adInstance.loadAsync();
            this._state = AdState.LOADED;
            this.resetErrorCounter();
            console.log(`广告加载成功: ${this.getInfo()}`);
            return true;
        } catch (error) {
            console.error(`广告加载失败: ${this.getInfo()}`, error);
            if (error.code === "ADS_NO_FILL") {
                console.error(`广告无法填充，不再继续请求: ${this.getInfo()}`);
                this.setFatalError();
            } else {
                this.increaseErrorCounter();
                this._state = AdState.NEW;
                const delayTime = 10 * this._errorCounter + 1;
                console.log(`延迟${delayTime}秒后, 自动重新加载: ${this.getInfo()}`);
                delay(delayTime, this.loadAsync.bind(this));
            }
            throw error;
        }
    }

    async createAdInstanceAsync(): Promise<any> {
        return await FBInstant.getInterstitialAdAsync(this._adId);
    }

    isReady(): boolean {
        return this._adInstance !== null && this._state === AdState.LOADED;
    }

    async showAsync(): Promise<boolean> {
        if (!this.isReady()) {
            console.log(`当前状态未满足播放条件: ${this.getInfo()}`);
            if (this._state === AdState.PLAYING) {
                throw { code: "AD_IS_PLAYING", message: "广告正在播放" };
            }
            throw { code: "NOT_READY_FOR_PLAYING", message: "没有可以播放的广告" };
        }

        if (!this.isReadyToRefresh()) {
            console.log(`播放太频繁，还需间隔${this.getNextRefreshInterval()} 秒: ${this.getInfo()}`);
            throw { code: "TOO_FAST_SHOW", message: "广告播放太频繁" };
        }

        try {
            this._state = AdState.PLAYING;
            console.log(`开始播放广告: ${this.getInfo()}`);
            await this._adInstance.showAsync();
            console.log(`播放广告完成: ${this.getInfo()}`);
            this._adInstance = null;
            this._state = AdState.NONE;
            this.updateLastShowTime();
            
            if (this._autoLoadOnPlay) {
                console.log(`延迟1秒后, 自动重新加载: ${this.getInfo()}`);
                delay(1, this.loadAsync.bind(this));
            }
            return true;
        } catch (error) {
            console.log(`播放广告失败: ${this.getInfo()}`, error);
            if (error.code === "RATE_LIMITED") {
                this._state = AdState.LOADED;
            } else {
                this._adInstance = null;
                this._state = AdState.NONE;
                if (this._autoLoadOnPlay) {
                    console.log(`延迟1秒后, 自动重新加载: ${this.getInfo()}`);
                    delay(1, this.loadAsync.bind(this));
                }
            }
            throw error;
        }
    }
}

class RewardedVideoAd extends BaseAd {
    private _adInstance: any = null;
    private _autoLoadOnPlay: boolean;

    constructor(adId: string, sharedTimer: RefreshTimer, options?: any) {
        super(adId, AdType.REWARDED_VIDEO, sharedTimer, options);
        this._autoLoadOnPlay = getValue(options, "autoLoadOnPlay", false);
    }

    async loadAsync(): Promise<boolean> {
        if (this._adInstance !== null) {
            return false;
        }

        if (this._state !== AdState.NONE) {
            console.log(`当前状态未满足加载条件, 正在获取广告对象: ${this.getInfo()}`);
            return false;
        }

        if (this._state === AdState.NONE) {
            this._state = AdState.NEW;
            console.log(`获取广告对象: ${this.getInfo()}`);
            this._adInstance = await this.createAdInstanceAsync();
        }

        if (this._state !== AdState.NEW) {
            console.log(`当前状态未满足加载条件: ${this.getInfo()}`);
            if (this._state === AdState.LOADING) {
                console.log(`广告正在加载中，不要重复加载${this.getInfo()}`);
                throw { code: "AD_IS_LOADING", message: "广告正在加载" };
            }
            throw { code: "NOT_READY_FOR_LOAD", message: "当前状态不允许再次加载" };
        }

        if (this.isErrorTooMany()) {
            console.log(`太多错误，停止加载: ${this.getInfo()}`);
            throw { code: "TOO_MANY_ERRORS", message: "太多错误, 停止操作" };
        }

        try {
            this._state = AdState.LOADING;
            console.log(`开始加载广告: ${this.getInfo()}`);
            await this._adInstance.loadAsync();
            this._state = AdState.LOADED;
            this.resetErrorCounter();
            console.log(`广告加载成功: ${this.getInfo()}`);
            return true;
        } catch (error) {
            console.error(`广告加载失败: ${this.getInfo()}`, error);
            if (error.code === "ADS_NO_FILL") {
                console.error(`广告无法填充，不再继续请求: ${this.getInfo()}`);
                this.setFatalError();
            } else {
                this.increaseErrorCounter();
                this._state = AdState.NEW;
                const delayTime = 10 * this._errorCounter + 1;
                console.log(`延迟${delayTime}秒后, 自动重新加载: ${this.getInfo()}`);
                delay(delayTime, this.loadAsync.bind(this));
            }
            throw error;
        }
    }

    async createAdInstanceAsync(): Promise<any> {
        return await FBInstant.getRewardedVideoAsync(this._adId);
    }

    isReady(): boolean {
        return this._adInstance !== null && this._state === AdState.LOADED;
    }

    async showAsync(): Promise<boolean> {
        if (!this.isReady()) {
            console.log(`当前状态未满足播放条件: ${this.getInfo()}`);
            if (this._state === AdState.PLAYING) {
                throw { code: "AD_IS_PLAYING", message: "广告正在播放" };
            }
            throw { code: "NOT_READY_FOR_PLAYING", message: "没有可以播放的广告" };
        }

        if (!this.isReadyToRefresh()) {
            console.log(`播放太频繁，还需间隔${this.getNextRefreshInterval()} 秒: ${this.getInfo()}`);
            throw { code: "TOO_FAST_SHOW", message: "广告播放太频繁" };
        }

        try {
            this._state = AdState.PLAYING;
            console.log(`开始播放广告: ${this.getInfo()}`);
            await this._adInstance.showAsync();
            console.log(`播放广告完成: ${this.getInfo()}`);
            this._adInstance = null;
            this._state = AdState.NONE;
            this.updateLastShowTime();
            
            if (this._autoLoadOnPlay) {
                console.log(`延迟1秒后, 自动重新加载: ${this.getInfo()}`);
                delay(1, this.loadAsync.bind(this));
            }
            return true;
        } catch (error) {
            console.log(`播放广告失败: ${this.getInfo()}`, error);
            if (error.code === "RATE_LIMITED") {
                this._state = AdState.LOADED;
            } else {
                this._adInstance = null;
                this._state = AdState.NONE;
                if (this._autoLoadOnPlay) {
                    console.log(`延迟1秒后, 自动重新加载: ${this.getInfo()}`);
                    delay(1, this.loadAsync.bind(this));
                }
            }
            throw error;
        }
    }
}

class BannerAd extends BaseAd {
    constructor(adId: string, sharedTimer: RefreshTimer, options?: any) {
        super(adId, AdType.BANNER, sharedTimer, options);
    }

    async showAsync(): Promise<void> {
        if (!this.isReadyToRefresh()) {
            console.log(`播放太频繁，还需间隔${this.getNextRefreshInterval()} 秒: ${this.getInfo()}`);
            throw { code: "TOO_FAST_SHOW", message: "广告播放太频繁" };
        }

        if (this.isErrorTooMany()) {
            console.log(`太多错误，停止加载: ${this.getInfo()}`);
            throw { code: "TOO_MANY_ERRORS", message: "太多错误, 停止操作" };
        }

        try {
            this._state = AdState.PLAYING;
            console.log(`开始显示广告: ${this.getInfo()}`);
            await FBInstant.loadBannerAdAsync(this._adId);
            console.log(`显示广告成功: ${this.getInfo()}`);
            this.updateLastShowTime();
            this.resetErrorCounter();
        } catch (error) {
            console.error(`显示广告失败: ${this.getInfo()}`, error);
            if (error.code === "RATE_LIMITED") {
                // Do nothing
            } else if (error.code === "ADS_NO_FILL") {
                console.error(`广告无法填充，不再继续请求: ${this.getInfo()}`);
                this.setFatalError();
            } else {
                this.increaseErrorCounter();
            }
            throw error;
        }
    }

    async hideAsync(): Promise<void> {
        if (this._state !== AdState.PLAYING) {
            console.log(`广告没有在播放中: ${this.getInfo()}`);
            throw { code: "NOT_PLAYING", message: "广告没有播放" };
        }

        try {
            console.log(`隐藏广告: ${this.getInfo()}`);
            await FBInstant.hideBannerAdAsync();
            this._state = AdState.NONE;
        } catch (error) {
            console.error(`隐藏广告失败: ${this.getInfo()}`, error);
            throw error;
        }
    }
}

@ccclass
export default class FBAdManager {
    private static _interstitialAds: InterstitialAd[] = [];
    private static _rewardedVideos: RewardedVideoAd[] = [];
    private static _banners: BannerAd[] = [];
    private static _interstitialTimer: RefreshTimer | null = null;
    private static _rewardedVideoTimer: RefreshTimer | null = null;
    private static _bannerTimer: RefreshTimer | null = null;
    private static _bannerSupport: boolean | undefined;

    private static readonly defaultInterstitialOption = {
        autoLoadOnPlay: true,
        maxLoadError: 3
    };

    private static readonly defaultRewardedVideoOption = {
        autoLoadOnPlay: true,
        maxLoadError: 3
    };

    private static readonly defaultBannerOption = {
        autoLoadOnPlay: true,
        maxLoadError: 1
    };

    private static readonly defaultInterstitialTimerOption = {
        refreshInterval: 40,
        delayForFirstAd: 30
    };

    private static readonly defaultRewardedVideoTimerOption = {
        refreshInterval: 0,
        delayForFirstAd: 0
    };

    private static readonly defaultBannerTimerOption = {
        refreshInterval: 40,
        delayForFirstAd: 0
    };

    static getVersion(): string {
        return "1.0.2";
    }

    static AnalyticsInit(): void {
        FBInstant.initializeAsync();
        (window as any).gtag("event", "fb_inited");
        
        FBInstant.getEntryPointAsync().then((entryPoint: string) => {
            console.info("Entry Point: ", entryPoint);
            (window as any).gtag("event", "fb_entrypoint", { entrypoint: entryPoint });
            console.log("【记录启动来源】");
        });

        const contextType = FBInstant.context.getType();
        (window as any).gtag("event", "fb_context", { type: contextType });

        FBInstant.startGameAsync().then(() => {
            (window as any).gtag("event", "fb_started");
            console.log("【记录fb游戏启动事件】");
        });
    }

    static addInterstitial(adId: string, count: number = 3): number {
        if (!this._interstitialTimer) {
            this._interstitialTimer = new RefreshTimer(
                this.defaultInterstitialTimerOption.refreshInterval,
                this.defaultInterstitialTimerOption.delayForFirstAd
            );
        }

        for (let i = 0; i < count; i++) {
            if (this._interstitialAds.length >= 3) {
                console.log(`添加插屏广告失败, 超出限制: ${this._interstitialAds.length}`, adId);
                throw { code: "EXCEED_MAX_AD_INSTANCE", message: "广告对象不允许超过 3" };
            }

            const ad = new InterstitialAd(adId, this._interstitialTimer, this.defaultInterstitialOption);
            this._interstitialAds.push(ad);
            console.log(`添加插屏广告: ${adId}`, `count: ${this._interstitialAds.length}`);
        }

        return this._interstitialAds.length;
    }

    static addRewardedVideo(adId: string, count: number = 3): number {
        if (!this._rewardedVideoTimer) {
            this._rewardedVideoTimer = new RefreshTimer(
                this.defaultRewardedVideoTimerOption.refreshInterval,
                this.defaultRewardedVideoTimerOption.delayForFirstAd
            );
        }

        for (let i = 0; i < count; i++) {
            if (this._rewardedVideos.length >= 3) {
                console.log(`添加激励视频广告失败, 超出限制: ${this._rewardedVideos.length}`, adId);
                throw { code: "EXCEED_MAX_AD_INSTANCE", message: "广告对象不允许超过 3" };
            }

            const ad = new RewardedVideoAd(adId, this._rewardedVideoTimer, this.defaultRewardedVideoOption);
            this._rewardedVideos.push(ad);
            console.log(`添加激励视频广告: ${adId}`, `count: ${this._rewardedVideos.length}`);
        }

        return this._rewardedVideos.length;
    }

    static addBanner(adId: string): BannerAd {
        if (!this._bannerTimer) {
            this._bannerTimer = new RefreshTimer(
                this.defaultBannerTimerOption.refreshInterval,
                this.defaultBannerTimerOption.delayForFirstAd
            );
        }

        const ad = new BannerAd(adId, this._bannerTimer, this.defaultBannerOption);
        this._banners.push(ad);
        console.log(`添加Banner广告: ${adId}`, `count: ${this._banners.length}`);
        return ad;
    }

    static async loadAll(): Promise<void> {
        console.log(`初始化广告队列`);
        return await this.loadAllAsync();
    }

    static async loadAllAsync(): Promise<void> {
        console.log(`FBAdManager Version: ${this.getVersion()}`);
        console.log(`初始化广告队列`);

        // Load rewarded videos
        for (let i = 0; i < this._rewardedVideos.length; i++) {
            const ad = this._rewardedVideos[i];
            if (i > 0) {
                await delay(0.1);
            }

            try {
                await ad.loadAsync();
            } catch (error) {
                // Continue loading other ads even if one fails
            }
        }

        // Load interstitial ads
        for (let i = 0; i < this._interstitialAds.length; i++) {
            const ad = this._interstitialAds[i];
            if (i > 0) {
                await delay(0.1);
            }

            try {
                await ad.loadAsync();
            } catch (error) {
                // Continue loading other ads even if one fails
            }
        }
    }

    private static _isAdReady(type: AdType): boolean {
        const ads = type === AdType.INTERSTITIAL ? this._interstitialAds : this._rewardedVideos;
        let isReady = false;

        for (const ad of ads) {
            if (ad.isReady() && ad.isReadyToRefresh()) {
                isReady = true;
                break;
            }
        }

        return isReady;
    }

    private static async _showAsync(type: AdType): Promise<boolean> {
        const ads = type === AdType.INTERSTITIAL ? this._interstitialAds : this._rewardedVideos;
        let targetAd: InterstitialAd | RewardedVideoAd | null = null;

        for (const ad of ads) {
            if (ad.isReady() && ad.isReadyToRefresh()) {
                targetAd = ad as any;
                break;
            }
        }

        if (targetAd) {
            return await targetAd.showAsync();
        }

        throw { code: "NO_READY_AD_INSTANCE", message: "没有加载完毕的广告，或者广告播放太频繁" };
    }

    static isInterstitialAdReady(): boolean {
        return this._isAdReady(AdType.INTERSTITIAL);
    }

    static async showInterstitialAd(): Promise<boolean> {
        return await this._showAsync(AdType.INTERSTITIAL);
    }

    static isRewardedVideoReady(): boolean {
        return this._isAdReady(AdType.REWARDED_VIDEO);
    }

    static async showRewardedVideo(): Promise<boolean> {
        return await this._showAsync(AdType.REWARDED_VIDEO);
    }

    static checkApiSupport(apiName: string): boolean {
        return FBInstant.getSupportedAPIs().indexOf(apiName) >= 0;
    }

    static isBannerSupport(): boolean {
        if (this._bannerSupport === undefined) {
            this._bannerSupport = this.checkApiSupport("loadBannerAdAsync");
        }
        return this._bannerSupport;
    }

    static isBannerReady(): boolean {
        if (this._banners.length <= 0) {
            throw { code: "NO_BANNER_AD", message: "没有添加Banner广告" };
        }
        return this._banners[0].isReadyToRefresh();
    }

    static async showBannerAsync(): Promise<void> {
        if (!this.isBannerSupport()) {
            throw { code: "API_NOT_SUPPORT", message: "广告接口不支持" };
        }

        if (this._banners.length <= 0) {
            throw { code: "NO_BANNER_AD", message: "没有添加Banner广告" };
        }

        return await this._banners[0].showAsync();
    }

    static async hideBannerAsync(): Promise<void> {
        if (!this.isBannerSupport()) {
            throw { code: "API_NOT_SUPPORT", message: "广告接口不支持" };
        }

        if (this._banners.length <= 0) {
            throw { code: "NO_BANNER_AD", message: "没有添加Banner广告" };
        }

        return await this._banners[0].hideAsync();
    }
}