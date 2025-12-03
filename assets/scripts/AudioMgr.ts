import { StoreMgr } from './StoreMgr';

export class AudioMgr {
    private static _instance: AudioMgr;
    
    private em: boolean = true;
    private ee: boolean = true;
    private _current: number = -1;
    private _currentPath: string = "";
    private _cMusicUrl: string = "bj_ksjm.mp3";

    public static get instance(): AudioMgr {
        if (!this._instance) {
            this._instance = new AudioMgr();
        }
        return this._instance;
    }

    public init(): void {
        this.em = this.ee = StoreMgr.getInstance().getAudio();
    }

    public isEnableMusic(): boolean {
        return this.em;
    }

    public setMusicEnable(enable: boolean): void {
        this.em = enable;
    }

    public isEnableEffect(): boolean {
        return this.ee;
    }

    public setEffectEnable(enable: boolean): void {
        this.ee = enable;
    }

    public setAudioEnable(enable: boolean): void {
        this.setMusicEnable(enable);
        this.setEffectEnable(enable);
        StoreMgr.getInstance().saveAudio(enable);
    }

    public isAudioEnable(): boolean {
        return this.ee;
    }

    public playMusic(path?: string, loop: boolean = true): void {
        if (path) {
            this._cMusicUrl = path;
        } else {
            path = this._cMusicUrl;
        }

        if (!path || path.length <= 0) {
            path = "bj_ksjm.mp3";
        }

        const fullPath = `images/music/${path}`;
        
        if (path !== this._currentPath) {
            if (this._current > -1) {
                cc.audioEngine.stop(this._current);
            }
            
            if (this.em) {
                cc.resources.load(fullPath, cc.AudioClip, (err, audioClip) => {
                    if (!err && audioClip) {
                        console.log("path: " + fullPath);
                        this._current = cc.audioEngine.play(audioClip, loop, 1);
                        this._currentPath = path;
                        cc.audioEngine.setVolume(this._current, 0.4);
                    }
                });
            }
        }
    }

    public stopMusic(): void {
        if (this._current > -1) {
            cc.audioEngine.stop(this._current);
            this._current = -1;
            this._currentPath = "";
        }
    }

    public playEffect(path: string, loop: boolean = false, volume: number = 1): void {
        volume = volume > 1 ? 1 : volume;
        
        if (this.ee && volume >= 0 && volume <= 1) {
            const fullPath = `images/audio/${path}`;
            
            cc.resources.load(fullPath, cc.AudioClip, (err, audioClip) => {
                if (!err && audioClip && this.ee) {
                    const audioId = cc.audioEngine.play(audioClip, loop, 1);
                    cc.audioEngine.setVolume(audioId, volume);
                }
            });
        }
    }

    public preloadAudio(): void {
        this.preload([
            "tx_xiaochu.mp3",
            "audio_removeIce.mp3", 
            "audio_paopao_luodi.mp3",
            "yx_paopaopengzhuang.mp3",
            "yx_win.mp3",
            "yx_huodexingxing.mp3"
        ]);
    }

    public preload(paths: string[]): void {
        // Implementation for preloading audio files
        paths.forEach(path => {
            const fullPath = `images/audio/${path}`;
            cc.resources.preload(fullPath, cc.AudioClip);
        });
    }

    public setVolume(volume: number): void {
        // Implementation for setting volume
    }

    public getVolume(): number {
        return cc.audioEngine.getVolume();
    }
}