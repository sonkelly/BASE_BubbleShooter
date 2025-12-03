import { DataManager2 } from './DataManager2';
const NewTaskConfig = [{
        id: 0,
        infoStr: "Collect 30 Stars",
        targetNum: 30,
        cNum: 0,
        isGet: 0,
        rewardId: 1001,
        rewardNum: 1,
        sceneType: "game"
    }, {
        id: 1,
        infoStr: "Use 5 Tools",
        targetNum: 5,
        cNum: 0,
        isGet: 0,
        rewardId: 1002,
        rewardNum: 1,
        sceneType: "game"
    }, {
        id: 2,
        infoStr: "Use 3 Lottery",
        targetNum: 3,
        cNum: 0,
        isGet: 0,
        rewardId: 1003,
        rewardNum: 1,
        sceneType: "turntable"
    }]
export class TaskManager2{
    private static _instance: TaskManager2;
    private taskList: any[] | null = null;

    public static get instance(): TaskManager2 {
        if (!this._instance) {
            this._instance = new TaskManager2();
        }
        return this._instance;
    }

    init(): void {
        this.getTaskList();
    }

    addTaskCNum(taskIndex: number, increment: number = 1): void {
        if (this.taskList && this.taskList[taskIndex]) {
            this.taskList[taskIndex].cNum += increment;
            this.saveTaskList();
        }
    }

    private saveTaskList(): void {
        if (this.taskList) {
            DataManager2.instance.setItem("TaskListNew", this.taskList, "Json");
        }
    }

    getTaskList(): any[] {
        if (!this.taskList) {
            this.taskList = DataManager2.instance.getItem("TaskListNew", NewTaskConfig, "Json") as any[];
        }
        return this.taskList;
    }

    reSet(): void {
        this.taskList = NewTaskConfig;
        this.saveTaskList();
    }

    isTaskRedDotShow(): boolean {
        if (!this.taskList) return false;
        
        for (const task of this.taskList) {
            if (task.isGet === 0) {
                return true;
            }
        }
        return false;
    }
}