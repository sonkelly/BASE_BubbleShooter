export class SDK {
    public static game_id: string = "";
    public static game_version: number = 1;
    public static pullCfg: boolean = true;
    public static lastPullTime: number = 0;
    public static configUrl: string = "";
    public static banner_id: string = "";
    public static video_id: string = "";
    
    private static _rewardsAdLoaded: boolean = false;
    private static _videoAd: any = null;

    public static share(): void {
        // Implementation for share function
    }

    public static showToast(): void {
        // Implementation for showToast function
    }

    public static hasVideo(): boolean {
        console.log("SDK.hasVideo");
        return this.video_id && this._videoAd && this._rewardsAdLoaded;
    }

    public static createVideo(): void {
        // Implementation for createVideo function
    }

    public static showVideo(): void {
        // Implementation for showVideo function
    }

    public static showBanner(): void {
        // Implementation for showBanner function
    }

    public static hideBanner(): void {
        // Implementation for hideBanner function
    }

    public static removeBanner(): void {
        // Implementation for removeBanner function
    }

    public static isIos(): boolean {
        return this._checkWx() && ("ios" === this.cc.sys.platform || this.cc.sys.system.indexOf("iOS") >= 0);
    }

    public static isAndroid(): boolean {
        return this._checkWx() && ("android" === this.cc.sys.platform || this.cc.sys.system.indexOf("Android") >= 0);
    }

    public static updateScore(){
        
    }
    public static isIphoneX(): boolean {
        return this._checkWx() && !!this.cc.sys.model?.match("iPhone X");
    }

    private static _checkWx(): boolean {
        // Implementation for checking WeChat environment
        return typeof wx !== 'undefined';
    }
    
}