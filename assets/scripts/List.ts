const { ccclass, property, disallowMultiple, menu, executionOrder, requireComponent } = cc._decorator;

import { ListItem } from "./ListItem";

export enum TemplateType {
    NODE = 1,
    PREFAB = 2,
}

export enum SlideType {
    NORMAL = 1,
    ADHERING = 2,
    PAGE = 3,
}

export enum SelectedType {
    NONE = 0,
    SINGLE = 1,
    MULT = 2,
}

@ccclass
@disallowMultiple()
@menu("自定义组件/List")
@requireComponent(cc.ScrollView)
@executionOrder(-5000)
export default class List extends cc.Component {

    @property({ type: cc.Enum(TemplateType) })
    templateType: TemplateType = TemplateType.NODE;

    @property({ type: cc.Node, visible() { return this.templateType === TemplateType.NODE; } })
    tmpNode: cc.Node = null;

    @property({ type: cc.Prefab, visible() { return this.templateType === TemplateType.PREFAB; } })
    tmpPrefab: cc.Prefab = null;

    @property()
    private _slideMode: SlideType = SlideType.NORMAL;
    @property({ type: cc.Enum(SlideType) })
    get slideMode() { return this._slideMode; }
    set slideMode(v: SlideType) { this._slideMode = v; }

    @property({ type: cc.Float, range: [0, 1, 0.1], slide: true, visible() { return this._slideMode === SlideType.PAGE; } })
    pageDistance: number = 0.3;

    @property({ type: cc.Component.EventHandler, visible() { return this._slideMode === SlideType.PAGE; } })
    pageChangeEvent: cc.Component.EventHandler = new cc.Component.EventHandler();

    @property()
    private _virtual: boolean = true;
    @property({ type: cc.Boolean })
    get virtual() { return this._virtual; }
    set virtual(v: boolean) {
        if (v != null) this._virtual = v;
        if (this._numItems !== 0) this._onScrolling();
    }

    @property({ visible() { const t = this.virtual && this.slideMode === SlideType.NORMAL; if (!t) this.cyclic = false; return t; } })
    cyclic: boolean = false;

    @property({ visible() { return this.virtual; } })
    lackCenter: boolean = false;

    @property({ visible() { const t = this.virtual && !this.lackCenter; if (!t) this.lackSlide = false; return t; } })
    lackSlide: boolean = false;

    @property({ type: cc.Integer })
    private _updateRate: number = 0;
    @property({ type: cc.Integer, range: [0, 6, 1], slide: true })
    get updateRate() { return this._updateRate; }
    set updateRate(v: number) { if (v >= 0 && v <= 6) this._updateRate = v; }

    @property({ type: cc.Integer, range: [0, 12, 1], slide: true })
    frameByFrameRenderNum: number = 0;

    @property({ type: cc.Component.EventHandler })
    renderEvent: cc.Component.EventHandler = new cc.Component.EventHandler();

    @property({ type: cc.Enum(SelectedType) })
    selectedMode: SelectedType = SelectedType.NONE;

    @property({ visible() { return this.selectedMode === SelectedType.SINGLE; } })
    repeatEventSingle: boolean = false;

    @property({ type: cc.Component.EventHandler, visible() { return this.selectedMode > SelectedType.NONE; } })
    selectedEvent: cc.Component.EventHandler = null;

    @property({ serializable: false })
    private _numItems: number = 0;

    @property()
    useCaptrue: boolean = true;

    // === Runtime fields ===
    private _selectedId: number = -1;
    private _forceUpdate: boolean = false;
    private _updateDone: boolean = true;
    private _inited: boolean = false;
    private _aniDelRuning: boolean = false;
    private _doneAfterUpdate: boolean = false;
    private _needUpdateWidget: boolean = false;
    private _numActualItems: number = 0;
    private _customSize: Record<number, number> | null = null;

    // Some internal UI states
    curPageNum: number = 0;
    adhering: boolean = false;
    private _adheringBarrier: boolean = false;
    private _cyclicNum: number = 0;

    // === Accessors ===
    get selectedId() { return this._selectedId; }
    set selectedId(id: number) {
        const self = this;
        switch (self.selectedMode) {
            case SelectedType.SINGLE:
                if (!self.repeatEventSingle && id === self._selectedId) return;
                let itemNode = self.getItemByListId(id);
                let comp: ListItem;
                self._lastSelectedId = self._selectedId >= 0 ? self._selectedId : null;
                self._selectedId = id;
                if (itemNode) {
                    comp = itemNode.getComponent(ListItem);
                    comp.selected = true;
                }
                if (self._lastSelectedId >= 0 && self._lastSelectedId !== self._selectedId) {
                    const lastNode = self.getItemByListId(self._lastSelectedId);
                    if (lastNode) lastNode.getComponent(ListItem).selected = false;
                }
                if (self.selectedEvent) {
                    cc.Component.EventHandler.emitEvents(
                        [self.selectedEvent],
                        itemNode,
                        id % self._numActualItems,
                        self._lastSelectedId == null ? null : self._lastSelectedId % self._numActualItems
                    );
                }
                break;
            case SelectedType.MULT:
                const node = self.getItemByListId(id);
                if (!node) return;
                const comp2 = node.getComponent(ListItem);
                self._lastSelectedId = self._selectedId >= 0 ? self._selectedId : null;
                self._selectedId = id;
                const newSelect = !comp2.selected;
                comp2.selected = newSelect;
                const idx = self.multSelected.indexOf(id);
                if (newSelect && idx < 0) self.multSelected.push(id);
                else if (!newSelect && idx >= 0) self.multSelected.splice(idx, 1);
                if (self.selectedEvent) {
                    cc.Component.EventHandler.emitEvents(
                        [self.selectedEvent],
                        node,
                        id % self._numActualItems,
                        self._lastSelectedId == null ? null : self._lastSelectedId % self._numActualItems,
                        newSelect
                    );
                }
                break;
        }
    }

    get numItems() { return this._numActualItems; }
    set numItems(v: number) {
        const self = this;
        if (!self.checkInited(false)) return;
        if (v == null || v < 0) return cc.error("numItems set the wrong:", v);
        self._numActualItems = self._numItems = v;
        self._forceUpdate = true;

        if (self._virtual) {
            self._resizeContent();
            if (self.cyclic) self._numItems = self._cyclicNum * self._numItems;
            self._onScrolling();
            if (!self.frameByFrameRenderNum && self.slideMode === SlideType.PAGE)
                self.curPageNum = self.nearestListId;
        } else {
            const layout = self.content.getComponent(cc.Layout);
            if (layout) layout.enabled = true;
            self._delRedundantItem();
            self.firstListId = 0;

            if (self.frameByFrameRenderNum > 0) {
                const cnt = Math.min(self.frameByFrameRenderNum, self._numItems);
                for (let i = 0; i < cnt; i++) self._createOrUpdateItem2(i);
                if (self.frameByFrameRenderNum < self._numItems) {
                    self._updateCounter = self.frameByFrameRenderNum;
                    self._updateDone = false;
                }
            } else {
                for (let i = 0; i < v; i++) self._createOrUpdateItem2(i);
                self.displayItemNum = v;
            }
        }
    }

