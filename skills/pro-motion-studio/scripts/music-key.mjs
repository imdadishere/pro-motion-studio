// Rough key estimate: Goertzel chroma over a window, Krumhansl profiles. node scripts/music-key.mjs <file> <from> <len>
import {execFileSync} from 'node:child_process';
const [file, from, len] = process.argv.slice(2);
const SR = 11025;
const b = execFileSync('ffmpeg', ['-v','error','-ss',from,'-t',len,'-i',file,'-ac','1','-ar',String(SR),'-f','f32le','-'], {maxBuffer: 1<<30});
const x = new Float32Array(b.buffer, b.byteOffset, b.byteLength/4);
const N = 4096, chroma = new Float64Array(12);
for (let o = 0; o + N < x.length; o += N) {
  for (let midi = 40; midi <= 88; midi++) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w);
    let s1 = 0, s2 = 0;
    for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); const s0 = x[o + i] * h + c * s1 - s2; s2 = s1; s1 = s0; }
    chroma[midi % 12] += Math.sqrt(s1 * s1 + s2 * s2 - c * s1 * s2);
  }
}
const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const maj = [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88], min = [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const corr = (p, r) => { const a = [...Array(12)].map((_, i) => p[(i - r + 12) % 12]); const ma = a.reduce((s,v)=>s+v,0)/12, mc = chroma.reduce((s,v)=>s+v,0)/12; let n=0,d1=0,d2=0; for (let i=0;i<12;i++){n+=(a[i]-ma)*(chroma[i]-mc);d1+=(a[i]-ma)**2;d2+=(chroma[i]-mc)**2;} return n/Math.sqrt(d1*d2); };
const res = [];
for (let r = 0; r < 12; r++) { res.push([names[r] + ' major', corr(maj, r)]); res.push([names[r] + ' minor', corr(min, r)]); }
res.sort((a, b) => b[1] - a[1]);
const mx = Math.max(...chroma);
console.log('chroma', names.map((n, i) => n + ':' + (chroma[i] / mx).toFixed(2)).join(' '));
console.log('top', res.slice(0, 4).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' | '));
