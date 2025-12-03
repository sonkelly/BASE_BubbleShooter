const { ccclass, property, disallowMultiple, menu, executionOrder } = cc._decorator;

enum SelectedMode {
    NONE = 0,
    TOGGLE = 1,
    SWITCH = 2
}

@ccclass
@disallowMultiple
@menu('自定义组件/List Item')
@executionOrder(-5001)
export class ListItem extends cc.Component {
    @property({ type: cc.Sprite})
    public icon: cc.Sprite | null = null;

    @property({ type: cc.Node})
    public title: cc.Node | null = null;

    @property({ type: cc.Node })
    public skillName: cc.Node | null = null;

    @property({ type: cc.Node})
    public lock: cc.Node | null = null;

    @property({ type: cc.Button })
    public button: cc.Button | null = null;

    @property({ type: cc.Enum(SelectedMode)})
    public selectedMode: SelectedMode = SelectedMode.NONE;

    @property({ 
        type: cc.Node, 
        visible: function(this: ListItem) {
            return this.selectedMode > SelectedMode.NONE;
        }
    })
    public selectedFlag: cc.Node | null = null;

    @property({ 
        type: cc.Node, 
        visible: function(this: ListItem) {
            return this.selectedMode > SelectedMode.NONE;
        }
    })
    public selectedBg: cc.Node | null = null;

    @property({ 
        type: cc.SpriteFrame, 
        visible: function(this: ListItem) {
            return this.selectedMode > SelectedMode.NONE && this.selectedBg !== null;
        }
    })
    public selectedBgSpriteFrame: cc.SpriteFrame | null = null;

    @property({ 
        type: cc.SpriteFrame, 
        visible: function(this: ListItem) {
            return this.selectedMode > SelectedMode.NONE && this.selectedBg !== null;
        }
    })
    public _unselectedBgSpriteFrame: cc.SpriteFrame | null = null;

    @property({ 
        type: cc.SpriteFrame, 
        visible: function(this: ListItem) {
            return this.selectedMode === SelectedMode.SWITCH;
        }
    })
    public selectedSpriteFrame: cc.SpriteFrame | null = null;

    @property
    public adaptiveSize: boolean = false;

    private _selected: boolean = false;
    private _eventReg: boolean = false;
    private _btnCom: cc.Button | null = null;
    private _unselectedSpriteFrame: cc.SpriteFrame | null = null;

    public list: any = null;
    public listId: number = 0;

    public get selected(): boolean {
        return this._selected;
    }

    public set selected(value: boolean) {
        this._selected = value;
        
        if (this.selectedFlag) {
            switch (this.selectedMode) {
                case SelectedMode.TOGGLE:
                    this.selectedFlag.active = value;
                    if (this.selectedBg) {
                        this.selectedBg.active = value;
                    }
                    break;
                case SelectedMode.SWITCH:
                    const sprite = this.selectedFlag.getComponent(cc.Sprite);
                    if (sprite) {
                        sprite.spriteFrame = value ? this.selectedSpriteFrame : this._unselectedSpriteFrame;
                    }
                    break;
            }
        }

        if (this.selectedBg) {
            const sprite = this.selectedBg.getComponent(cc.Sprite);
            if (sprite) {
                sprite.spriteFrame = value ? this.selectedBgSpriteFrame : this._unselectedBgSpriteFrame;
            }
        }
    }

    public get btnCom(): cc.Button {
        if (!this._btnCom) {
            this._btnCom = this.node.getComponent(cc.Button);
        }
        return this._btnCom!;
    }

    protected onLoad(): void {
        if (this.selectedMode === SelectedMode.SWITCH && this.selectedFlag) {
            const sprite = this.selectedFlag.getComponent(cc.Sprite);
            if (sprite) {
                this._unselectedSpriteFrame = sprite.spriteFrame;
            }
        }

        if (this.selectedBg) {
            const sprite = this.selectedBg.getComponent(cc.Sprite);
            if (sprite) {
                this._unselectedBgSpriteFrame = sprite.spriteFrame;
            }
        }
    }

    protected onDestroy(): void {
        this.node.off(cc.Node.EventType.SIZE_CHANGED, this._onSizeChange, this);
    }

    private _registerEvent(): void {
        if (!this._eventReg) {
            if (this.btnCom && this.list && this.list.selectedMode > 0) {
                this.btnCom.clickEvents.unshift(this.createEvt(this, "onClickThis"));
            }
            
            if (this.adaptiveSize) {
                this.node.on(cc.Node.EventType.SIZE_CHANGED, this._onSizeChange, this);
            }
            
            this._eventReg = true;
        }
    }

    private _onSizeChange(): void {
        if (this.list && this.list._onItemAdaptive) {
            this.list._onItemAdaptive(this.node);
        }
    }

    private createEvt(target: any, handler: string, node?: cc.Node): EventHandler {
        if (!target.isValid) {
            return new EventHandler();
        }

        if (!target.comName) {
            const match = target.name.match(/\<(.*?)\>/g);
            if (match && match.length > 0) {
                target.comName = match.pop()!.replace(/\<|>/g, "");
            }
        }

        const eventHandler = new EventHandler();
        eventHandler.target = node || target.node;
        eventHandler.component = target.comName || target.constructor.name;
        eventHandler.handler = handler;

        return eventHandler;
    }

    public showAni(direction: number, callback?: () => void, removeItem?: boolean): void {
        let actions: any[] = [];
        const node = this.node;

        switch (direction) {
            case 0:
                actions = [
                    node.scaleTo(0.2, 0.7),
                    node.moveBy(0.3, 0, 2 * node.height)
                ];
                break;
            case 1:
                actions = [
                    node.scaleTo(0.2, 0.7),
                    node.moveBy(0.3, 2 * node.width, 0)
                ];
                break;
            case 2:
                actions = [
                    node.scaleTo(0.2, 0.7),
                    node.moveBy(0.3, 0, -2 * node.height)
                ];
                break;
            case 3:
                actions = [
                    node.scaleTo(0.2, 0.7),
                    node.moveBy(0.3, -2 * node.width, 0)
                ];
                break;
            default:
                actions = [node.scaleTo(0.3, 0.1)];
        }

        if (callback || removeItem) {
            actions.push(node.callFunc(() => {
                if (removeItem && this.list) {
                    this.list._delSingleItem(node);
                    for (let i = this.list.displayData.length - 1; i >= 0; i--) {
                        if (this.list.displayData[i].id === this.listId) {
                            this.list.displayData.splice(i, 1);
                            break;
                        }
                    }
                }
                if (callback) {
                    callback();
                }
            }));
        }

        node.runAction(node.sequence(actions));
    }

    public onClickThis(): void {
        if (this.list) {
            this.list.selectedId = this.listId;
        }
    }
}