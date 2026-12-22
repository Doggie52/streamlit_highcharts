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

const executedAssets = new Set(); // running highcharts.js twice throws, so a retry only runs what is missing

// Returns whether everything loaded. The keys of assetUrls are in load order, highcharts.js first.
async function loadHighchartsAssets(assetUrls) {
    const names = Object.keys(assetUrls).filter(name => !executedAssets.has(name));
    const urls = names.map(name => new URL(assetUrls[name], location.href).href);

    // Download in parallel, execute in order
    const sources = await Promise.allSettled(urls.map(fetchShared));
    for (const [i, result] of sources.entries()) {
        if (result.status === 'rejected') {
            console.warn(`Failed to load ${names[i]}, will retry on the next render`, result.reason);
            if (names[i] === 'highcharts.js') break; // the rest cannot run without it
            continue;
        }
        const script = document.createElement('script');
        script.textContent = `${result.value}\n//# sourceURL=${urls[i]}`;
        document.head.appendChild(script);
        executedAssets.add(names[i]);
    }

    return Object.keys(assetUrls).every(name => executedAssets.has(name));
}