    _scrollView : cc.ScrollView = null;
    get scrollView(): cc.ScrollView {
        return this._scrollView;
    }

    onLoad() {
        this._init()
    }
    onDestroy() {
        var t = this;
        for (t._itemTmp && t._itemTmp.isValid && t._itemTmp.destroy(),
        t.tmpNode && t.tmpNode.isValid && t.tmpNode.destroy(); t._pool.size(); )
            t._pool.get().destroy()
    }
    onEnable() {
        this._registerEvent(),
        this._init()
    }
    onDisable() {
        this._unregisterEvent()
    }
    _registerEvent() {
        const t = this;
        t.node.on(cc.Node.EventType.TOUCH_START, t._onTouchStart, t, t.useCaptrue),
        t.node.on("touch-up", t._onTouchUp, t),
        t.node.on(cc.Node.EventType.TOUCH_CANCEL, t._onTouchCancelled, t, t.useCaptrue),
        t.node.on("scroll-began", t._onScrollBegan, t, t.useCaptrue),
        t.node.on("scroll-ended", t._onScrollEnded, t, t.useCaptrue),
        t.node.on("scrolling", t._onScrolling, t, t.useCaptrue),
        t.node.on(cc.Node.EventType.SIZE_CHANGED, t._onSizeChanged, t)
    }
    _unregisterEvent() {
        const t = this;
        t.node.off(cc.Node.EventType.TOUCH_START, t._onTouchStart, t, t.useCaptrue),
        t.node.off("touch-up", t._onTouchUp, t),
        t.node.off(cc.Node.EventType.TOUCH_CANCEL, t._onTouchCancelled, t, t.useCaptrue),
        t.node.off("scroll-began", t._onScrollBegan, t, t.useCaptrue),
        t.node.off("scroll-ended", t._onScrollEnded, t, t.useCaptrue),
        t.node.off("scrolling", t._onScrolling, t, t.useCaptrue),
        t.node.off(cc.Node.EventType.SIZE_CHANGED, t._onSizeChanged, t)
    }
    _init() {
        const t = this;

        if (t._inited) return;

        t._scrollView = t.node.getComponent(cc.ScrollView);
        t.content = t._scrollView.content;

        if (!t.content) {
            cc.error(`${t.node.name}'s cc.ScrollView unset content!`);
            return;
        }

        t._layout = t.content.getComponent(cc.Layout);
        t._align = t._layout.type;
        t._resizeMode = t._layout.resizeMode;
        t._startAxis = t._layout.startAxis;
        t._topGap = t._layout.paddingTop;
        t._rightGap = t._layout.paddingRight;
        t._bottomGap = t._layout.paddingBottom;
        t._leftGap = t._layout.paddingLeft;
        t._columnGap = t._layout.spacingX;
        t._lineGap = t._layout.spacingY;
        t._colLineNum;
        t._verticalDir = t._layout.verticalDirection;
        t._horizontalDir = t._layout.horizontalDirection;

        t.setTemplateItem(cc.instantiate(
            t.templateType === TemplateType.PREFAB ? t.tmpPrefab : t.tmpNode
        ));

        if (t._slideMode === SlideType.ADHERING || t._slideMode === SlideType.PAGE) {
            t._scrollView.inertia = false;
            t._scrollView._onMouseWheel = function() {};
        }

        if (!t.virtual) {
            t.lackCenter = false;
        }

        t._lastDisplayData = [];
        t.displayData = [];
        t._pool = new cc.NodePool();
        t._forceUpdate = false;
        t._updateCounter = 0;
        t._updateDone = true;
        t.curPageNum = 0;

        if (t.cyclic) {
            t._scrollView._processAutoScrolling = this._processAutoScrolling.bind(t);
            t._scrollView._startBounceBackIfNeeded () {
                return false;
            };
        }

        switch (t._align) {
            case cc.Layout.Type.HORIZONTAL:
                switch (t._horizontalDir) {
                    case cc.Layout.HorizontalDirection.LEFT_TO_RIGHT:
                        t._alignCalcType = 1;
                        break;
                    case cc.Layout.HorizontalDirection.RIGHT_TO_LEFT:
                        t._alignCalcType = 2;
                        break;
                }
                break;

            case cc.Layout.Type.VERTICAL:
                switch (t._verticalDir) {
                    case cc.Layout.VerticalDirection.TOP_TO_BOTTOM:
                        t._alignCalcType = 3;
                        break;
                    case cc.Layout.VerticalDirection.BOTTOM_TO_TOP:
                        t._alignCalcType = 4;
                        break;
                }
                break;

            case cc.Layout.Type.GRID:
                switch (t._startAxis) {
                    case cc.Layout.AxisDirection.HORIZONTAL:
                        switch (t._verticalDir) {
                            case cc.Layout.VerticalDirection.TOP_TO_BOTTOM:
                                t._alignCalcType = 3;
                                break;
                            case cc.Layout.VerticalDirection.BOTTOM_TO_TOP:
                                t._alignCalcType = 4;
                                break;
                        }
                        break;

                    case cc.Layout.AxisDirection.VERTICAL:
                        switch (t._horizontalDir) {
                            case cc.Layout.HorizontalDirection.LEFT_TO_RIGHT:
                                t._alignCalcType = 1;
                                break;
                            case cc.Layout.HorizontalDirection.RIGHT_TO_LEFT:
                                t._alignCalcType = 2;
                                break;
                        }
                        break;
                }
                break;
        }

        t.content.removeAllChildren();
        t._inited = true;
    }

    _processAutoScrolling(t: number) {
        this._scrollView._autoScrollAccumulatedTime += 1 * t;

        let e = Math.min(1, this._scrollView._autoScrollAccumulatedTime / this._scrollView._autoScrollTotalTime);

        if (this._scrollView._autoScrollAttenuate) {
            const i = e - 1;
            e = i * i * i * i * i + 1;
        }

        const o = this._scrollView._autoScrollStartPosition.add(
            this._scrollView._autoScrollTargetDelta.mul(e)
        );

        const n = this._scrollView.getScrollEndedEventTiming();
        const a = Math.abs(e - 1) <= n;

        if (Math.abs(e - 1) <= this._scrollView.getScrollEndedEventTiming() &&
            !this._scrollView._isScrollEndedWithThresholdEventFired) {
            this._scrollView._dispatchEvent("scroll-ended-with-threshold");
            this._scrollView._isScrollEndedWithThresholdEventFired = true;
        }

        if (a) {
            this._scrollView._autoScrolling = false;
        }

        const r = o.sub(this._scrollView.getContentPosition());
        this._scrollView._moveContent(this._scrollView._clampDelta(r), a);
        this._scrollView._dispatchEvent("scrolling");

        if (!this._scrollView._autoScrolling) {
            this._scrollView._isBouncing = false;
            this._scrollView._scrolling = false;
            this._scrollView._dispatchEvent("scroll-ended");
        }
    }

