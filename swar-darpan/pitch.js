// YIN pitch detector (de Cheveigné & Kawahara, 2002).
// Returns { freq, clarity } or null when no clear pitch is found.
(function (root) {
  function detectPitchYIN(buf, sampleRate, opts) {
    opts = opts || {};
    const minFreq = opts.minFreq || 80;
    const maxFreq = opts.maxFreq || 2500;
    const threshold = opts.threshold || 0.12;

    const W = Math.floor(buf.length / 2);
    const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
    const maxLag = Math.min(W - 1, Math.ceil(sampleRate / minFreq));
    if (maxLag <= minLag) return null;

    // Difference function d(tau)
    const d = new Float32Array(maxLag + 1);
    for (let tau = 1; tau <= maxLag; tau++) {
      let sum = 0;
      for (let i = 0; i < W; i++) {
        const diff = buf[i] - buf[i + tau];
        sum += diff * diff;
      }
      d[tau] = sum;
    }

    // Cumulative mean normalized difference d'(tau)
    const cmnd = new Float32Array(maxLag + 1);
    cmnd[0] = 1;
    let running = 0;
    for (let tau = 1; tau <= maxLag; tau++) {
      running += d[tau];
      cmnd[tau] = running > 0 ? (d[tau] * tau) / running : 1;
    }

    // Absolute threshold: first dip below threshold, then walk to its local minimum
    let tauEst = -1;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (cmnd[tau] < threshold) {
        while (tau + 1 <= maxLag && cmnd[tau + 1] < cmnd[tau]) tau++;
        tauEst = tau;
        break;
      }
    }
    if (tauEst === -1) {
      // fall back to global minimum if it is reasonably clear
      let best = minLag;
      for (let tau = minLag + 1; tau <= maxLag; tau++) if (cmnd[tau] < cmnd[best]) best = tau;
      if (cmnd[best] > 0.3) return null;
      tauEst = best;
    }

    // Parabolic interpolation for sub-sample accuracy
    let betterTau = tauEst;
    if (tauEst > 1 && tauEst < maxLag) {
      const s0 = cmnd[tauEst - 1], s1 = cmnd[tauEst], s2 = cmnd[tauEst + 1];
      const denom = 2 * (2 * s1 - s2 - s0);
      if (denom !== 0) betterTau = tauEst + (s2 - s0) / denom;
    }

    return { freq: sampleRate / betterTau, clarity: 1 - cmnd[tauEst] };
  }

  function rms(buf) {
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / buf.length);
  }

  root.Pitch = { detectPitchYIN, rms };
  if (typeof module !== 'undefined') module.exports = root.Pitch;
})(typeof window !== 'undefined' ? window : globalThis);
