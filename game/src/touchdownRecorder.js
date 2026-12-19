// 10 Hz touchdown recorder. One trace per sortie; the debrief graph is drawn from these samples.
export function createRecorder(hz = 10) {
  return {
    hz,
    samples: [],
    events: [],
    reset() {
      this.samples.length = 0;
      this.events.length = 0;
    },
    event(name, t, data = {}) {
      this.events.push({ name, t: Number(t.toFixed(2)), ...data });
    },
    sample(s) {
      this.samples.push({
        t: Number((s.t || 0).toFixed(2)),
        altitude: Number((s.altitude ?? 0).toFixed(1)),
        speed: Number((s.speed ?? 0).toFixed(1)),
        sink: Number((s.sink ?? 0).toFixed(1)),
        bank: Number((s.bank ?? 0).toFixed(1)),
        gust: Number((s.gust ?? 0).toFixed(1)),
        event: s.event || '',
      });
    },
    trace() {
      return this.samples;
    },
    length() {
      return this.samples.length;
    },
  };
}

export function recordTrace(durationSec, sampleFn, hz = 10) {
  const count = Math.floor(durationSec * hz) + 1;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const t = i / hz;
    const s = sampleFn(t, i) || {};
    out.push({
      t: Number(t.toFixed(2)),
      altitude: Number((s.altitude ?? 0).toFixed(1)),
      speed: Number((s.speed ?? 0).toFixed(1)),
      sink: Number((s.sink ?? 0).toFixed(1)),
      bank: Number((s.bank ?? 0).toFixed(1)),
      gust: Number((s.gust ?? 0).toFixed(1)),
      event: s.event || '',
    });
  }
  return out;
}

export function traceLengthMatches(trace, durationSec, hz = 10) {
  return trace.length === Math.floor(durationSec * hz) + 1;
}

export function recordFromState(recorder, t, state, event = '') {
  recorder.sample({
    t,
    altitude: state.altitude,
    speed: state.speed,
    sink: state.sinkFpm,
    bank: state.bank,
    gust: state.gust,
    event,
  });
}

export function traceStats(trace) {
  if (!trace || trace.length === 0) {
    return { maxAlt: 0, maxSpeed: 0, maxSink: 0, duration: 0, touchdownIndex: -1 };
  }
  let maxAlt = 0;
  let maxSpeed = 0;
  let maxSink = 0;
  let touchdownIndex = -1;
  for (let i = 0; i < trace.length; i += 1) {
    const s = trace[i];
    if (s.altitude > maxAlt) maxAlt = s.altitude;
    if (s.speed > maxSpeed) maxSpeed = s.speed;
    if (s.sink > maxSink) maxSink = s.sink;
    if (touchdownIndex < 0 && (s.event === 'TOUCHDOWN' || (i > 0 && trace[i - 1].altitude > 0.5 && s.altitude <= 0.5))) touchdownIndex = i;
  }
  return { maxAlt, maxSpeed, maxSink, duration: trace[trace.length - 1].t, touchdownIndex };
}
