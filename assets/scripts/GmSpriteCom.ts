import { GmBaseCom } from './GmBaseCom';

const { ccclass, property, executeInEditMode, inspector, requireComponent, menu, disallowMultiple } = cc._decorator;

@ccclass('GmSpriteComKv')
export class GmSpriteComKv {
    @property()
    key: string = "";

    @property()
    val: string = "";
}

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_sprite.js')
@menu('Gm/Binder/SpriteBind')
export class GmSpriteCom extends GmBaseCom {
    @property
    table_enable: boolean = false;

    @property
    table_type: string = "string";

    @property
    dynamic_enable: boolean = false;

    @property([GmSpriteComKv])
    string_normal_list: GmSpriteComKv[] = [];

    @property({
        type: [GmSpriteComKv]
    })
    string_dynamic_list: GmSpriteComKv[] = [];

    @property({
        type: [cc.String]
    })
    int_normal_list: string[] = [];

    @property({
        type: [cc.String]
    })
    int_dynamic_list: string[] = [];

    @property
    boolean_normal_true: string = "";

    @property
    boolean_normal_false: string = "";

    @property
    boolean_dynamic_true: string = "";

    @property
    boolean_dynamic_false: string = "";

    onLoad() {
        this.com_type = "cc.Sprite";
        this.modifycontrol_enable_show = false;
        super.onLoad();
    }

    comListenerFunc(event: any, customEventData: any, target: any, index: number) {
        super.comListenerFunc(event, customEventData, target, index);
        
        const dataMap = new Map();
        dataMap.set(this.compare_index, index);
        dataMap.set(this.compare_len, this.coms.length);
        
        if (this.more_enable) {
            const spriteComp = this.coms[index] as cc.Sprite;
            this.controlSprite(spriteComp, customEventData);
        } else {
            this.controlSprite(this.com as cc.Sprite, customEventData);
        }
    }

    controlSprite(sprite: cc.Sprite | null, value: any) {
        if (!sprite) return;

        let spriteFramePath: string | null = null;

        if (this.table_enable) {
            switch (this.table_type) {
                case "string":
                    if (this.dynamic_enable) {
                        for (const item of this.string_dynamic_list) {
                            if (value === item.key) {
                                spriteFramePath = item.val;
                                break;
                            }
                        }
                    } else {
                        for (const item of this.string_normal_list) {
                            if (value === item.key) {
                                spriteFramePath = item.val;
                                break;
                            }
                        }
                    }
                    break;

                case "int":
                    const intValue = parseInt(value);
                    spriteFramePath = this.dynamic_enable ? 
                        this.int_dynamic_list[intValue] : 
                        this.int_normal_list[intValue];
                    break;

                case "boolean":
                    spriteFramePath = this.dynamic_enable ? 
                        (value ? this.boolean_dynamic_true : this.boolean_dynamic_false) : 
                        (value ? this.boolean_normal_true : this.boolean_normal_false);
                    break;
            }

            if (spriteFramePath && spriteFramePath !== "") {
                if (this.dynamic_enable) {
                    if (spriteFramePath.startsWith("ab:")) {
                        this.loadAbImage(sprite, spriteFramePath);
                    } else {
                        cc.resources.load(spriteFramePath, cc.SpriteFrame, (err, spriteFrame) => {
                            if (err) {
                                log("没有找到资源！");
                                log(err);
                            } else {
                                sprite.spriteFrame = spriteFrame;
                            }
                        });
                    }
                } else {
                    cc.assetManager.loadAny([{ uuid: spriteFramePath }], (err, asset: any) => {
                        sprite.spriteFrame = asset;
                    });
                }
            }
        } else {
            if (value instanceof cc.SpriteFrame) {
                sprite.spriteFrame = value;
            } else if (value instanceof cc.Texture2D) {
                sprite.spriteFrame = new cc.SpriteFrame(value);
            } else if (typeof value === 'string') {
                if (value.startsWith("ab:")) {
                    this.loadAbImage(sprite, value);
                } else if (value.startsWith("https:") || value.startsWith("http:")) {
                    cc.assetManager.loadRemote(value, (err, texture: any) => {
                        if (err) {
                            cc.log(err);
                        } else {
                            sprite.spriteFrame = new cc.SpriteFrame(texture);
                        }
                    });
                } else {
                    cc.resources.load(value.toString(), cc.SpriteFrame, (err, spriteFrame) => {
                        if (err) {
                            cc.log("没有找到资源！");
                            cc.log(err);
                        } else {
                            sprite.spriteFrame = spriteFrame;
                        }
                    });
                }
            }
        }
    }

    loadAbImage(sprite: cc.Sprite, path: string) {
        const cleanPath = path.replace("ab:", "");
        const bundleName = cleanPath.split("/")[0];
        const assetPath = cleanPath.replace(bundleName + "/", "");

        cc.assetManager.loadBundle(bundleName, (err, bundle) => {
            if (err) {
                log(err);
            } else {
                bundle!.load(assetPath, cc.SpriteFrame, (err, spriteFrame) => {
                    if (err) {
                        log(err);
                    } else {
                        sprite.spriteFrame = spriteFrame;
                    }
                });
            }
        });
    }

    setTableEnable(enable: boolean) {
        this.table_enable = enable;
    }

    setTableType(type: string) {
        this.table_type = type;
    }

    setDynamicEnable(enable: boolean) {
        this.dynamic_enable = enable;
    }

    addStringDynamic() {
        this.string_dynamic_list.push(new GmSpriteComKv());
    }

    setStringDynamicKey(key: string, index: number) {
        this.string_dynamic_list[index].key = key;
    }

    setStringDynamicVal(val: string, index: number) {
        this.string_dynamic_list[index].val = val;
    }

    removeStringDynamic(index: number) {
        this.string_dynamic_list.splice(index, 1);
    }

    removeAllStringDynamic() {
        this.string_dynamic_list = [];
    }

    addStringNormal() {
        this.string_normal_list.push(new GmSpriteComKv());
    }

    setStringNormalKey(key: string, index: number) {
        this.string_normal_list[index].key = key;
    }

    setStringNormalVal(val: string, index: number) {
        this.string_normal_list[index].val = val;
    }

    removeStringNormal(index: number) {
        this.string_normal_list.splice(index, 1);
    }

    removeAllStringNormal() {
        this.string_normal_list = [];
    }

    addIntDynamic() {
        this.int_dynamic_list.push("");
    }

    setIntDynamicVal(val: string, index: number) {
        this.int_dynamic_list[index] = val;
    }

    removeIntDynamic(index: number) {
        this.int_dynamic_list.splice(index, 1);
    }

    removeAllIntDynamic() {
        this.int_dynamic_list = [];
    }

    addIntNormal() {
        this.int_normal_list.push("");
    }

    setIntNormalVal(val: string, index: number) {
        this.int_normal_list[index] = val;
    }

    removeIntNormal(index: number) {
        this.int_normal_list.splice(index, 1);
    }

    removeAllIntNormal() {
        this.int_normal_list = [];
    }

    setBooleanDynamicTrueVal(val: string) {
        this.boolean_dynamic_true = val;
    }

    setBooleanDynamicFalseVal(val: string) {
        this.boolean_dynamic_false = val;
    }

    setBooleanNormalTrueVal(val: string) {
        this.boolean_normal_true = val;
    }

    setBooleanNormalFalseVal(val: string) {
        this.boolean_normal_false = val;
    }
}