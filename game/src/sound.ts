/** Original sound, synthesised in the browser: hull hum, engine, and the low roar of the hole. Silent until switched on. */
export function createSound() {
    let ctx: AudioContext | null = null;
    let out: GainNode;
    let noise: AudioBuffer;
    let hum: GainNode;
    let engine: GainNode;
    let band: BiquadFilterNode;
    let roar: GainNode;
    let on = false;
    let volume = 0.6;

    function open() {
        ctx = new AudioContext();
        out = new GainNode(ctx, { gain: 0 });
        out.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
        const d = noise.getChannelData(0);
        let brown = 0;
        for (let i = 0; i < d.length; i++) {
            brown = (brown + 0.03 * (Math.random() * 2 - 1)) / 1.03;
            // Fade the ends into each other so the loop has no seam.
            d[i] = brown * 6 * Math.min(1, i / 4000, (d.length - i) / 4000);
        }
        const source = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
        // Two notes a fifth apart, slightly out of tune with themselves: a hull that is never quite silent.
        hum = new GainNode(ctx, { gain: 0.05 });
        for (const [frequency, detune] of [
            [55, 0],
            [55, 7],
            [82.4, -5],
            [110, 4],
        ]) {
            const o = new OscillatorNode(ctx, { type: 'triangle', frequency, detune });
            o.connect(hum);
            o.start();
        }
        hum.connect(out);
        band = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 160, Q: 0.8 });
        engine = new GainNode(ctx, { gain: 0 });
        source.connect(band).connect(engine).connect(out);
        const deep = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 70, Q: 3 });
        roar = new GainNode(ctx, { gain: 0 });
        source.connect(deep).connect(roar).connect(out);
        source.start();
    }

    /** A short filtered burst. */
    function burst(frequency: number, seconds: number, gain: number, type: BiquadFilterType = 'bandpass') {
        if (!ctx || !on) return;
        const t = ctx.currentTime;
        const source = new AudioBufferSourceNode(ctx, { buffer: noise });
        const filter = new BiquadFilterNode(ctx, { type, frequency, Q: 1.1 });
        const env = new GainNode(ctx, { gain: 0 });
        env.gain.linearRampToValueAtTime(gain, t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
        source.connect(filter).connect(env).connect(out);
        source.start(t, Math.random() * 3, seconds + 0.05);
    }
    const level = () => ctx && out.gain.setTargetAtTime(on ? volume : 0, ctx.currentTime, 0.25);

    return {
        set(enabled: boolean, loudness = volume) {
            on = enabled;
            volume = loudness;
            if (on && !ctx) open();
            if (on) void ctx?.resume();
            level();
        },
        click() {
            burst(1900, 0.05, 1.6);
            setTimeout(() => burst(520, 0.12, 1.5), 45);
        },
        /** Two soft notes, rising. */
        found() {
            if (!ctx || !on) return;
            [440, 659.3].forEach((frequency, i) => {
                const t = ctx!.currentTime + i * 0.16;
                const o = new OscillatorNode(ctx!, { type: 'sine', frequency });
                const env = new GainNode(ctx!, { gain: 0 });
                env.gain.setValueAtTime(0, t);
                env.gain.linearRampToValueAtTime(0.16, t + 0.02);
                env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
                o.connect(env).connect(out);
                o.start(t);
                o.stop(t + 1.5);
            });
        },
        rush: () => burst(240, 1.8, 1.2, 'lowpass'),
        engine(speed: number, rush: number, heat: number) {
            if (!ctx) return;
            const t = ctx.currentTime;
            engine.gain.setTargetAtTime(Math.min(0.55, speed / 260) + rush * 0.5, t, 0.2);
            band.frequency.setTargetAtTime(140 + Math.min(speed, 400) * 1.6 + rush * 900, t, 0.25);
            roar.gain.setTargetAtTime(heat * 1.6, t, 0.4);
        },
        sleep(hidden: boolean) {
            if (ctx) void (hidden ? ctx.suspend() : on && ctx.resume());
        },
    };
}
