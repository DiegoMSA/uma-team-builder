/* Carga el motor de carreras (simulador/salida/motor.js, se descarga solo al simular) y reparte las carreras
   entre varios hilos. Funciona tambien desde file://: el hilo se crea con un Blob y, si el navegador no lo
   permite, se simula en la propia pagina por tandas. */
(function (root) {
  'use strict';

  const SRC = 'simulador/salida/motor.js';
  const CHUNK = 50;
  const WORKER = `
onmessage = e => {
  const m = e.data;
  try {
    if (m.type === 'init') { wasm_bindgen.initSync({ module: m.wasm }); wasm_bindgen.iniciar(m.datos); postMessage({ type: 'ready' }); }
    else postMessage({ type: 'done', result: wasm_bindgen.simular(m.request) });
  } catch (err) { postMessage({ type: 'error', message: String(err) }); }
};`;

  let loading = null;     // promesa del script del motor
  let runners = null;     // hilos listos: cada uno es una funcion peticion -> resultado

  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

  function load() {
    loading ||= new Promise((resolve, reject) => {
      if (root.SIM_MOTOR) { resolve(root.SIM_MOTOR); return; }
      const script = document.createElement('script');
      script.src = SRC;
      script.onload = () => (root.SIM_MOTOR ? resolve(root.SIM_MOTOR) : reject(new Error('missing')));
      script.onerror = () => { loading = null; script.remove(); reject(new Error('missing')); };
      document.head.append(script);
    });
    return loading;
  }

  function startWorker(url, wasm, datos) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(url);
      let pending = null;
      worker.onerror = e => { const x = new Error(e.message || 'worker'); if (pending) pending.reject(x); else reject(x); };
      worker.onmessage = e => {
        const m = e.data;
        if (m.type === 'ready') {
          resolve(request => new Promise((ok, fail) => { pending = { resolve: ok, reject: fail }; worker.postMessage({ type: 'run', request }); }));
        } else if (m.type === 'done') pending.resolve(m.result);
        else (pending || { reject }).reject(new Error(m.message));
      };
      worker.postMessage({ type: 'init', wasm, datos });
    });
  }

  // sin hilos: el mismo motor en la pagina, dejando que se pinte entre tanda y tanda
  function inPage(motor, wasm, datos) {
    const api = new Function(`${motor.glue}\nreturn wasm_bindgen;`)();
    api.initSync({ module: wasm });
    api.iniciar(datos);
    return request => new Promise((ok, fail) => setTimeout(() => { try { ok(api.simular(request)); } catch (e) { fail(e); } }, 0));
  }

  async function start() {
    if (runners) return runners;
    const motor = await load();
    const wasm = bytes(motor.wasm), datos = bytes(motor.datos);
    try {
      const url = URL.createObjectURL(new Blob([motor.glue, '\n', WORKER], { type: 'text/javascript' }));
      const n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
      runners = await Promise.all(Array.from({ length: n }, () => startWorker(url, wasm, datos)));
    } catch {
      runners = [inPage(motor, wasm, datos)];
    }
    return runners;
  }

  // jobs = { a: { track, build, mates, strength }, b: ... }; devuelve por clave { races, hits, places, mates, unknown }:
  // hits y places son de la build, y mates trae lo mismo de cada companera
  const tally = () => ({ hits: {}, places: Array(12).fill(0) });
  function add(sum, runner) {
    for (const [id, n] of Object.entries(runner.hits)) sum.hits[id] = (sum.hits[id] || 0) + n;
    runner.places.forEach((n, i) => { sum.places[i] += n; });
  }
  async function run(jobs, races, onProgress) {
    const free = await start();
    const out = {};
    const queue = [];
    for (const [key, job] of Object.entries(jobs)) {
      out[key] = { races: 0, ...tally(), mates: (job.mates || []).map(tally), unknown: [] };
      for (let from = 0; from < races; from += CHUNK) queue.push({ key, request: { ...job, from, count: Math.min(CHUNK, races - from) } });
    }
    const total = queue.length;
    let done = 0;
    try {
      await Promise.all(free.map(async simulate => {
        for (let task = queue.shift(); task; task = queue.shift()) {
          const res = JSON.parse(await simulate(JSON.stringify(task.request)));
          const sum = out[task.key];
          sum.races += res.races;
          sum.unknown = res.unknown;
          const [me, ...mates] = res.runners;
          add(sum, me);
          mates.forEach((mate, i) => add(sum.mates[i], mate));
          onProgress?.(++done / total);
        }
      }));
    } catch (error) {
      runners = null;          // un fallo del motor deja los hilos inservibles
      throw error;
    }
    return { sides: out, version: root.SIM_MOTOR.version };
  }

  root.Simulador = { run };
})(window);