    setTemplateItem(t: cc.Node) {
        if (!t) return;

        const e = this;
        e._itemTmp = t;

        if (e._resizeMode === cc.Layout.ResizeMode.CHILDREN) {
            e._itemSize = e._layout.cellSize;
        } else {
            e._itemSize = cc.size(t.width, t.height);
        }

        let i = t.getComponent(ListItem);
        let o = false;

        if (!i) {
            o = true;
        }

        if (o) {
            e.selectedMode = SelectedType.NONE;
        }

        i = t.getComponent(cc.Widget);
        if (i && i.enabled) {
            e._needUpdateWidget = true;
        }

        if (e.selectedMode === SelectedType.MULT) {
            e.multSelected = [];
        }

        switch (e._align) {
            case cc.Layout.Type.HORIZONTAL:
                e._colLineNum = 1;
                e._sizeType = false;
                break;

            case cc.Layout.Type.VERTICAL:
                e._colLineNum = 1;
                e._sizeType = true;
                break;

            case cc.Layout.Type.GRID:
                switch (e._startAxis) {
                    case cc.Layout.AxisDirection.HORIZONTAL: {
                        const n = e.content.width - e._leftGap - e._rightGap;
                        e._colLineNum = Math.floor((n + e._columnGap) / (e._itemSize.width + e._columnGap));
                        e._sizeType = true;
                        break;
                    }
                    case cc.Layout.AxisDirection.VERTICAL: {
                        const a = e.content.height - e._topGap - e._bottomGap;
                        e._colLineNum = Math.floor((a + e._lineGap) / (e._itemSize.height + e._lineGap));
                        e._sizeType = false;
                        break;
                    }
                }
                break;
        }
    }

    checkInited(t: boolean = true): boolean {
        if (this._inited) return true;
        if (t) cc.error("List initialization not completed!");
        return false;
    }


    _resizeContent() {
        let t;
        const e = this;
        switch (e._align) {
            case cc.Layout.Type.HORIZONTAL:
                if (e._customSize) {
                    const i = e._getFixedSize(null);
                    t = e._leftGap + i.val + e._itemSize.width * (e._numItems - i.count) + e._columnGap * (e._numItems - 1) + e._rightGap;
                } else {
                    t = e._leftGap + e._itemSize.width * e._numItems + e._columnGap * (e._numItems - 1) + e._rightGap;
                }
                break;

            case cc.Layout.Type.VERTICAL:
                if (e._customSize) {
                    const i = e._getFixedSize(null);
                    t = e._topGap + i.val + e._itemSize.height * (e._numItems - i.count) + e._lineGap * (e._numItems - 1) + e._bottomGap;
                } else {
                    t = e._topGap + e._itemSize.height * e._numItems + e._lineGap * (e._numItems - 1) + e._bottomGap;
                }
                break;

            case cc.Layout.Type.GRID:
                e.lackCenter && (e.lackCenter = false);
                switch (e._startAxis) {
                    case cc.Layout.AxisDirection.HORIZONTAL:
                        const o = Math.ceil(e._numItems / e._colLineNum);
                        t = e._topGap + e._itemSize.height * o + e._lineGap * (o - 1) + e._bottomGap;
                        break;
                    case cc.Layout.AxisDirection.VERTICAL:
                        const n = Math.ceil(e._numItems / e._colLineNum);
                        t = e._leftGap + e._itemSize.width * n + e._columnGap * (n - 1) + e._rightGap;
                        break;
                }
                break;
        }

        const a = e.content.getComponent(cc.Layout);
        if (a) a.enabled = false;

        e._allItemSize = t;
        e._allItemSizeNoEdge = e._allItemSize - (e._sizeType ? e._topGap + e._bottomGap : e._leftGap + e._rightGap);

        if (e.cyclic) {
            let r = e._sizeType ? e.node.height : e.node.width;
            e._cyclicPos1 = 0;
            r -= e._cyclicPos1;
            e._cyclicNum = Math.ceil(r / e._allItemSizeNoEdge) + 1;

            const s = e._sizeType ? e._lineGap : e._columnGap;
            e._cyclicPos2 = e._cyclicPos1 + e._allItemSizeNoEdge + s;
            e._cyclicAllItemSize = e._allItemSize + e._allItemSizeNoEdge * (e._cyclicNum - 1) + s * (e._cyclicNum - 1);
            e._cycilcAllItemSizeNoEdge = e._allItemSizeNoEdge * e._cyclicNum + s * (e._cyclicNum - 1);
        }

        e._lack = !e.cyclic && e._allItemSize < (e._sizeType ? e.node.height : e.node.width);

        const c = (e._lack && e.lackCenter) || !e.lackSlide ? 0.1 : 0;
        let l = e._lack
            ? (e._sizeType ? e.node.height : e.node.width) - c
            : e.cyclic
            ? e._cyclicAllItemSize
            : e._allItemSize;

        if (l < 0) l = 0;
        if (e._sizeType) e.content.height = l;
        else e.content.width = l;
    }

