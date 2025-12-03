import { ShaderLab } from './ShaderLab';

const { ccclass, property } = cc._decorator;

export enum ShaderType {
    Default = 0,
    Gray = 1,
    GrayScaling = 100,
    Stone = 101,
    Ice = 102,
    Frozen = 103,
    Mirror = 104,
    Poison = 105,
    Banish = 106,
    Vanish = 107,
    Invisible = 108,
    Blur = 109,
    GaussBlur = 110,
    Dissolve = 111,
    Fluxay = 112,
    BulletFluxay = 113,
    FluxaySuper = 114
}

@ccclass
export class ShaderManager {
    
    public static useShader(sprite: cc.Sprite, shaderType: ShaderType): void {
        if (cc.game.renderType !== cc.game.RENDER_TYPE_CANVAS) {
            if (sprite && sprite.spriteFrame && sprite.getState() !== shaderType) {
                if (shaderType > ShaderType.Gray) {
                    const shaderName = ShaderType[shaderType];
                    if (!ShaderLab[shaderName]) {
                        console.warn('Shader not defined', shaderName);
                        return;
                    }
                } else {
                    sprite.setState(shaderType);
                }
            }
        } else {
            console.warn('Shader not supported for canvas');
        }
    }
}