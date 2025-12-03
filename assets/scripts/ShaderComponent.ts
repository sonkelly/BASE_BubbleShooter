import { ShaderManager, ShaderType } from './ShaderManager';

const { ccclass, property, requireComponent, executeInEditMode } = cc._decorator;

const FLUXAY_SHADERS = [ShaderType.Fluxay, ShaderType.BulletFluxay, ShaderType.FluxaySuper];

@ccclass
@executeInEditMode
@requireComponent(cc.Sprite)
export class ShaderComponent extends cc.Component {
    @property({
        type: cc.Enum(ShaderType),
        visible: false
    })
    private _shader: ShaderType = ShaderType.Default;

    @property({
        type: cc.Enum(ShaderType)
    })
    get shader(): ShaderType {
        return this._shader;
    }
    set shader(value: ShaderType) {
        this._shader = value;
        this._applyShader();
    }

    private _material: cc.Material | null = null;
    private _color: cc.Color = new cc.Color();
    private _start: number = 0;

    get material(): cc.Material | null {
        return this._material;
    }

    start(): void {
        this.getComponent(cc.Sprite)!.setState(0);
        this._applyShader();
    }

    update(dt: number): void {
        if (this._material) {
            this._setShaderColor();
            this._setShaderTime(dt);
        }
    }

    private _applyShader(): void {
        const shaderType = this._shader;
        const sprite = this.getComponent(cc.Sprite)!;
        const material = ShaderManager.useShader(sprite, shaderType);
        
        this._material = material;
        this._start = 0;
        
        const color = this._color;
        color.set(255, 255, 255, 255);
        
        if (material) {
            switch (shaderType) {
                case ShaderType.Blur:
                case ShaderType.GaussBlur:
                    material.setProperty('num', 0.03);
                    break;
            }
            this._setShaderColor();
        }
    }

    private _setShaderColor(): void {
        const node = this.node;
        const nodeColor = node.color;
        const color = this._color;
        const r = nodeColor.r;
        const g = nodeColor.g;
        const b = nodeColor.b;
        const a = node.opacity;
        let changed = false;

        if (color.r !== r) {
            color.r = r;
            changed = true;
        }
        if (color.g !== g) {
            color.g = g;
            changed = true;
        }
        if (color.b !== b) {
            color.b = b;
            changed = true;
        }
        if (color.a !== a) {
            color.a = a;
            changed = true;
        }

        if (changed && this._material) {
            this._material.setProperty('color', {
                x: r / 255,
                y: g / 255,
                z: b / 255,
                w: a / 255
            });
        }
    }

    private _setShaderTime(dt: number): void {
        if (FLUXAY_SHADERS.indexOf(this._shader) >= 0) {
            let time = this._start;
            if (time > 65535) {
                time = 0;
            }
            time += dt;
            this._material!.setProperty('time', time);
            this._start = time;
        }
    }
}