    _onScrolling(t?: any) {
        if (t === undefined) t = null;
        if (this.frameCount == null) this.frameCount = this._updateRate;
        if (!this._forceUpdate && t && t.type !== "scroll-ended" && this.frameCount > 0) {
            this.frameCount--;
            return;
        }
        this.frameCount = this._updateRate;
        if (this._aniDelRuning) return;

        if (this.cyclic) {
            let e = this.content.getPosition();
            e = this._sizeType ? e.y : e.x;
            const i = this._allItemSizeNoEdge + (this._sizeType ? this._lineGap : this._columnGap);
            const o = this._sizeType ? cc.v2(0, i) : cc.v2(i, 0);
            switch (this._alignCalcType) {
                case 1:
                    if (e > -this._cyclicPos1) {
                        this.content.x = -this._cyclicPos2;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.sub(o);
                        }
                    } else if (e < -this._cyclicPos2) {
                        this.content.x = -this._cyclicPos1;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.add(o);
                        }
                    }
                    break;
                case 2:
                    if (e < this._cyclicPos1) {
                        this.content.x = this._cyclicPos2;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.add(o);
                        }
                    } else if (e > this._cyclicPos2) {
                        this.content.x = this._cyclicPos1;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.sub(o);
                        }
                    }
                    break;
                case 3:
                    if (e < this._cyclicPos1) {
                        this.content.y = this._cyclicPos2;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.add(o);
                        }
                    } else if (e > this._cyclicPos2) {
                        this.content.y = this._cyclicPos1;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.sub(o);
                        }
                    }
                    break;
                case 4:
                    if (e > -this._cyclicPos1) {
                        this.content.y = -this._cyclicPos2;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.sub(o);
                        }
                    } else if (e < -this._cyclicPos2) {
                        this.content.y = -this._cyclicPos1;
                        if (this._scrollView.isAutoScrolling()) {
                            this._scrollView._autoScrollStartPosition = this._scrollView._autoScrollStartPosition.add(o);
                        }
                    }
                    break;
            }
        }

        let n: number, a: number, r: number, sVar: number;
        this._calcViewPos();
        if (this._sizeType) {
            n = this.viewTop;
            r = this.viewBottom;
        } else {
            a = this.viewRight;
            sVar = this.viewLeft;
        }

        if (this._virtual) {
            this.displayData = [];
            let c: any;
            let l = 0;
            let u = this._numItems - 1;
            if (this._customSize) {
                let stop = false;
                for (; l <= u && !stop; l++) {
                    c = this._calcItemPos(l);
                    switch (this._align) {
                        case cc.Layout.Type.HORIZONTAL:
                            if (c.right >= sVar && c.left <= a) this.displayData.push(c);
                            else if (l !== 0 && this.displayData.length > 0) stop = true;
                            break;
                        case cc.Layout.Type.VERTICAL:
                            if (c.bottom <= n && c.top >= r) this.displayData.push(c);
                            else if (l !== 0 && this.displayData.length > 0) stop = true;
                            break;
                        case cc.Layout.Type.GRID:
                            switch (this._startAxis) {
                                case cc.Layout.AxisDirection.HORIZONTAL:
                                    if (c.bottom <= n && c.top >= r) this.displayData.push(c);
                                    else if (l !== 0 && this.displayData.length > 0) stop = true;
                                    break;
                                case cc.Layout.AxisDirection.VERTICAL:
                                    if (c.right >= sVar && c.left <= a) this.displayData.push(c);
                                    else if (l !== 0 && this.displayData.length > 0) stop = true;
                                    break;
                            }
                            break;
                    }
                }
            } else {
                const p = this._itemSize.width + this._columnGap;
                const d = this._itemSize.height + this._lineGap;
                switch (this._alignCalcType) {
                    case 1:
                        l = (sVar + this._leftGap) / p;
                        u = (a + this._rightGap) / p;
                        break;
                    case 2:
                        l = (-a - this._rightGap) / p;
                        u = (-sVar - this._leftGap) / p;
                        break;
                    case 3:
                        l = (-n - this._topGap) / d;
                        u = (-r - this._bottomGap) / d;
                        break;
                    case 4:
                        l = (r + this._bottomGap) / d;
                        u = (n + this._topGap) / d;
                        break;
                }
                l = Math.floor(l) * this._colLineNum;
                u = Math.ceil(u) * this._colLineNum;
                if (l < 0) l = 0;
                if (--u >= this._numItems) u = this._numItems - 1;
                for (; l <= u; l++) this.displayData.push(this._calcItemPos(l));
            }

            this._delRedundantItem();
            if (this.displayData.length <= 0 || !this._numItems) {
                this._lastDisplayData = [];
                return;
            }

            this.firstListId = this.displayData[0].id;
            this.displayItemNum = this.displayData.length;
            const f = this._lastDisplayData.length;
            let g = this.displayItemNum !== f;
            if (g) {
                if (this.frameByFrameRenderNum > 0 && this._lastDisplayData.sort) this._lastDisplayData.sort((t: any, e: any) => t - e);
                g = this.firstListId !== this._lastDisplayData[0] || this.displayData[this.displayItemNum - 1].id !== this._lastDisplayData[f - 1];
            }

            if (this._forceUpdate || g) {
                if (this.frameByFrameRenderNum > 0) {
                    if (this._numItems > 0) {
                        if (this._updateDone) this._updateCounter = 0;
                        else this._doneAfterUpdate = true;
                        this._updateDone = false;
                    } else {
                        this._updateCounter = 0;
                        this._updateDone = true;
                    }
                } else {
                    this._lastDisplayData = [];
                    for (let m = 0; m < this.displayItemNum; m++) this._createOrUpdateItem(this.displayData[m]);
                    this._forceUpdate = false;
                }
            }

            this._calcNearestItem();
        }
    }

    _calcViewPos() {
        var t = this.content.getPosition();
        switch (this._alignCalcType) {
        case 1:
            this.elasticLeft = t.x > 0 ? t.x : 0,
            this.viewLeft = (t.x < 0 ? -t.x : 0) - this.elasticLeft,
            this.viewRight = this.viewLeft + this.node.width,
            this.elasticRight = this.viewRight > this.content.width ? Math.abs(this.viewRight - this.content.width) : 0,
            this.viewRight += this.elasticRight;
            break;
        case 2:
            this.elasticRight = t.x < 0 ? -t.x : 0,
            this.viewRight = (t.x > 0 ? -t.x : 0) + this.elasticRight,
            this.viewLeft = this.viewRight - this.node.width,
            this.elasticLeft = this.viewLeft < -this.content.width ? Math.abs(this.viewLeft + this.content.width) : 0,
            this.viewLeft -= this.elasticLeft;
            break;
        case 3:
            this.elasticTop = t.y < 0 ? Math.abs(t.y) : 0,
            this.viewTop = (t.y > 0 ? -t.y : 0) + this.elasticTop,
            this.viewBottom = this.viewTop - this.node.height,
            this.elasticBottom = this.viewBottom < -this.content.height ? Math.abs(this.viewBottom + this.content.height) : 0,
            this.viewBottom += this.elasticBottom;
            break;
        case 4:
            this.elasticBottom = t.y > 0 ? Math.abs(t.y) : 0,
            this.viewBottom = (t.y < 0 ? -t.y : 0) - this.elasticBottom,
            this.viewTop = this.viewBottom + this.node.height,
            this.elasticTop = this.viewTop > this.content.height ? Math.abs(this.viewTop - this.content.height) : 0,
            this.viewTop -= this.elasticTop
        }
    }
    
    _calcItemPos(t: number) {
        let e: number, i: number, o: number, n: number, a: number, r: number, s: number, c: number;
        switch (this._align) {
            case cc.Layout.Type.HORIZONTAL:
                switch (this._horizontalDir) {
                    case cc.Layout.HorizontalDirection.LEFT_TO_RIGHT:
                        let l, u, h;
                        if (this._customSize) {
                            l = this._getFixedSize(t);
                            a = this._leftGap + (this._itemSize.width + this._columnGap) * (t - l.count) + (l.val + this._columnGap * l.count);
                            e = (u = this._customSize[t]) > 0 ? u : this._itemSize.width;
                        } else {
                            a = this._leftGap + (this._itemSize.width + this._columnGap) * t;
                            e = this._itemSize.width;
                        }
                        r = a + e;
                        if (this.lackCenter) {
                            h = this.content.width / 2 - this._allItemSizeNoEdge / 2;
                            a += h;
                            r += h;
                        }
                        return { id: t, left: a, right: r, x: a + this._itemTmp.anchorX * e, y: this._itemTmp.y };
                    case cc.Layout.HorizontalDirection.RIGHT_TO_LEFT:
                        let l2, u2, h2;
                        if (this._customSize) {
                            l2 = this._getFixedSize(t);
                            r = -this._rightGap - (this._itemSize.width + this._columnGap) * (t - l2.count) - (l2.val + this._columnGap * l2.count);
                            e = (u2 = this._customSize[t]) > 0 ? u2 : this._itemSize.width;
                        } else {
                            r = -this._rightGap - (this._itemSize.width + this._columnGap) * t;
                            e = this._itemSize.width;
                        }
                        a = r - e;
                        if (this.lackCenter) {
                            h2 = this.content.width / 2 - this._allItemSizeNoEdge / 2;
                            a -= h2;
                            r -= h2;
                        }
                        return { id: t, right: r, left: a, x: a + this._itemTmp.anchorX * e, y: this._itemTmp.y };
                }
                break;

            case cc.Layout.Type.VERTICAL:
                switch (this._verticalDir) {
                    case cc.Layout.VerticalDirection.TOP_TO_BOTTOM: {
                        let l, u, h;
                        if (this._customSize) {
                            l = this._getFixedSize(t);
                            o = -this._topGap - (this._itemSize.height + this._lineGap) * (t - l.count) - (l.val + this._lineGap * l.count);
                            i = (u = this._customSize[t]) > 0 ? u : this._itemSize.height;
                        } else {
                            o = -this._topGap - (this._itemSize.height + this._lineGap) * t;
                            i = this._itemSize.height;
                        }
                        n = o - i;
                        if (this.lackCenter) {
                            h = this.content.height / 2 - this._allItemSizeNoEdge / 2;
                            o -= h;
                            n -= h;
                        }
                        return { id: t, top: o, bottom: n, x: this._itemTmp.x, y: n + this._itemTmp.anchorY * i };
                    }
                    case cc.Layout.VerticalDirection.BOTTOM_TO_TOP: {
                        let l, u, h;
                        if (this._customSize) {
                            l = this._getFixedSize(t);
                            n = this._bottomGap + (this._itemSize.height + this._lineGap) * (t - l.count) + (l.val + this._lineGap * l.count);
                            i = (u = this._customSize[t]) > 0 ? u : this._itemSize.height;
                        } else {
                            n = this._bottomGap + (this._itemSize.height + this._lineGap) * t;
                            i = this._itemSize.height;
                        }
                        o = n + i;
                        if (this.lackCenter) {
                            h = this.content.height / 2 - this._allItemSizeNoEdge / 2;
                            o += h;
                            n += h;
                        }
                        return { id: t, top: o, bottom: n, x: this._itemTmp.x, y: n + this._itemTmp.anchorY * i };
                    }
                }
                break;

            case cc.Layout.Type.GRID:
                const p = Math.floor(t / this._colLineNum);
                switch (this._startAxis) {
                    case cc.Layout.AxisDirection.HORIZONTAL:
                        switch (this._verticalDir) {
                            case cc.Layout.VerticalDirection.TOP_TO_BOTTOM:
                                n = (o = -this._topGap - (this._itemSize.height + this._lineGap) * p) - this._itemSize.height;
                                c = n + this._itemTmp.anchorY * this._itemSize.height;
                                break;
                            case cc.Layout.VerticalDirection.BOTTOM_TO_TOP:
                                o = (n = this._bottomGap + (this._itemSize.height + this._lineGap) * p) + this._itemSize.height;
                                c = n + this._itemTmp.anchorY * this._itemSize.height;
                                break;
                        }
                        s = this._leftGap + (t % this._colLineNum) * (this._itemSize.width + this._columnGap);
                        switch (this._horizontalDir) {
                            case cc.Layout.HorizontalDirection.LEFT_TO_RIGHT:
                                s += this._itemTmp.anchorX * this._itemSize.width;
                                s -= this.content.anchorX * this.content.width;
                                break;
                            case cc.Layout.HorizontalDirection.RIGHT_TO_LEFT:
                                s += (1 - this._itemTmp.anchorX) * this._itemSize.width;
                                s -= (1 - this.content.anchorX) * this.content.width;
                                s *= -1;
                                break;
                        }
                        return { id: t, top: o, bottom: n, x: s, y: c };

                    case cc.Layout.AxisDirection.VERTICAL:
                        switch (this._horizontalDir) {
                            case cc.Layout.HorizontalDirection.LEFT_TO_RIGHT:
                                a = this._leftGap + (this._itemSize.width + this._columnGap) * p;
                                r = a + this._itemSize.width;
                                s = a + this._itemTmp.anchorX * this._itemSize.width;
                                s -= this.content.anchorX * this.content.width;
                                break;
                            case cc.Layout.HorizontalDirection.RIGHT_TO_LEFT:
                                r = -this._rightGap - (this._itemSize.width + this._columnGap) * p;
                                a = r - this._itemSize.width;
                                s = a + this._itemTmp.anchorX * this._itemSize.width;
                                s += (1 - this.content.anchorX) * this.content.width;
                                break;
                        }
                        c = -this._topGap - (t % this._colLineNum) * (this._itemSize.height + this._lineGap);
                        switch (this._verticalDir) {
                            case cc.Layout.VerticalDirection.TOP_TO_BOTTOM:
                                c -= (1 - this._itemTmp.anchorY) * this._itemSize.height;
                                c += (1 - this.content.anchorY) * this.content.height;
                                break;
                            case cc.Layout.VerticalDirection.BOTTOM_TO_TOP:
                                c -= this._itemTmp.anchorY * this._itemSize.height;
                                c += this.content.anchorY * this.content.height;
                                c *= -1;
                                break;
                        }
                        return { id: t, left: a, right: r, x: s, y: c };
                }
                break;
        }
    }

    getItemPos(t : any) {
        return this._virtual ? this._calcItemPos(t) : this.frameByFrameRenderNum ? this._calcItemPos(t) : this._calcExistItemPos(t)
    }
    
    _getFixedSize(t : number) {
        if (!this._customSize)
            return null;
        null == t && (t = this._numItems);
        var e = 0
            , i = 0;
        for (var o in this._customSize)
            parseInt(o) < t && (e += this._customSize[o],
            i++);
        return {
            val: e,
            count: i
        }
    }

    _onScrollBegan() {
        this._beganPos = this._sizeType ? this.viewTop : this.viewLeft
    }
    
    _onScrollEnded() {
        var t = this;
        if (null != t.scrollToListId) {
            var e = t.getItemByListId(t.scrollToListId);
            t.scrollToListId = null,
            e && e.runAction(cc.sequence(cc.scaleTo(.1, 1.06), cc.scaleTo(.1, 1)))
        }
        t._onScrolling(),
        t._slideMode != SlideType.ADHERING || t.adhering ? t._slideMode == SlideType.PAGE && (null != t._beganPos ? this._pageAdhere() : t.adhere()) : t.adhere()
    }
    
    _onTouchStart(t: cc.Event.EventTouch, e: cc.Event.EventTouch) {
        if (!this._scrollView.hasNestedViewGroup(t, e) && (t.eventPhase !== cc.Event.AT_TARGET || t.target !== this.node)) {
            for (var i = t.target; null == i._listId && i.parent; )
                i = i.parent;
            this._scrollItem = null != i._listId ? i : t.target
        }
    }
    
    _onTouchUp() {
        var t = this;
        t._scrollPos = null,
        t._slideMode == SlideType.ADHERING ? (this.adhering && (this._adheringBarrier = !0),
        t.adhere()) : t._slideMode == SlideType.PAGE && (null != t._beganPos ? this._pageAdhere() : t.adhere()),
        this._scrollItem = null
    }

    _onTouchCancelled(t: cc.Event.EventTouch, e: cc.Event.EventTouch) {
        const i = this;
        if (i._scrollView.hasNestedViewGroup(t, e) || (t as any).simulate) return;
        i._scrollPos = null;
        if (i._slideMode == SlideType.ADHERING) {
            if (i.adhering) i._adheringBarrier = true;
            i.adhere();
        } else if (i._slideMode == SlideType.PAGE) {
            if (i._beganPos != null) i._pageAdhere();
            else i.adhere();
        }
        this._scrollItem = null;
    }

    _onSizeChanged() {
        this.checkInited(!1) && this._onScrolling()
    }

    _onItemAdaptive(t : any) {
        if (!this._sizeType && t.width != this._itemSize.width || this._sizeType && t.height != this._itemSize.height) {
            this._customSize || (this._customSize = {});
            var e = this._sizeType ? t.height : t.width;
            this._customSize[t._listId] != e && (this._customSize[t._listId] = e,
            this._resizeContent(),
            this.updateAll(),
            null != this._scrollToListId && (this._scrollPos = null,
            this.unschedule(this._scrollToSo),
            this.scrollTo(this._scrollToListId, Math.max(0, this._scrollToEndTime - (new Date).getTime() / 1e3))))
        }
    }
    
    _pageAdhere() {
        var t = this;
        if (t.cyclic || !(t.elasticTop > 0 || t.elasticRight > 0 || t.elasticBottom > 0 || t.elasticLeft > 0)) {
            var e = t._sizeType ? t.viewTop : t.viewLeft
                , i = (t._sizeType ? t.node.height : t.node.width) * t.pageDistance;
            if (Math.abs(t._beganPos - e) > i)
                switch (t._alignCalcType) {
                case 1:
                case 4:
                    t._beganPos > e ? t.prePage(.5) : t.nextPage(.5);
                    break;
                case 2:
                case 3:
                    t._beganPos < e ? t.prePage(.5) : t.nextPage(.5)
                }
            else
                t.elasticTop <= 0 && t.elasticRight <= 0 && t.elasticBottom <= 0 && t.elasticLeft <= 0 && t.adhere();
            t._beganPos = null
        }
    }
    adhere() {
        var t = this;
        if (t.checkInited() && !(t.elasticTop > 0 || t.elasticRight > 0 || t.elasticBottom > 0 || t.elasticLeft > 0)) {
            t.adhering = !0,
            t._calcNearestItem();
            var e = (t._sizeType ? t._topGap : t._leftGap) / (t._sizeType ? t.node.height : t.node.width);
            t.scrollTo(t.nearestListId, .7, e)
        }
    }
    
    update() {
        if (!(this.frameByFrameRenderNum <= 0 || this._updateDone))
            if (this._virtual) {
                for (var t = this._updateCounter + this.frameByFrameRenderNum > this.displayItemNum ? this.displayItemNum : this._updateCounter + this.frameByFrameRenderNum, e = this._updateCounter; e < t; e++) {
                    var i = this.displayData[e];
                    i && this._createOrUpdateItem(i)
                }
                this._updateCounter >= this.displayItemNum - 1 ? this._doneAfterUpdate ? (this._updateCounter = 0,
                this._updateDone = !1,
                this._doneAfterUpdate = !1) : (this._updateDone = !0,
                this._delRedundantItem(),
                this._forceUpdate = !1,
                this._calcNearestItem(),
                this.slideMode == SlideType.PAGE && (this.curPageNum = this.nearestListId)) : this._updateCounter += this.frameByFrameRenderNum
            } else if (this._updateCounter < this._numItems) {
                for (t = this._updateCounter + this.frameByFrameRenderNum > this._numItems ? this._numItems : this._updateCounter + this.frameByFrameRenderNum,
                e = this._updateCounter; e < t; e++)
                    this._createOrUpdateItem2(e);
                this._updateCounter += this.frameByFrameRenderNum
            } else
                this._updateDone = !0,
                this._calcNearestItem(),
                this.slideMode == SlideType.PAGE && (this.curPageNum = this.nearestListId)
    }
    _createOrUpdateItem(t: { id: number; x: number; y: number }) {
        let e = this.getItemByListId(t.id);
        if (e) {
            if (this._forceUpdate && this.renderEvent) {
                e.setPosition(cc.v2(t.x, t.y));
                this._resetItemSize(e);
                cc.Component.EventHandler.emitEvents([this.renderEvent], e, t.id % this._actualNumItems);
            }
        } else {
            const fromPool = this._pool.size() > 0;
            e = fromPool ? this._pool.get() : cc.instantiate(this._itemTmp);
            if (e._listId !== t.id) {
                e._listId = t.id;
                e.setContentSize(this._itemSize);
            }
            e.setPosition(cc.v2(t.x, t.y));
            this._resetItemSize(e);
            this.content.addChild(e);
            if (fromPool && this._needUpdateWidget) {
                const widget = e.getComponent(cc.Widget);
                if (widget) widget.updateAlignment();
            }
            e.setSiblingIndex(this.content.childrenCount - 1);
            const n = e.getComponent(ListItem);
            (e as any).listItem = n;
            if (n) {
                n.listId = t.id;
                n.list = this;
                n._registerEvent();
            }
            if (this.renderEvent)
                cc.Component.EventHandler.emitEvents([this.renderEvent], e, t.id % this._actualNumItems);
        }
        this._resetItemSize(e);
        this._updateListItem((e as any).listItem);
        if (this._lastDisplayData.indexOf(t.id) < 0)
            this._lastDisplayData.push(t.id);
    }

    _createOrUpdateItem2(t: number) {
        let e: any;
        let i = this.content.children[t];
        if (i) {
            if (this._forceUpdate && this.renderEvent) {
                i._listId = t;
                e && (e.listId = t);
                cc.Component.EventHandler.emitEvents([this.renderEvent], i, t);
            }
        } else {
            i = cc.instantiate(this._itemTmp);
            i._listId = t;
            this.content.addChild(i);
            e = i.getComponent(ListItem);
            (i as any).listItem = e;
            if (e) {
                e.listId = t;
                e.list = this;
                e._registerEvent();
            }
            if (this.renderEvent)
                cc.Component.EventHandler.emitEvents([this.renderEvent], i, t);
        }
        this._updateListItem(e);
        if (this._lastDisplayData.indexOf(t) < 0)
            this._lastDisplayData.push(t);
    }

    _updateListItem(t : any) {
        if (t && this.selectedMode > SelectedType.NONE) {
            var e = t.node;
            switch (this.selectedMode) {
            case c.SINGLE:
                t.selected = this.selectedId == e._listId;
                break;
            case c.MULT:
                t.selected = this.multSelected.indexOf(e._listId) >= 0
            }
        }
    }
    _resetItemSize() {}
    _updateItemPos(t: number | cc.Node) {
        const e = isNaN(t as number) ? (t as cc.Node) : this.getItemByListId(t as number);
        const i = this.getItemPos((e as any)._listId);
        e.setPosition(i.x, i.y);
    }

    skipPage(pageNum: number, time: number) {
        if (!this.checkInited()) return;
        if (this._slideMode !== SlideType.PAGE) {
            cc.error("This function is not allowed to be called, Must SlideMode = PAGE!");
            return;
        }
        if (pageNum < 0 || pageNum >= this._numItems || this.curPageNum === pageNum) return;
        this.curPageNum = pageNum;
        if (this.pageChangeEvent)
            cc.Component.EventHandler.emitEvents([this.pageChangeEvent], pageNum);
        this.scrollTo(pageNum, time);
    }
    setMultSelected(t: number | number[], e?: boolean) {
        if (!this.checkInited()) return;

        if (!Array.isArray(t)) {
            t = [t];
        }

        if (e == null) {
            this.multSelected = t;
        } else {
            let o: number;
            let n: number;

            if (e) {
                for (let a = t.length - 1; a >= 0; a--) {
                    o = t[a];
                    n = this.multSelected.indexOf(o);
                    if (n < 0) this.multSelected.push(o);
                }
            } else {
                for (let a = t.length - 1; a >= 0; a--) {
                    o = t[a];
                    n = this.multSelected.indexOf(o);
                    if (n >= 0) this.multSelected.splice(n, 1);
                }
            }
        }

        this._forceUpdate = true;
        this._onScrolling();
    }
    updateItem (t : any) {
        if (this.checkInited()) {
            Array.isArray(t) || (t = [t]);
            for (var e = 0, i = t.length; e < i; e++) {
                var o = t[e]
                    , n = this.getItemByListId(o);
                n && cc.Component.EventHandler.emitEvents([this.renderEvent], n, o % this._actualNumItems)
            }
        }
    }
    updateAll() {
        this.checkInited() && (this.numItems = this.numItems)
    }
    getItemByListId(t : any) {
        if (this.content)
            for (var e = this.content.childrenCount - 1; e >= 0; e--) {
                var i = this.content.children[e];
                if (i._listId == t)
                    return i
            }
    }

    _getOutsideItem() {
        for (var t, e = [], i = this.content.childrenCount - 1; i >= 0; i--)
            t = this.content.children[i],
            this.displayData.find(function(e) {
                return e.id == t._listId
            }) || e.push(t);
        return e
    }

    _delRedundantItem() {
        if (this._virtual)
            for (var t = this._getOutsideItem(), e = t.length - 1; e >= 0; e--) {
                var i = t[e];
                if (!this._scrollItem || i._listId != this._scrollItem._listId) {
                    this._pool.put(i);
                    for (var o = this._lastDisplayData.length - 1; o >= 0; o--)
                        if (this._lastDisplayData[o] == i._listId) {
                            this._lastDisplayData.splice(o, 1);
                            break
                        }
                }
            }
        else
            for (; this.content.childrenCount > this._numItems; )
                this._delSingleItem(this.content.children[this.content.childrenCount - 1])
    }

    _delSingleItem(t : cc.Node) {
        t.removeFromParent(),
        t.destroy && t.destroy(),
        t = null
    }
    
    aniDelItem(t: number, callback: (id: number) => void, aniType: any) {
        if (!this.checkInited() || this.cyclic || !this._virtual) {
            cc.error("This function is not allowed to be called!");
            return;
        }
        if (this._aniDelRuning) {
            cc.warn("Please wait for the current deletion to finish!");
            return;
        }

        const item = this.getItemByListId(t);
        if (!item) {
            callback(t);
            return;
        }

        const comp = item.getComponent(ListItem);
        this._aniDelRuning = true;

        const lastId = this.displayData[this.displayData.length - 1].id;
        const wasSelected = comp.selected;

        comp.showAni(aniType, () => {
            let nextId: number | null = null;

            if (lastId < this._numItems - 2) {
                nextId = lastId + 1;
                const pos = this._calcItemPos(nextId);
                this.displayData.push(pos);
                this._virtual ? this._createOrUpdateItem(pos) : this._createOrUpdateItem2(nextId);
            } else {
                this._numItems--;
            }

            if (this.selectedMode === c.SINGLE) {
                if (wasSelected) {
                    this._selectedId = -1;
                } else if (this._selectedId - 1 >= 0) {
                    this._selectedId--;
                }
            } else if (this.selectedMode === c.MULT && this.multSelected.length) {
                const idx = this.multSelected.indexOf(t);
                if (idx >= 0) this.multSelected.splice(idx, 1);
                for (let i = this.multSelected.length - 1; i >= 0; i--) {
                    if (this.multSelected[i] >= t) this.multSelected[i]--;
                }
            }

            if (this._customSize) {
                if (this._customSize[t]) delete this._customSize[t];
                const newSizes: Record<number, any> = {};
                for (const key in this._customSize) {
                    const id = parseInt(key);
                    const val = this._customSize[key];
                    newSizes[id - (id >= t ? 1 : 0)] = val;
                }
                this._customSize = newSizes;
            }

            let finished = false;
            const endId = nextId != null ? nextId : lastId;
            for (let p = endId; p >= t + 1; p--) {
                const moveItem = this.getItemByListId(p);
                if (!moveItem) continue;
                const newPos = this._calcItemPos(p - 1);
                const actions: cc.FiniteTimeAction[] = [cc.moveTo(0.2333, cc.v2(newPos.x, newPos.y))];
                if (p <= t + 1) {
                    finished = true;
                    actions.push(cc.callFunc(() => {
                        this._aniDelRuning = false;
                        callback(t);
                    }));
                }
                moveItem.runAction(actions.length > 1 ? cc.sequence(actions) : actions[0]);
            }

            if (!finished) {
                this._aniDelRuning = false;
                callback(t);
            }
        }, true);
    }

    scrollTo(t: number, e: number = 0.5, i: number | null = null, o: boolean = false) {
        const n = this;
        if (n.checkInited(false)) {
            if (e == null) e = 0.5;
            else if (e < 0) e = 0;
            if (t < 0) t = 0;
            else if (t >= n._numItems) t = n._numItems - 1;

            if (!n._virtual && n._layout && n._layout.enabled)
                n._layout.updateLayout();

            let a: number, r: number;
            let s: cc.Vec2 | any = n.getItemPos(t);

            switch (n._alignCalcType) {
                case 1:
                    a = s.left;
                    a -= (i != null) ? n.node.width * i : n._leftGap;
                    s = cc.v2(a, 0);
                    break;
                case 2:
                    a = s.right - n.node.width;
                    a += (i != null) ? n.node.width * i : n._rightGap;
                    s = cc.v2(a + n.content.width, 0);
                    break;
                case 3:
                    r = s.top;
                    r += (i != null) ? n.node.height * i : n._topGap;
                    s = cc.v2(0, -r);
                    break;
                case 4:
                    r = s.bottom + n.node.height;
                    r -= (i != null) ? n.node.height * i : n._bottomGap;
                    s = cc.v2(0, -r + n.content.height);
                    break;
            }

            let c = n.content.getPosition();
            c = Math.abs(n._sizeType ? c.y : c.x);
            const l = n._sizeType ? s.y : s.x;

            if (Math.abs(((n._scrollPos != null) ? n._scrollPos : c) - l) > 0.5) {
                n._scrollView.scrollToOffset(s, e);
                n._scrollToListId = t;
                n._scrollToEndTime = Date.now() / 1000 + e;
                n._scrollToSo = n.scheduleOnce(() => {
                    if (n._adheringBarrier || (n.adhering = n._adheringBarrier = false),
                        n._scrollPos = n._scrollToListId = n._scrollToEndTime = n._scrollToSo = null,
                        o
                    ) {
                        const e = n.getItemByListId(t);
                        if (e)
                            e.runAction(cc.sequence(cc.scaleTo(0.1, 1.05), cc.scaleTo(0.1, 1)));
                    }
                }, e + 0.1);

                if (e <= 0)
                    n._onScrolling();
            }
        }
    }


    _calcNearestItem() {
        const r = this;
        r.nearestListId = null;
        if (r._virtual)
            r._calcViewPos();

        const i = r.viewTop;
        const o = r.viewRight;
        const n = r.viewBottom;
        const a = r.viewLeft;

        let t: any, e: number;
        let s = false;

        for (let c = 0; c < r.content.childrenCount && !s; c += r._colLineNum) {
            t = r._virtual ? r.displayData[c] : r._calcExistItemPos(c);
            if (t) {
                e = r._sizeType ? (t.top + t.bottom) / 2 : (t.left + t.right) / 2;
                switch (r._alignCalcType) {
                    case 1:
                        if (t.right >= a) {
                            r.nearestListId = t.id;
                            if (a > e) r.nearestListId += r._colLineNum;
                            s = true;
                        }
                        break;
                    case 2:
                        if (t.left <= o) {
                            r.nearestListId = t.id;
                            if (o < e) r.nearestListId += r._colLineNum;
                            s = true;
                        }
                        break;
                    case 3:
                        if (t.bottom <= i) {
                            r.nearestListId = t.id;
                            if (i < e) r.nearestListId += r._colLineNum;
                            s = true;
                        }
                        break;
                    case 4:
                        if (t.top >= n) {
                            r.nearestListId = t.id;
                            if (n > e) r.nearestListId += r._colLineNum;
                            s = true;
                        }
                        break;
                }
            }
        }

        // Kiểm tra phần tử cuối cùng
        t = r._virtual ? r.displayData[r.displayItemNum - 1] : r._calcExistItemPos(r._numItems - 1);
        if (t && t.id == r._numItems - 1) {
            e = r._sizeType ? (t.top + t.bottom) / 2 : (t.left + t.right) / 2;
            switch (r._alignCalcType) {
                case 1:
                    if (o > e) r.nearestListId = t.id;
                    break;
                case 2:
                    if (a < e) r.nearestListId = t.id;
                    break;
                case 3:
                    if (n < e) r.nearestListId = t.id;
                    break;
                case 4:
                    if (i > e) r.nearestListId = t.id;
                    break;
            }
        }
    }


    prePage(t: number = 0.5) {
        if (this.checkInited())
            this.skipPage(this.curPageNum - 1, t);
    }

    nextPage(t: number = 0.5) {
        if (this.checkInited())
            this.skipPage(this.curPageNum + 1, t);
    }

    skipPage(t: number, e: number) {
        const i = this;
        if (i.checkInited()) {
            if (i._slideMode !== SlideType.PAGE) {
                cc.error("This function is not allowed to be called, Must SlideMode = PAGE!");
                return;
            }
            if (t < 0 || t >= i._numItems || i.curPageNum === t)
                return;

            i.curPageNum = t;
            if (i.pageChangeEvent)
                cc.Component.EventHandler.emitEvents([i.pageChangeEvent], t);

            i.scrollTo(t, e);
        }
    }

    calcCustomSize(num: number) {
        if (!this.checkInited()) return;
        if (!this._itemTmp) return cc.error("Unset template item!");
        if (!this.renderEvent) return cc.error("Unset Render-cc.Event!");
        this._customSize = {};
        const item = cc.instantiate(this._itemTmp);
        this.content.addChild(item);
        for (let i = 0; i < num; i++) {
            cc.Component.EventHandler.emitEvents([this.renderEvent], item, i);
            if (item.height !== this._itemSize.height || item.width !== this._itemSize.width) {
                this._customSize[i] = this._sizeType ? item.height : item.width;
            }
        }
        if (!Object.keys(this._customSize).length) this._customSize = null;
        item.removeFromParent();
        item.destroy?.();
        return this._customSize;
    }

}
