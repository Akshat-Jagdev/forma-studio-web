import { writeFile } from 'node:fs/promises';
export async function browser(url, width = 1440, height = 1000) {
  let currentWidth = width;
  const target = await fetch('http://127.0.0.1:' + process.env.CDP_PORT + '/json/new?' + encodeURIComponent(url), {
    method: 'PUT'
  }).then(r => r.json());
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = no;
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pending.get(m.id);
      if (p) {
        pending.delete(m.id);
        m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
      }
    } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id;
    pending.set(key, {
      resolve,
      reject
    });
    ws.send(JSON.stringify({
      id: key,
      method,
      params
    }));
    setTimeout(() => {
      if (pending.has(key)) {
        pending.delete(key);
        reject(Error('CDP timeout: ' + method));
      }
    }, 15000).unref();
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false
  });
  await send('Page.navigate', {
    url
  });
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
    return r.result.value;
  };
  for (let n = 0; n < 80; n++) {
    if (await evaluate("document.readyState==='complete'")) break;
    await new Promise(r => setTimeout(r, 100));
  }
  await evaluate('document.fonts.ready.then(()=>true)');
  return {
    send,
    evaluate,
    errors,
    resize: async (w, h = 1000) => {
      currentWidth = w;
      return send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: false
      });
    },
    screenshot: async (path, full = false) => {
      const metrics = await send('Page.getLayoutMetrics');
      const clip = full ? {
        x: 0,
        y: 0,
        width: currentWidth,
        height: Math.ceil(metrics.cssContentSize.height),
        scale: 1
      } : undefined;
      const r = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: full,
        ...(clip ? {
          clip
        } : {})
      });
      await writeFile(path, Buffer.from(r.data, 'base64'));
    },
    close: async () => {
      ws.close();
      await fetch('http://127.0.0.1:' + process.env.CDP_PORT + '/json/close/' + target.id);
    }
  };
}
if (process.argv[2] === 'smoke') {
  const b = await browser('about:blank');
  console.log(await b.evaluate('navigator.userAgent'));
  await b.close();
}
