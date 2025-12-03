export interface TaskConfigData {
    id: number;
    infoStr: string;
    targetNum: number;
    cNum: number;
    isGet: number;
    rewardId: number;
    rewardNum: number;
    sceneType: string;
}

export class TaskConfig {
    public static readonly config: TaskConfigData[] = [
        {
            id: 0,
            infoStr: "Collect 30 Stars",
            targetNum: 30,
            cNum: 0,
            isGet: 0,
            rewardId: 1001,
            rewardNum: 1,
            sceneType: "game"
        },
        {
            id: 1,
            infoStr: "Use 5 Tools",
            targetNum: 5,
            cNum: 0,
            isGet: 0,
            rewardId: 1002,
            rewardNum: 1,
            sceneType: "game"
        },
        {
            id: 2,
            infoStr: "Use 3 Lottery",
            targetNum: 3,
            cNum: 0,
            isGet: 0,
            rewardId: 1003,
            rewardNum: 1,
            sceneType: "turntable"
        }
    ];
}