const { ccclass, property } = cc._decorator;

@ccclass
export class ShaderMaterial extends cc.Component {
    
    private _material: cc.Material | null = null;
    
    onLoad() {
        this._initMaterial();
    }
    
    private _initMaterial(): void {
        const pass = new renderer.Pass('YOUR_SHADER_NAME');
        pass.setDepth(false, false);
        pass.setCullMode(gfx.CULL_NONE);
        pass.setBlend(
            gfx.BLEND_FUNC_ADD,
            gfx.BLEND_SRC_ALPHA,
            gfx.BLEND_ONE_MINUS_SRC_ALPHA,
            gfx.BLEND_FUNC_ADD,
            gfx.BLEND_SRC_ALPHA,
            gfx.BLEND_ONE_MINUS_SRC_ALPHA
        );
        
        const technique = new renderer.Technique(
            ['transparent'],
            [
                {
                    name: 'texture',
                    type: renderer.PARAM_TEXTURE_2D
                },
                {
                    name: 'color',
                    type: renderer.PARAM_COLOR4
                },
                {
                    name: 'pos',
                    type: renderer.PARAM_FLOAT3
                },
                {
                    name: 'size',
                    type: renderer.PARAM_FLOAT2
                },
                {
                    name: 'time',
                    type: renderer.PARAM_FLOAT
                },
                {
                    name: 'num',
                    type: renderer.PARAM_FLOAT
                }
            ],
            [pass]
        );
        
        this._material = new cc.Material();
        this._material.initialize({
            effectName: 'YOUR_SHADER_NAME',
            techniques: [technique]
        });
    }
    
    setTexture(): void {
        // Implementation for setting texture
    }
    
    setColor(): void {
        // Implementation for setting color
    }
    
    setPos(): void {
        // Implementation for setting position
    }
    
    setSize(): void {
        // Implementation for setting size
    }
    
    setTime(): void {
        // Implementation for setting time
    }
    
    setNum(): void {
        // Implementation for setting number
    }
}