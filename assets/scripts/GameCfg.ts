export class GameCfg {
    public static debug: number = 1;
    public static appid: string = "wx09e0d6878e04c3d8";
    public static accountId: number = 0;
    public static shareState: boolean = false;
    public static cardShopState: boolean = false;
    public static adNormalHeight: number = 0;
    public static defaultHeight: number = 170;
    public static currentdate: string = "";
    public static signDay: number[] = [1, 0, 0, 0, 0, 0, 0];
    public static plateNum: number = 0;
    public static plateDoubleNum: number = 0;
    public static totalPlateNum: number = 0;
    public static plateFreeNum: number = 1;
    public static newDayPlateMaxTimes: number = 3;
    public static isFirstInStar: boolean = true;
    public static isFirstSignOpen: boolean = true;
    public static noAdverse: boolean = false;
    public static mode: string = "endless";
    public static bannerControl: boolean = false;
    public static plateNumRecord: string = "plateNumRecord";
    public static plateDoubleNumRecord: string = "plateDoubleNumRecord";
    public static signDayRecord: string = "signDayRecord";
    public static singRecord: string = "signDaysRecord";
    public static totalPlateNumRecord: string = "totalPlateNumRecord";
    public static homeVideoRemoteInfo: any = {};
    public static endVideoRemoteInfo: any = {};
    public static videoBaseInfo: string = "";
    public static YCXPropRecord: string = "YCXPropRecord";
    public static YCXPropFreeNum: number = 1;
    public static bannerIdArr: any[] = [];
    public static videoIdArr: any[] = [];
    
    public static sharStrType: { [key: string]: string } = {
        type_1: "好友都在玩，就差你了!"
    };
    
    public static tooleDescript: { [key: string]: string } = {
        boomDes: "可畅快消除大片区域的炸弹",
        magicBassDes: "靠近都会被消除的魔力球",
        laserDes: "拥有超强穿透力的激光炮",
        flashDes: "想消哪行消哪行的闪电"
    };
    
    public static sharPicType: { [key: string]: string } = {
        type_1: "shareImg/share1.jpg"
    };
    
    public static getRewardType: { [key: string]: number } = {
        freeType: 0,
        videoType: 1,
        shareType: 2
    };
    
    public static signDayState: { [key: string]: number } = {
        unSignState: 0,
        signState: 1,
        todayState: 2,
        addSignState: 3
    };
    
    public static signDoubleNodeType: { [key: string]: number } = {
        getState: 0,
        againState: 1
    };
    
    public static signRewardArr: Array<Array<{ icon: number, type: number, num: number }>> = [
        [{ icon: 1, type: 1010, num: 15 }],
        [{ icon: 2, type: 1010, num: 20 }],
        [{ icon: 2, type: 1010, num: 20 }],
        [{ icon: 3, type: 1010, num: 25 }],
        [{ icon: 3, type: 1010, num: 25 }],
        [{ icon: 3, type: 1010, num: 25 }],
        [{ icon: 4, type: 1010, num: 30 }]
    ];
    
    public static bannerOffsetY: number = 60;
}