// Every chart is its own iframe, and Streamlit serves component files with no cache validators, so without
// sharing each iframe re-downloads all of Highcharts and they all finish together. Fetch each file once per
// page and keep the Response on the Streamlit page; the promise is made by the parent's fetch so it does not
// depend on the iframe that started it staying alive.
function fetchShared(url) {
    let host = window;
    try {
        window.parent.document; // throws if the parent is cross-origin
        host = window.parent;
    } catch {}
    const cache = (host.__streamlitHighchartsResponses ??= {});
    const pending = (cache[url] ??= host.fetch(url));
    return pending
        .then(response => {
            if (!response.ok) throw new Error(`${response.status} ${url}`);
            return response.clone().text();
        })
        .catch(error => {
            if (cache[url] === pending) delete cache[url]; // let the next chart retry
            throw error;
        });
}

async function loadHighchartsAssets(assetUrls, callback) {
    const coreScripts = ['highcharts.js', 'highcharts-more.js'];
    const extraModules = Object.keys(assetUrls).filter(m => !coreScripts.includes(m));
    const names = [...coreScripts, ...extraModules].filter(name => assetUrls[name]);
    const urls = names.map(name => new URL(assetUrls[name], location.href).href);

    // Download in parallel, execute in order
    const sources = await Promise.allSettled(urls.map(fetchShared));
    sources.forEach((result, i) => {
        if (result.status === 'rejected') {
            console.warn(`Failed to load ${names[i]}, continuing...`, result.reason);
            return;
        }
        const script = document.createElement('script');
        script.textContent = `${result.value}\n//# sourceURL=${urls[i]}`;
        document.head.appendChild(script);
    });

    console.log('All Highcharts assets loaded');
    callback?.();
}
