import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { TaskManager2 } from './TaskManager2';
import { TaskItem2 } from './TaskItem2';
import { Platform } from './Platform';
const { ccclass, property } = cc._decorator;

@ccclass
export class TaskLayer extends cc.Component {
    @property(cc.Node)
    cellLayOut: cc.Node = null;

    private _cellPre: cc.Node = null;
    private formMain: boolean = false;

    start() {
        this.initList();
        if (Platform) {
            Platform.instance.createBannerAd();
        }
    }

    onDestroy() {
        if (Platform) {
            Platform.instance.closeBannerAd();
        }
        
        if (this.formMain) {
            this.formMain = false;
            const event = new cc.Event.EventCustom('Event_OpenVideo');
            cc.director.dispatchEvent(event);
        }
        
        PaoPaoUtil.instance.hideBannerAdd();
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    private initList() {
        PrefabMgr.instance.loadPrefab('prefab/task/taskItem', (prefab: cc.Node) => {
            if (prefab) {
                this._cellPre = prefab;
                const taskList = TaskManager2.instance.getTaskList();
                
                for (const taskData of taskList) {
                    const taskItem = cc.instantiate(prefab);
                    taskItem.parent = this.cellLayOut;
                    taskItem.getComponent(TaskItem2)!.setData(taskData, this.node);
                }
            }
        });
    }

    private addCell(tasks: any[]) {
        if (!tasks || tasks.length <= 0) return;

        const taskData = tasks.shift();
        if (taskData.type !== 'share' || GameCfg.shareState) {
            const taskItem = cc.instantiate(this._cellPre);
            taskItem.name = 'taskItem';
            taskItem.parent = this.cellLayOut;
            
            const taskItemComp = taskItem.getComponent('taskItem');
            taskItemComp.updateData(taskData);
            taskItemComp.setCurRoot(this.node);
            
            this.addCell(tasks);
        } else {
            if (tasks.length > 0) {
                this.addCell(tasks);
            }
        }
    }

    private onCloseCallfunc() {
        const event = new cc.Event.EventCustom('Event_UpdateRedPoint');
        cc.director.dispatchEvent(event);
        this.node.destroy();
        AudioMgr.instance.playEffect('btn.mp3');
    }
}