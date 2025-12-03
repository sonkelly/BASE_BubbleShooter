const { ccclass, property } = cc._decorator;
import { GameSDK } from "./GameSDK";
import { AdSDK } from "./AdSDK";
@ccclass
export class CocosPlay extends cc.Component {
    
    onLoad(): void {
        cc.assetManager.downloader.maxConcurrency = 20;
        cc.assetManager.downloader.maxRequestsPerFrame = 20;
        cc.assetManager.downloader.limited = false;
        
        console.log("cocosplay onload~~~~~~~~~~~");
        
        GameSDK.instance.init("test11");
        AdSDK.instance.init();
        /*(dnsdk as any).init("111111", {
            cocos: {
                bannerAdId: "163048795",
                interstitialAdId: "367498152",
                rewardedVideoAdId: "196430782"
            }
        });*/
    }

    start(): void {
        // Start logic here
    }
}