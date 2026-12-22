// ==UserScript==
// @name         Spektrum CMS – Autorenansicht exportieren
// @namespace    https://www.spektrum.de/
// @version      0.3.12
// @description  Exportiert Artikel mit eingebetteten Bildern, optionaler Kommentarfunktion und PDF-Druckansicht.
// @match        https://www.spektrum.de/sixcms/detail.php*
// @match        https://www.spektrum.de/sixcms/admin/content*
// @grant        GM_xmlhttpRequest
// @connect      static.spektrum.de
// @connect      spektrum.de
// @homepageURL  https://thisisbert.github.io/Spektrum-Userscripts/
// @supportURL   https://github.com/ThisIsBert/Spektrum-Userscripts/issues
// @updateURL    https://raw.githubusercontent.com/ThisIsBert/Spektrum-Userscripts/main/spektrum-autorenansicht.user.js
// @downloadURL  https://raw.githubusercontent.com/ThisIsBert/Spektrum-Userscripts/main/spektrum-autorenansicht.user.js
// ==/UserScript==

(function () {
    'use strict';

    const VERSION = '0.3.12';

    const FONT_BASE =
        'https://static.spektrum.de/js_css/assets/fonts/custom/';

    const FONT_FILES = [
        {
            weight: 300,
            style: 'normal',
            url: FONT_BASE + 'Roboto_Condensed-300-latin-normal.woff2'
        },
        {
            weight: 400,
            style: 'normal',
            url: FONT_BASE + 'Roboto_Condensed-400-latin-normal.woff2'
        },
        {
            weight: 700,
            style: 'normal',
            url: FONT_BASE + 'Roboto_Condensed-700-latin-normal.woff2'
        },
        {
            weight: 300,
            style: 'italic',
            url: FONT_BASE + 'Roboto_Condensed-300-latin-italic.woff2'
        },
        {
            weight: 400,
            style: 'italic',
            url: FONT_BASE + 'Roboto_Condensed-400-latin-italic.woff2'
        },
        {
            weight: 700,
            style: 'italic',
            url: FONT_BASE + 'Roboto_Condensed-700-latin-italic.woff2'
        }
    ];

    if (document.getElementById('id6AdminFrameListFrame') &&
        document.getElementById('id6AdminFrameDetailFrame')) {
        initBatchDashboard();
        return;
    }

    if (!document.querySelector('#main article.content')) {
        return;
    }

    initBatchResponder();
    createExportButton();


    // ============================================================
    // STAPEL-EXPORT AUS DER ZWEI-FRAME-CMS-ANSICHT
    // ============================================================

    function initBatchDashboard() {
        if (document.getElementById('sdw-batch-controls')) return;

        const listFrame = document.getElementById('id6AdminFrameListFrame');
        const detailFrame = document.getElementById('id6AdminFrameDetailFrame');
        if (!listFrame || !detailFrame) return;

        const host = document.createElement('div');
        host.id = 'sdw-batch-controls';
        const shadow = host.attachShadow({mode: 'open'});
        const style = document.createElement('style');
        style.textContent = 
            ':host{all:initial;position:fixed;z-index:2147483647;left:12px;top:12px;' +
            'font:13px/1.45 Arial,sans-serif;color-scheme:light}' +
            ':host([data-collapsed="true"]) .box{display:none}' +
            ':host([data-collapsed="false"]) .mini{display:none}' +
            '.mini{width:27px;height:27px}' +
            '.mini button{box-sizing:border-box;width:27px;height:27px;padding:0;' +
            'border:1px solid #8b9296;border-radius:6px;background:#ebeff1;' +
            'color:#36434b;opacity:.54;box-shadow:none;font:17px Arial,sans-serif;' +
            'cursor:grab;touch-action:none;user-select:none;transition:opacity .15s}' +
            '.mini button:hover,.mini button:focus-visible{opacity:1;background:#fff}' +
            '.mini button:active{cursor:grabbing}' +
            '.box{box-sizing:border-box;width:360px;max-width:calc(100vw - 16px);' +
            'max-height:calc(100vh - 16px);overflow:auto;padding:12px 14px;' +
            'background:#fff;color:#222;border:2px solid #235b6c;border-radius:8px;' +
            'box-shadow:0 3px 16px #0005}' +
            '.header{display:flex;gap:6px;justify-content:space-between;align-items:center;' +
            'cursor:grab;touch-action:none;user-select:none;padding-bottom:2px}' +
            '.header:active{cursor:grabbing}' +
            '.header strong{font-size:15px;color:#222}' +
            '.header .collapse{width:26px;height:26px;padding:0;background:#f3f5f6;' +
            'color:#304e5c;border:1px solid #aebdc4;border-radius:4px;' +
            'font:bold 20px Arial,sans-serif;line-height:20px;cursor:pointer}' +
            '.header .collapse:hover{background:#e0edf3}' +
            'p{margin:5px 0;color:#444}' +
            'label{display:flex;align-items:center;gap:5px;margin:9px 0;cursor:pointer}' +
            'input{accent-color:#235b6c}' +
            '.actions{display:flex;flex-wrap:wrap;gap:7px}' +
            '.actions button{font:600 13px Arial,sans-serif;padding:9px 11px;' +
            'border-radius:5px;border:1px solid #235b6c;' +
            'background:#235b6c;color:#fff;cursor:pointer}' +
            '.actions button[disabled]{opacity:.5;cursor:wait}' +
            '.actions button.secondary{background:#fff;color:#235b6c}' +
            '.status{margin-top:9px;font-size:12px;max-height:125px;overflow:auto;' +
            'white-space:pre-wrap;overflow-wrap:anywhere;color:#333}';

        const mini = document.createElement('div');
        mini.className = 'mini';
        const miniButton = document.createElement('button');
        miniButton.type = 'button';
        miniButton.textContent = '▤';
        miniButton.setAttribute('aria-label',
            'Autorenansichten öffnen – Symbol ziehen, um es zu verschieben');
        miniButton.title = 'Autorenansichten öffnen · Zum Verschieben ziehen';
        mini.appendChild(miniButton);

        const box = document.createElement('div');
        box.className = 'box';
        const header = document.createElement('div');
        header.className = 'header';
        header.title = 'Bedienfeld durch Ziehen verschieben';
        const heading = document.createElement('strong');
        heading.textContent = 'Autorenansichten als ZIP';
        const collapseButton = document.createElement('button');
        collapseButton.className = 'collapse';
        collapseButton.type = 'button';
        collapseButton.textContent = '−';
        collapseButton.title = 'Bedienfeld einklappen';
        collapseButton.setAttribute('aria-label', 'Bedienfeld einklappen');
        header.append(heading, collapseButton);

        const subtitle = document.createElement('p');
        subtitle.textContent = 'Alle Treffer der aktuellen CMS-Suche, auch über mehrere Seiten.';
        const label = document.createElement('label');
        const withComments = document.createElement('input');
        withComments.type = 'checkbox';
        withComments.checked = true;
        label.append(withComments, document.createTextNode(' Mit Kommentarfunktion'));
        const actions = document.createElement('div');
        actions.className = 'actions';
        const startButton = document.createElement('button');
        startButton.type = 'button';
        startButton.textContent = 'Gesamte Suchliste exportieren';
        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.className = 'secondary';
        cancelButton.textContent = 'Abbrechen';
        cancelButton.disabled = true;
        actions.append(startButton, cancelButton);
        const status = document.createElement('div');
        status.className = 'status';
        status.setAttribute('role', 'status');
        status.textContent = 'Bereit. Das CMS bleibt während des Exports geöffnet.';
        box.append(header, subtitle, label, actions, status);
        shadow.append(style, mini, box);
        document.body.appendChild(host);

        // Position und Klappzustand bleiben auch nach einem CMS-Neuladen erhalten.
        const storageKey = 'sdw-autorenansicht-batch-panel-v1';
        let saved = {};
        try {
            const value = JSON.parse(localStorage.getItem(storageKey));
            if (value && typeof value === 'object') saved = value;
        } catch (_) { /* Speicher kann durch Browserrichtlinien gesperrt sein. */ }

        const initialX = Number.isFinite(saved.x) ? saved.x : 12;
        const initialY = Number.isFinite(saved.y) ? saved.y :
            Math.max(8, window.innerHeight - 330);
        host.style.left = initialX + 'px';
        host.style.top = initialY + 'px';

        function clampPosition() {
            const rect = host.getBoundingClientRect();
            const x = Math.min(Math.max(8, rect.left),
                Math.max(8, window.innerWidth - rect.width - 8));
            const y = Math.min(Math.max(8, rect.top),
                Math.max(8, window.innerHeight - rect.height - 8));
            host.style.left = x + 'px';
            host.style.top = y + 'px';
        }

        function saveLayout() {
            try {
                localStorage.setItem(storageKey, JSON.stringify({
                    x: parseFloat(host.style.left),
                    y: parseFloat(host.style.top),
                    collapsed: host.dataset.collapsed === 'true'
                }));
            } catch (_) { /* Ohne Speicherung weiterhin frei beweglich. */ }
        }

        function setCollapsed(value) {
            host.dataset.collapsed = String(value);
            miniButton.setAttribute('aria-expanded', String(!value));
            miniButton.setAttribute('aria-controls', 'sdw-batch-panel');
            clampPosition();
            saveLayout();
        }

        box.id = 'sdw-batch-panel';
        setCollapsed(saved.collapsed === true);
        collapseButton.addEventListener('click', () => setCollapsed(true));

        // Verschieben über die Kopfzeile oder das kleine Symbol.
        // Kurzes Antippen des Symbols klappt das Bedienfeld auf.
        function enableDragging(handle, opensOnTap) {
            let drag = null;
            handle.addEventListener('pointerdown', event => {
                if (event.button !== 0 || (event.target.closest('button') &&
                    event.target !== miniButton)) return;
                const rect = host.getBoundingClientRect();
                drag = {
                    id: event.pointerId,
                    x: event.clientX,
                    y: event.clientY,
                    left: rect.left,
                    top: rect.top,
                    moved: false
                };
                handle.setPointerCapture(event.pointerId);
                event.preventDefault();
            });

            handle.addEventListener('pointermove', event => {
                if (!drag || drag.id !== event.pointerId) return;
                const dx = event.clientX - drag.x;
                const dy = event.clientY - drag.y;
                if (!drag.moved && Math.hypot(dx, dy) < 5) return;
                drag.moved = true;
                const width = host.getBoundingClientRect().width;
                const height = host.getBoundingClientRect().height;
                const left = Math.min(Math.max(8, drag.left + dx),
                    Math.max(8, window.innerWidth - width - 8));
                const top = Math.min(Math.max(8, drag.top + dy),
                    Math.max(8, window.innerHeight - height - 8));
                host.style.left = left + 'px';
                host.style.top = top + 'px';
            });

            handle.addEventListener('pointerup', event => {
                if (!drag || drag.id !== event.pointerId) return;
                const moved = drag.moved;
                drag = null;
                if (handle.hasPointerCapture(event.pointerId)) {
                    handle.releasePointerCapture(event.pointerId);
                }
                if (moved) saveLayout();
                else if (opensOnTap) setCollapsed(false);
            });
            handle.addEventListener('pointercancel', () => { drag = null; });
        }
        enableDragging(miniButton, true);
        enableDragging(header, false);
        // Tastaturbedienung (Enter/Leertaste) erzeugt kein pointerup.
        miniButton.addEventListener('click', event => {
            if (event.detail === 0) setCollapsed(false);
        });
        window.addEventListener('resize', () => {
            clampPosition();
            saveLayout();
        });

        let cancelled = false;
        cancelButton.addEventListener('click', () => {
            cancelled = true;
            cancelButton.disabled = true;
            status.textContent = 'Abbruch angefordert. Der laufende Artikel wird noch fertiggestellt.';
        });

        startButton.addEventListener('click', async () => {
            cancelled = false;
            startButton.disabled = true;
            withComments.disabled = true;
            cancelButton.disabled = false;
            const successes = [];
            const failures = [];
            try {
                status.textContent = 'Ermittle sämtliche Seiten der aktuellen CMS-Suchliste …';
                const items = await collectBatchItems(listFrame, message => {
                    status.textContent = message;
                }, () => cancelled);
                if (!items.length) throw new Error('Die Suchliste enthält keine exportierbaren Einträge.');
                status.textContent = items.length + ' Treffer gefunden. Starte Export …';

                for (let index = 0; index < items.length; index++) {
                    if (cancelled) break;
                    const item = items[index];
                    const prefix = (index + 1) + '/' + items.length + ': ' + item.title;
                    status.textContent = prefix + '\nLade Artikelvorschau …';
                    try {
                        const exported = await exportViaCmsPreview(
                            detailFrame, item, withComments.checked,
                            phase => { status.textContent = prefix + '\n' + phase; }
                        );
                        const uniqueName = item.id + '_' + exported.filename;
                        successes.push({name: uniqueName, content: exported.html});
                    } catch (error) {
                        console.warn('[Autorenansicht Batch]', item.id, error);
                        failures.push(item.id + ' ' + item.title + ': ' +
                            (error?.message || String(error)));
                    }
                }

                if (!successes.length) {
                    throw new Error('Kein Artikel konnte exportiert werden. ' +
                        failures.slice(0, 3).join(' | '));
                }
                if (failures.length || cancelled) {
                    successes.push({
                        name: 'Exportprotokoll.txt',
                        content: 'Spektrum Autorenansichten – Batch-Export\n' +
                            'Erfolgreich: ' + (successes.length) + ' von ' + items.length + '\n' +
                            (cancelled ? 'Vorgang vorzeitig abgebrochen.\n' : '') +
                            (failures.length ? '\nFehler:\n' + failures.join('\n') : '')
                    });
                }
                const htmlCount = successes.filter(entry => entry.name.endsWith('.html')).length;
                status.textContent = 'Packe ' + htmlCount + ' HTML-Dateien in das ZIP-Archiv …';
                const zip = makeStoredZip(successes);
                downloadBatchBlob(zip, 'Spektrum_Autorenansichten_' + htmlCount + '_Artikel.zip');
                status.textContent = htmlCount + ' HTML-Dateien als ZIP gespeichert.' +
                    (failures.length ? '\n' + failures.length +
                        ' fehlgeschlagen; Details in Exportprotokoll.txt.' : '') +
                    (cancelled ? '\nExport vorzeitig beendet.' : '');
            } catch (error) {
                status.textContent = 'Export nicht abgeschlossen: ' +
                    (error?.message || String(error));
                console.error('[Autorenansicht Batch]', error);
            } finally {
                startButton.disabled = false;
                withComments.disabled = false;
                cancelButton.disabled = true;
            }
        });
    }

    async function collectBatchItems(listFrame, setStatus, isCancelled) {
        let listDoc;
        let listUrl;
        try {
            listDoc = listFrame.contentDocument;
            listUrl = new URL(listFrame.contentWindow.location.href);
        } catch (_) {
            throw new Error('Auf das linke Suchlisten-Frame kann nicht zugegriffen werden.');
        }
        if (!listDoc || !listDoc.querySelector('ul.cs6AdminListResultBlock')) {
            throw new Error('Links ist derzeit keine geladene CMS-Suchergebnisliste sichtbar.');
        }
        const firstLink = listDoc.querySelector(
            '#id6AdminResultInfo_jumpbar a[data-page~="first_page"]'
        );
        const firstUrl = firstLink
            ? new URL(firstLink.getAttribute('href'), listUrl)
            : new URL(listUrl.href);
        if (!firstLink) firstUrl.searchParams.set('skip', '0');

        const seenPages = new Set();
        const seenItems = new Map();
        let pageUrl = firstUrl;
        let pageNumber = 0;
        while (pageUrl && pageNumber < 2000) {
            if (isCancelled()) break;
            if (seenPages.has(pageUrl.href)) throw new Error('Seitennavigation enthält eine Schleife.');
            seenPages.add(pageUrl.href);
            pageNumber++;
            let page;
            if (pageUrl.href === listUrl.href) {
                page = listDoc;
            } else {
                const response = await fetch(pageUrl.href, {
                    credentials: 'same-origin', cache: 'no-store'
                });
                if (!response.ok) {
                    throw new Error('Ergebnisseite ' + pageNumber +
                        ' konnte nicht geladen werden (HTTP ' + response.status + ').');
                }
                page = new DOMParser().parseFromString(await response.text(), 'text/html');
            }
            const elements = [...page.querySelectorAll('li.cs6AdminListResultElement')];
            if (!elements.length) {
                throw new Error('Keine Treffer auf Ergebnisseite ' + pageNumber +
                    ' – möglicherweise ist die CMS-Sitzung abgelaufen.');
            }
            for (const li of elements) {
                const fallback = li.querySelector('a.cs6AdminFallbackLink[href]');
                const opener = li.querySelector(
                    '.cs6AdminPseudoLink[data-href], a[href*="/sixcms/admin/content/switch.php"]'
                );
                let entryUrl;
                try {
                    entryUrl = new URL(fallback?.getAttribute('href') ||
                        opener?.getAttribute('data-href') ||
                        opener?.getAttribute('href'), pageUrl);
                } catch (_) { continue; }
                const id = entryUrl.searchParams.get('id');
                const areaId = entryUrl.searchParams.get('area_id');
                if (!id || !/^\d+$/.test(id) || !areaId) continue;
                const titleLink = li.querySelector(
                    '.article-details .title a, .cs6AdminListResultEntry ' +
                    'a[href*="/sixcms/admin/content/switch.php"]'
                );
                const title = (titleLink?.textContent || 'Eintrag ' + id)
                    .trim().replace(/\s+/g, ' ');
                if (!seenItems.has(id)) {
                    seenItems.set(id, {id, areaId, title});
                }
            }
            setStatus('Suchliste: ' + seenItems.size +
                ' Treffer auf ' + pageNumber + ' Ergebnisseite(n) erfasst …');
            const nextLink = page.querySelector(
                '#id6AdminResultInfo_jumpbar a[data-page~="next_page"]'
            );
            pageUrl = nextLink
                ? new URL(nextLink.getAttribute('href'), pageUrl) : null;
        }
        if (pageUrl && !isCancelled()) {
            throw new Error('Zu viele Ergebnisseiten. Vorgang vorsichtshalber beendet.');
        }
        return [...seenItems.values()];
    }

    function exportViaCmsPreview(detailFrame, item, withComments, setStatus) {
        return new Promise((resolve, reject) => {
            let done = false;
            let requested = false;
            const token = Date.now().toString(36) +
                Math.random().toString(36).slice(2);
            const timer = setTimeout(() => {
                finish(new Error('Die Vorschau oder der Export hat nicht rechtzeitig geantwortet.'));
            }, 180000);

            function finish(error, result) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                window.removeEventListener('message', onMessage);
                if (error) reject(error);
                else resolve(result);
            }

            function isWithinDetail(source) {
                try {
                    let current = source;
                    for (let depth = 0; depth < 12; depth++) {
                        if (current === detailFrame.contentWindow) return true;
                        if (!current || current === window ||
                            current === current.parent) return false;
                        current = current.parent;
                    }
                } catch (_) { return false; }
                return false;
            }

            function onMessage(event) {
                if (done || event.origin !== location.origin ||
                    !isWithinDetail(event.source)) return;
                const data = event.data;
                if (!data || data.articleId !== item.id) return;
                if (data.type === 'sdw-batch-ready' && !requested) {
                    requested = true;
                    setStatus('Vorschau geladen; erstelle HTML-Datei …');
                    event.source.postMessage({
                        type: 'sdw-batch-export-request',
                        articleId: item.id, token, withComments
                    }, location.origin);
                } else if (data.token === token && data.type === 'sdw-batch-progress') {
                    setStatus(data.status);
                } else if (data.token === token && data.type === 'sdw-batch-result') {
                    if (typeof data.html !== 'string' || !data.html.startsWith('<!doctype html>')) {
                        finish(new Error('Ungültiges HTML aus der Artikelvorschau erhalten.'));
                    } else {
                        finish(null, {title: data.title, filename: data.filename, html: data.html});
                    }
                } else if (data.token === token && data.type === 'sdw-batch-error') {
                    finish(new Error(data.error || 'Vorschau meldet einen unbekannten Fehler.'));
                }
            }
            window.addEventListener('message', onMessage);

            // Identisch zur üblichen CMS-Detailansicht: rechte Seite lädt
            // switch.php mit ausgewählter Artikel-ID und Preview-Tab.
            const url = new URL('/sixcms/admin/content/switch.php', location.origin);
            const current = new URL(detailFrame.getAttribute('src'), location.href);
            const list = document.getElementById('id6AdminFrameListFrame');
            let listUrl = null;
            try { listUrl = new URL(list.contentWindow.location.href); } catch (_) {}
            const widget = listUrl?.searchParams.get('widget') ||
                current.searchParams.get('widget');
            if (widget) url.searchParams.set('widget', widget);
            url.searchParams.set('id', item.id);
            url.searchParams.set('area_id', item.areaId);
            url.searchParams.set('show', 'detail');
            url.searchParams.set('show_card', 'preview');
            detailFrame.src = url.href;
        });
    }

    // Auf der eingebetteten Artikelvorschau anmelden und den bestehenden
    // Einzelexport auf Anforderung an das äußere CMS-Fenster zurückgeben.
    function initBatchResponder() {
        if (window.top === window) return;
        const articleId = new URLSearchParams(location.search).get('id');
        if (!articleId) return;
        let busy = false;
        window.addEventListener('message', async event => {
            const data = event.data;
            if (event.origin !== location.origin || event.source !== window.top ||
                data?.type !== 'sdw-batch-export-request' ||
                data.articleId !== articleId || busy) return;
            busy = true;
            try {
                const exported = await exportArticle(Boolean(data.withComments), status => {
                    window.top.postMessage({
                        type: 'sdw-batch-progress', articleId, token: data.token, status
                    }, location.origin);
                }, {download: false});
                window.top.postMessage({
                    type: 'sdw-batch-result', articleId, token: data.token,
                    title: exported.title, filename: exported.filename, html: exported.html
                }, location.origin);
            } catch (error) {
                window.top.postMessage({
                    type: 'sdw-batch-error', articleId, token: data.token,
                    error: error?.message || String(error)
                }, location.origin);
            } finally {
                busy = false;
            }
        });
        window.top.postMessage({type: 'sdw-batch-ready', articleId}, location.origin);
    }

    // ZIP ohne externe Bibliothek. Methode 0 (STORE) ist breit kompatibel.
    // Bilder sind bereits als Daten-URLs in den HTML-Dateien enthalten.
    function makeStoredZip(entries) {
        if (!entries.length || entries.length > 65535) {
            throw new Error('Ungültige Anzahl von ZIP-Dateien.');
        }
        const encoder = new TextEncoder();
        const crcTable = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) {
                c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
            }
            crcTable[n] = c >>> 0;
        }
        function checksum(bytes) {
            let crc = 0xffffffff;
            for (const byte of bytes) {
                crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
            }
            return (crc ^ 0xffffffff) >>> 0;
        }
        const now = new Date();
        const dosTime = (now.getHours() << 11) |
            (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
        const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) |
            ((now.getMonth() + 1) << 5) | now.getDate();
        const local = [];
        const central = [];
        let offset = 0;
        let centralSize = 0;
        for (const entry of entries) {
            const nameBytes = encoder.encode(entry.name);
            const bytes = encoder.encode(entry.content);
            if (nameBytes.length > 65535 || bytes.length > 0xffffffff ||
                offset + bytes.length + nameBytes.length + 30 > 0xffffffff) {
                throw new Error('ZIP-Datei überschreitet das unterstützte Größenlimit.');
            }
            const crc = checksum(bytes);
            const header = new Uint8Array(30 + nameBytes.length);
            const h = new DataView(header.buffer);
            h.setUint32(0, 0x04034b50, true);
            h.setUint16(4, 20, true);   // ZIP-Version
            h.setUint16(6, 0x0800, true); // UTF-8-Dateinamen
            h.setUint16(8, 0, true);    // keine Kompression
            h.setUint16(10, dosTime, true);
            h.setUint16(12, dosDate, true);
            h.setUint32(14, crc, true);
            h.setUint32(18, bytes.length, true);
            h.setUint32(22, bytes.length, true);
            h.setUint16(26, nameBytes.length, true);
            header.set(nameBytes, 30);
            local.push(header, bytes);

            const record = new Uint8Array(46 + nameBytes.length);
            const v = new DataView(record.buffer);
            v.setUint32(0, 0x02014b50, true);
            v.setUint16(4, 20, true);
            v.setUint16(6, 20, true);
            v.setUint16(8, 0x0800, true);
            v.setUint16(10, 0, true);
            v.setUint16(12, dosTime, true);
            v.setUint16(14, dosDate, true);
            v.setUint32(16, crc, true);
            v.setUint32(20, bytes.length, true);
            v.setUint32(24, bytes.length, true);
            v.setUint16(28, nameBytes.length, true);
            v.setUint32(42, offset, true);
            record.set(nameBytes, 46);
            central.push(record);
            offset += header.length + bytes.length;
            centralSize += record.length;
        }
        if (offset + centralSize + 22 > 0xffffffff) {
            throw new Error('ZIP-Datei ist zu groß.');
        }
        const end = new Uint8Array(22);
        const e = new DataView(end.buffer);
        e.setUint32(0, 0x06054b50, true);
        e.setUint16(8, entries.length, true);
        e.setUint16(10, entries.length, true);
        e.setUint32(12, centralSize, true);
        e.setUint32(16, offset, true);
        return new Blob([...local, ...central, end], {type: 'application/zip'});
    }

    function downloadBatchBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    }

    // ============================================================
    // BUTTON
    // ============================================================

    function createExportButton() {

        if (document.getElementById('sdw-author-export-controls')) {
            return;
        }

        // Separate Shadow DOM avoids CMS light/dark-mode button rules.
        const host = document.createElement('div');
        host.id = 'sdw-author-export-controls';
        const shadow = host.attachShadow({mode: 'open'});

        const style = document.createElement('style');
        style.textContent = `
            :host {
                all: initial;
                position: fixed;
                right: 18px;
                bottom: 18px;
                z-index: 2147483647;
                display: flex;
                flex-direction: column;
                align-items: flex-end;
                gap: 8px;
                color-scheme: light;
                font: 14px Arial, sans-serif;
            }
            #sdw-author-export-button {
                all: unset;
                box-sizing: border-box;
                display: block;
                padding: 11px 16px;
                border: 0;
                border-radius: 6px;
                background: #222 !important;
                color: #fff !important;
                -webkit-text-fill-color: #fff !important;
                font: bold 14px Arial, sans-serif;
                cursor: pointer;
                box-shadow: 0 2px 10px rgba(0,0,0,.28);
                white-space: nowrap;
            }
            #sdw-author-export-button:hover {
                background: #444 !important;
            }
            #sdw-author-export-button:focus-visible {
                outline: 3px solid #d58b00;
                outline-offset: 3px;
            }
            #sdw-author-export-options {
                box-sizing: border-box;
                padding: 8px 12px;
                background: #fff;
                color: #222;
                border: 1px solid #bbb;
                border-radius: 4px;
                font: 14px Arial, sans-serif;
                white-space: nowrap;
            }
            #sdw-author-export-options label { cursor: pointer; }
            #sdw-author-export-options input { vertical-align: middle; accent-color: #235b6c; }
        `;
        shadow.appendChild(style);

        const options = document.createElement('div');
        options.id = 'sdw-author-export-options';
        const label = document.createElement('label');
        const withComments = document.createElement('input');
        withComments.type = 'checkbox';
        withComments.checked = true;
        withComments.id = 'sdw-author-with-comments';
        label.append(withComments, document.createTextNode(' Mit Kommentarfunktion'));
        options.appendChild(label);

        const button = document.createElement('button');
        button.id = 'sdw-author-export-button';
        button.type = 'button';
        button.textContent = 'Autorenansicht speichern';

        shadow.append(options, button);

        button.addEventListener('click', async () => {

            const oldText = button.textContent;

            try {

                button.disabled = true;
                withComments.disabled = true;

                button.textContent = 'Lade Styles und Schrift …';

                await exportArticle(withComments.checked, status => {
                    button.textContent = status;
                });

                button.textContent = 'Gespeichert ✓';

                setTimeout(() => {
                    button.textContent = oldText;
                    button.disabled = false;
                    withComments.disabled = false;
                }, 1800);

            } catch (error) {

                console.error('[Autorenansicht]', error);

                alert(
                    'Die Autorenansicht konnte nicht erzeugt werden.\n\n' +
                    (error?.message || error)
                );

                button.textContent = oldText;
                button.disabled = false;
                withComments.disabled = false;
            }
        });

        document.body.appendChild(host);
    }


    // ============================================================
    // EXPORT
    // ============================================================

    async function exportArticle(withComments, setStatus, options) {

        const embedImages = true;

        const originalArticle =
            document.querySelector('#main article.content');

        if (!originalArticle) {
            throw new Error('Artikel konnte nicht gefunden werden.');
        }

        // --------------------------------------------------------
        // CSS laden
        // --------------------------------------------------------

        setStatus('Lade Spektrum-CSS …');

        const stylesheetUrls =
            getStylesheetUrls();

        const cssParts = [];

        for (const url of stylesheetUrls) {

            try {

                let css = await gmGetText(url);

                /*
                 * Relative URL(...) innerhalb des CSS müssen absolut
                 * werden, weil das CSS später inline in file:// steckt.
                 */
                css = absolutizeCssUrls(css, url);

                /*
                 * Dunkle prefers-color-scheme-Regeln komplett entfernen.
                 */
                css = stripDarkModeMediaBlocks(css);

                cssParts.push(
                    `/* Quelle: ${url} */\n${css}`
                );

            } catch (error) {

                console.warn(
                    '[Autorenansicht] Stylesheet konnte nicht eingebettet werden:',
                    url,
                    error
                );
            }
        }

        // --------------------------------------------------------
        // Fonts laden
        // --------------------------------------------------------

        setStatus('Bette Schrift ein …');

        const embeddedFontCss =
            await buildEmbeddedFontCss();

        // --------------------------------------------------------
        // Artikel klonen
        // --------------------------------------------------------

        setStatus('Baue Autorenansicht …');

        const article =
            originalArticle.cloneNode(true);

        // Font-Awesome-Glyph U+F0FE (Plus-Quadrat) auch offline korrekt zeigen.
        replacePlusSquareIcons(originalArticle, article);

        removeUnwantedElements(article);

        activateLazyImages(article);

        absolutizeUrls(article);

        convertGalleries(article);

        prepareIframes(article);

        cleanRuntimeStyles(article);

        const title =
            article.querySelector('h1')?.textContent.trim()
            ||
            document.title
            ||
            'Artikel';

        const cache = new Map();
        await preparePortableContent(article, embedImages, cache, setStatus);
        const logoContainer = document.createElement('div');
        logoContainer.innerHTML = getLogo();
        await preparePortableContent(logoContainer, embedImages, cache, setStatus);
        const logo = logoContainer.innerHTML;
        setStatus('Bette Gestaltung ein …');
        const originalCss = await portableCss(cssParts.join('\n\n'), embedImages, cache);

        const html =
            buildExportHtml({
                article,
                title,
                logo,
                originalCss,
                embedImages,
                embeddedFontCss,
                withComments
            });

        const filename = makeFilename(title);
        if (!options || options.download !== false) {
            downloadHtml(html, filename);
        }
        return {html, filename, title};
    }


    // Replace the Font Awesome plus-square glyph before stylesheets lose their
    // original icon font. Inline SVG works in offline HTML and PDF exports.
    function replacePlusSquareIcons(source, target) {
        const originalElements = [source, ...source.querySelectorAll('*')];
        const exportedElements = [target, ...target.querySelectorAll('*')];
        const svgNamespace = 'http://www.w3.org/2000/svg';

        for (let i = 0; i < originalElements.length; i++) {
            const original = originalElements[i];
            const exported = exportedElements[i];

            for (const pseudo of ['::before', '::after']) {
                const style = getComputedStyle(original, pseudo);
                const content = style.content || '';

                // Some browsers return the glyph, others the CSS escape.
                if (!content.includes('\uf0fe') && !/\\f0fe\b/i.test(content)) {
                    continue;
                }

                const svg = document.createElementNS(svgNamespace, 'svg');
                svg.setAttribute('viewBox', '0 0 16 16');
                svg.setAttribute('aria-hidden', 'true');
                svg.setAttribute('focusable', 'false');
                svg.classList.add('sdw-author-plus-square');
                svg.style.color = style.color;
                svg.style.fontSize = style.fontSize;

                const square = document.createElementNS(svgNamespace, 'rect');
                square.setAttribute('x', '0.75');
                square.setAttribute('y', '0.75');
                square.setAttribute('width', '14.5');
                square.setAttribute('height', '14.5');
                square.setAttribute('rx', '2');
                square.setAttribute('fill', 'currentColor');

                const plus = document.createElementNS(svgNamespace, 'path');
                plus.setAttribute('d', 'M8 4.2v7.6M4.2 8h7.6');
                plus.setAttribute('fill', 'none');
                plus.setAttribute('stroke', '#fff');
                plus.setAttribute('stroke-width', '1.7');
                plus.setAttribute('stroke-linecap', 'round');

                svg.append(square, plus);
                if (pseudo === '::before') {
                    exported.classList.add('sdw-author-plus-square-before');
                    exported.prepend(svg);
                } else {
                    exported.classList.add('sdw-author-plus-square-after');
                    exported.append(svg);
                }
            }
        }
    }

    // ============================================================
    // CSS HERUNTERLADEN
    // ============================================================

    function getStylesheetUrls() {

        return [
            ...new Set(
                [...document.querySelectorAll(
                    'link[rel="stylesheet"][href]'
                )]
                    .map(link => link.href)
                    .filter(Boolean)
            )
        ];
    }


    function gmGetText(url) {

        return new Promise((resolve, reject) => {

            GM_xmlhttpRequest({

                method: 'GET',
                url,
                timeout: 45000,
                ontimeout() { reject(new Error('Zeitüberschreitung: ' + url)); },

                onload(response) {

                    if (
                        response.status >= 200 &&
                        response.status < 300
                    ) {
                        resolve(response.responseText);
                    } else {
                        reject(
                            new Error(
                                `HTTP ${response.status}: ${url}`
                            )
                        );
                    }
                },

                onerror() {
                    reject(
                        new Error(
                            `Netzwerkfehler: ${url}`
                        )
                    );
                }
            });
        });
    }


    // ============================================================
    // FONT HERUNTERLADEN
    // ============================================================

    function gmGetArrayBuffer(url) {

        return new Promise((resolve, reject) => {

            GM_xmlhttpRequest({

                method: 'GET',
                url,
                timeout: 45000,
                ontimeout() { reject(new Error('Zeitüberschreitung: ' + url)); },
                responseType: 'arraybuffer',

                onload(response) {

                    if (
                        response.status >= 200 &&
                        response.status < 300
                    ) {

                        resolve(response.response);

                    } else {

                        reject(
                            new Error(
                                `HTTP ${response.status}: ${url}`
                            )
                        );
                    }
                },

                onerror() {

                    reject(
                        new Error(
                            `Netzwerkfehler: ${url}`
                        )
                    );
                }
            });
        });
    }


    async function arrayBufferToBase64(buffer) {

        const bytes =
            new Uint8Array(buffer);

        /*
         * Nicht alles auf einmal an String.fromCharCode übergeben,
         * sonst gibt es bei größeren Dateien ggf. Stackprobleme.
         */
        const CHUNK = 0x8000;

        let binary = '';

        for (
            let i = 0;
            i < bytes.length;
            i += CHUNK
        ) {

            binary += String.fromCharCode(
                ...bytes.subarray(
                    i,
                    Math.min(
                        i + CHUNK,
                        bytes.length
                    )
                )
            );
        }

        return btoa(binary);
    }


    async function buildEmbeddedFontCss() {

        const rules = [];

        for (const font of FONT_FILES) {

            try {

                const buffer =
                    await gmGetArrayBuffer(font.url);

                const base64 =
                    await arrayBufferToBase64(buffer);

                rules.push(`
@font-face {
    font-family: "Roboto Condensed";
    font-style: ${font.style};
    font-weight: ${font.weight};
    font-display: block;
    src: url("data:font/woff2;base64,${base64}") format("woff2");
}
`);

            } catch (error) {

                console.error(
                    '[Autorenansicht] Font konnte nicht eingebettet werden:',
                    font.url,
                    error
                );
            }
        }

        if (!rules.length) {

            throw new Error(
                'Roboto Condensed konnte nicht eingebettet werden.'
            );
        }

        return rules.join('\n');
    }


    // ============================================================
    // DARK-MODE-MEDIAQUERIES ENTFERNEN
    // ============================================================

    function stripDarkModeMediaBlocks(css) {

        /*
         * Entfernt komplette
         *
         * @media (... prefers-color-scheme: dark ...) { ... }
         *
         * Blöcke einschließlich verschachtelter Klammern.
         */

        let output = '';

        let pos = 0;

        while (pos < css.length) {

            const mediaPos =
                css.indexOf('@media', pos);

            if (mediaPos === -1) {

                output += css.slice(pos);
                break;
            }

            output +=
                css.slice(pos, mediaPos);

            const openBrace =
                findNextOpeningBrace(
                    css,
                    mediaPos + 6
                );

            if (openBrace === -1) {

                output +=
                    css.slice(mediaPos);

                break;
            }

            const condition =
                css
                    .slice(
                        mediaPos + 6,
                        openBrace
                    )
                    .toLowerCase();

            const endBrace =
                findMatchingBrace(
                    css,
                    openBrace
                );

            if (endBrace === -1) {

                output +=
                    css.slice(mediaPos);

                break;
            }

            const isDark =
                condition.includes(
                    'prefers-color-scheme'
                )
                &&
                condition.includes('dark');

            if (!isDark) {

                output +=
                    css.slice(
                        mediaPos,
                        endBrace + 1
                    );
            }

            pos =
                endBrace + 1;
        }

        return output;
    }


    function findNextOpeningBrace(css, start) {

        let quote = null;

        let inComment = false;

        for (
            let i = start;
            i < css.length;
            i++
        ) {

            const ch = css[i];
            const next = css[i + 1];

            if (inComment) {

                if (
                    ch === '*' &&
                    next === '/'
                ) {

                    inComment = false;
                    i++;
                }

                continue;
            }

            if (
                !quote &&
                ch === '/' &&
                next === '*'
            ) {

                inComment = true;
                i++;
                continue;
            }

            if (quote) {

                if (
                    ch === '\\'
                ) {

                    i++;
                    continue;
                }

                if (ch === quote) {
                    quote = null;
                }

                continue;
            }

            if (
                ch === '"' ||
                ch === "'"
            ) {

                quote = ch;
                continue;
            }

            if (ch === '{') {
                return i;
            }
        }

        return -1;
    }


    function findMatchingBrace(css, openPos) {

        let depth = 0;

        let quote = null;

        let inComment = false;

        for (
            let i = openPos;
            i < css.length;
            i++
        ) {

            const ch = css[i];
            const next = css[i + 1];

            if (inComment) {

                if (
                    ch === '*' &&
                    next === '/'
                ) {

                    inComment = false;
                    i++;
                }

                continue;
            }

            if (
                !quote &&
                ch === '/' &&
                next === '*'
            ) {

                inComment = true;
                i++;
                continue;
            }

            if (quote) {

                if (ch === '\\') {

                    i++;
                    continue;
                }

                if (ch === quote) {
                    quote = null;
                }

                continue;
            }

            if (
                ch === '"' ||
                ch === "'"
            ) {

                quote = ch;
                continue;
            }

            if (ch === '{') {
                depth++;
            }

            if (ch === '}') {

                depth--;

                if (depth === 0) {
                    return i;
                }
            }
        }

        return -1;
    }


    // ============================================================
    // CSS-URLS ABSOLUT MACHEN
    // ============================================================

    function absolutizeCssUrls(css, cssUrl) {

        return css.replace(
            /url\(\s*(['"]?)(.*?)\1\s*\)/gi,
            (match, quote, rawUrl) => {

                const url =
                    rawUrl.trim();

                if (
                    !url ||
                    url.startsWith('data:') ||
                    url.startsWith('blob:') ||
                    url.startsWith('#')
                ) {
                    return match;
                }

                try {

                    const absolute =
                        new URL(
                            url,
                            cssUrl
                        ).href;

                    return `url("${absolute}")`;

                } catch {

                    return match;
                }
            }
        );
    }


    // ============================================================
    // NICHT BENÖTIGTE ELEMENTE
    // ============================================================

    function removeUnwantedElements(root) {

        const selectors = [

            'script',

            '[data-container-ad-unit-id]',

            '#pw-before-text-widget',
            '#pw-after-text-widget',

            '#civey-widget',

            '.kiosk__inline',

            '.content__share',

            '.comments',

            '[data-content="relatedarticles"]',

            '.callout.alert.show-for-print',

            '.content__meta__print',

            'form'
        ];

        selectors.forEach(selector => {

            root
                .querySelectorAll(selector)
                .forEach(el => el.remove());
        });

        root.querySelectorAll('div')
            .forEach(div => {

                const id =
                    (div.id || '')
                        .toLowerCase();

                if (
                    id.includes('ad-container') ||
                    id.includes('advertising') ||
                    id.startsWith('div-gpt-ad')
                ) {
                    div.remove();
                }
            });
    }


    // ============================================================
    // LAZY IMAGES
    // ============================================================

    function activateLazyImages(root) {

        root
            .querySelectorAll(
                'noscript.loading-lazy'
            )
            .forEach(noscript => {

                let raw =
                    noscript.textContent ||
                    noscript.innerHTML ||
                    '';

                raw = raw.trim();

                if (!raw) {

                    noscript.remove();
                    return;
                }

                const template =
                    document.createElement(
                        'template'
                    );

                try {

                    template.innerHTML =
                        raw;

                } catch {

                    return;
                }

                const img =
                    template.content
                        .querySelector('img');

                if (!img) {
                    return;
                }

                img.removeAttribute('loading');

                img.removeAttribute('data-src');

                img.removeAttribute(
                    'data-srcset'
                );

                noscript.replaceWith(img);
            });


        root.querySelectorAll('img')
            .forEach(img => {

                if (
                    !img.getAttribute('src')
                ) {

                    const lazySrc =
                        img.getAttribute(
                            'data-src'
                        )
                        ||
                        img.getAttribute(
                            'data-lazy-src'
                        );

                    if (lazySrc) {

                        img.setAttribute(
                            'src',
                            lazySrc
                        );
                    }
                }


                if (
                    !img.getAttribute('srcset')
                ) {

                    const lazySrcset =
                        img.getAttribute(
                            'data-srcset'
                        )
                        ||
                        img.getAttribute(
                            'data-lazy-srcset'
                        );

                    if (lazySrcset) {

                        img.setAttribute(
                            'srcset',
                            lazySrcset
                        );
                    }
                }

                img.removeAttribute('loading');
            });
    }


    // ============================================================
    // GALERIEN
    // ============================================================

    function convertGalleries(root) {

    const galleries = [
        ...root.querySelectorAll('.swiper__gallery')
    ];

    galleries.forEach((gallery, galleryIndex) => {

        /*
         * Swiper erzeugt bei loop=true zusätzliche Slides:
         *
         *   .swiper-slide-duplicate
         *
         * Außerdem tragen echte und geklonte Slides meist denselben
         * data-swiper-slide-index.
         *
         * Wir bauen deshalb zuerst eine Liste eindeutiger Originalslides.
         */

        const allSlides = [
            ...gallery.querySelectorAll('.swiper-slide')
        ];

        const slidesByIndex = new Map();
        const slidesWithoutIndex = [];

        allSlides.forEach(slide => {

            /*
             * Offensichtliche Swiper-Klone ignorieren.
             */
            if (
                slide.classList.contains('swiper-slide-duplicate')
            ) {
                return;
            }

            const swiperIndex =
                slide.getAttribute('data-swiper-slide-index');

            if (swiperIndex !== null) {

                /*
                 * Nur das erste Exemplar jedes logischen Slides übernehmen.
                 */
                if (!slidesByIndex.has(swiperIndex)) {
                    slidesByIndex.set(swiperIndex, slide);
                }

            } else {

                slidesWithoutIndex.push(slide);
            }
        });


        let originalSlides;

        if (slidesByIndex.size) {

            /*
             * Wichtig:
             * In die ursprüngliche Reihenfolge 0,1,2,... sortieren.
             */
            originalSlides = [
                ...slidesByIndex.entries()
            ]
                .sort(
                    (a, b) =>
                        Number(a[0]) - Number(b[0])
                )
                .map(entry => entry[1]);

        } else {

            /*
             * Fallback für Galerien ohne data-swiper-slide-index.
             */
            originalSlides =
                slidesWithoutIndex.length
                    ? slidesWithoutIndex
                    : allSlides.filter(
                        slide =>
                            !slide.classList.contains(
                                'swiper-slide-duplicate'
                            )
                    );
        }


        if (!originalSlides.length) {
            return;
        }


        const replacement =
            document.createElement('section');

        replacement.className =
            'sdw-author-gallery';


        const viewport =
            document.createElement('div');

        viewport.className =
            'sdw-author-gallery__viewport';


        const slidesContainer =
            document.createElement('div');

        slidesContainer.className =
            'sdw-author-gallery__slides';


        originalSlides.forEach(
            (oldSlide, index) => {

                const slide =
                    document.createElement('div');

                slide.className =
                    'sdw-author-gallery__slide';

                slide.dataset.slide =
                    String(index);

                if (index !== 0) {
                    slide.hidden = true;
                }


                /*
                 * Nur Inhalt des echten Slides übernehmen.
                 */
                [...oldSlide.childNodes]
                    .forEach(node => {

                        slide.appendChild(
                            node.cloneNode(true)
                        );
                    });


                /*
                 * Von Swiper gesetzte Runtime-Stile entfernen.
                 */
                slide
                    .querySelectorAll('[style]')
                    .forEach(el => {

                        el.style.removeProperty(
                            'transform'
                        );

                        el.style.removeProperty(
                            'left'
                        );
                    });


                slidesContainer.appendChild(
                    slide
                );
            }
        );


        viewport.appendChild(
            slidesContainer
        );


        const controls =
            document.createElement('div');

        controls.className =
            'sdw-author-gallery__controls';


        const previous =
            document.createElement('button');

        previous.type =
            'button';

        previous.className =
            'sdw-author-gallery__button';

        previous.dataset.galleryPrev =
            String(galleryIndex);

        previous.setAttribute(
            'aria-label',
            'Vorheriges Bild'
        );

        previous.textContent =
            '‹';


        const counter =
            document.createElement('div');

        counter.className =
            'sdw-author-gallery__counter';

        counter.textContent =
            `1 / ${originalSlides.length}`;


        const next =
            document.createElement('button');

        next.type =
            'button';

        next.className =
            'sdw-author-gallery__button';

        next.dataset.galleryNext =
            String(galleryIndex);

        next.setAttribute(
            'aria-label',
            'Nächstes Bild'
        );

        next.textContent =
            '›';


        controls.append(
            previous,
            counter,
            next
        );

        replacement.append(
            viewport,
            controls
        );

        gallery.replaceWith(
            replacement
        );
    });
}


    // ============================================================
    // IFRAMES / KARTEN
    // ============================================================

    function prepareIframes(root) {

        root.querySelectorAll('iframe')
            .forEach(iframe => {

                const src =
                    iframe.getAttribute('src') || iframe.getAttribute('data-src');

                if (src) {

                    try {

                        iframe.src =
                            new URL(
                                src,
                                location.href
                            ).href;

                    } catch {
                        // lassen
                    }
                }

                iframe.removeAttribute(
                    'srcdoc'
                );

                iframe.style.width =
                    '100%';

                iframe.style.maxWidth =
                    '100%';

                iframe.style.border =
                    '0';

                if (
                    !iframe.getAttribute(
                        'height'
                    )
                ) {

                    iframe.setAttribute(
                        'height',
                        '600'
                    );
                }

                iframe.setAttribute(
                    'loading',
                    'eager'
                );
            });
    }


    // ============================================================
    // RUNTIME-STYLES ENTFERNEN
    // ============================================================

    function cleanRuntimeStyles(root) {

        root.querySelectorAll(
            '.swiper-wrapper, .swiper-slide, .swiper-container'
        )
            .forEach(el => {

                el.removeAttribute(
                    'style'
                );
            });
    }


    // ============================================================
    // HTML-URLS ABSOLUT
    // ============================================================

    function absolutizeUrls(root) {

        const attributes = [

            ['a', 'href'],
            ['img', 'src'],
            ['iframe', 'src'],
            ['source', 'src'],
            ['video', 'src'],
            ['audio', 'src']
        ];

        attributes.forEach(
            ([selector, attribute]) => {

                root
                    .querySelectorAll(
                        `${selector}[${attribute}]`
                    )
                    .forEach(el => {

                        const value =
                            el.getAttribute(
                                attribute
                            );

                        if (!value) {
                            return;
                        }

                        if (
                            value.startsWith('#') ||
                            value.startsWith(
                                'javascript:'
                            ) ||
                            value.startsWith(
                                'mailto:'
                            ) ||
                            value.startsWith(
                                'tel:'
                            ) ||
                            value.startsWith(
                                'data:'
                            )
                        ) {
                            return;
                        }

                        try {

                            el.setAttribute(
                                attribute,
                                new URL(
                                    value,
                                    location.href
                                ).href
                            );

                        } catch {
                            // lassen
                        }
                    });
            }
        );


        root.querySelectorAll('[srcset]')
            .forEach(el => {

                const srcset =
                    el.getAttribute(
                        'srcset'
                    );

                if (!srcset) {
                    return;
                }

                const absolute =
                    srcset
                        .split(',')
                        .map(part => {

                            const bits =
                                part
                                    .trim()
                                    .split(/\s+/);

                            const url =
                                bits.shift();

                            try {

                                bits.unshift(
                                    new URL(
                                        url,
                                        location.href
                                    ).href
                                );

                            } catch {

                                bits.unshift(
                                    url
                                );
                            }

                            return bits.join(' ');
                        })
                        .join(', ');

                el.setAttribute(
                    'srcset',
                    absolute
                );
            });


        root
            .querySelectorAll(
                'a[href^="javascript:"]'
            )
            .forEach(a => {

                a.removeAttribute('href');
            });
    }


    // ============================================================
    // LOGO
    // ============================================================

    function getLogo() {

        const logo =
            document.querySelector(
                '.header__top__logo'
            )
            ||
            document.querySelector(
                'header svg'
            );

        if (!logo) {

            return `
                <strong>Spektrum.de</strong>
            `;
        }

        const clone =
            logo.cloneNode(true);

        clone
            .querySelectorAll('a')
            .forEach(a => {

                a.removeAttribute(
                    'href'
                );
            });

        return clone.outerHTML;
    }


    // ============================================================
    // EXPORT-HTML
    // ============================================================

    function buildExportHtml({
        article,
        title,
        logo,
        originalCss,
        embedImages,
        embeddedFontCss,
        withComments
    }) {

        const exportDate =
            new Intl.DateTimeFormat(
                'de-DE',
                {
                    dateStyle: 'medium',
                    timeStyle: 'short'
                }
            )
                .format(new Date());


        return `<!doctype html>

<html lang="de">

<head>

<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' ${embedImages ? '' : 'https: http:'}; img-src data: ${embedImages ? '' : 'https: http:'}; font-src data:; frame-src https://datawrapper.dwcdn.net https://charts.datawrapper.de; base-uri 'none'; form-action 'none'">

<meta
    name="viewport"
    content="width=device-width, initial-scale=1"
>

<meta
    name="color-scheme"
    content="light"
>

<title>${escapeHtml(title)} – Autorenansicht</title>


<style>

/* ==========================================================
   ORIGINAL SPEKTRUM-CSS
   Dark-Mode-Mediaqueries wurden beim Export entfernt.
   ========================================================== */

${originalCss}

/* Offline-Ersatz fuer das Font-Awesome-Plus-Quadrat. */
.sdw-author-plus-square-before::before,
.sdw-author-plus-square-after::after {
    content: none !important;
    display: none !important;
}
svg.sdw-author-plus-square {
    display: inline-block !important;
    width: 1em !important;
    height: 1em !important;
    vertical-align: -0.125em;
    overflow: visible;
}


/* ==========================================================
   SCHRIFT
   Direkt in dieser HTML-Datei eingebettet.
   ========================================================== */

${embeddedFontCss}


/* ==========================================================
   LIGHT MODE FEST ERZWINGEN
   ========================================================== */

:root {
    color-scheme: light only !important;
}

html {
    background: #fff !important;
}

body {
    background: #fff !important;
    color: #222 !important;
}


/*
 * Roboto Condensed explizit setzen.
 *
 * Das Original-CSS darf für einzelne Elemente weiterhin
 * andere Fonts setzen, falls es das tatsächlich tut.
 */

article.content,
article.content p,
article.content li,
article.content figcaption {
    font-family:
        "Roboto Condensed",
        "DejaVu Sans Condensed Custom",
        Arial,
        sans-serif;
}


/* ==========================================================
   EXPORTKOPF
   ========================================================== */

.sdw-author-export-header {

    background: #fff;

    border-bottom:
        1px solid #ddd;

    padding:
        14px 20px;

    color: #333;
}


.sdw-author-export-header__inner {

    max-width:
        1170px;

    margin:
        0 auto;

    display:
        flex;

    align-items:
        center;

    justify-content:
        space-between;

    gap:
        20px;
}


.sdw-author-export-logo {

    width:
        220px;

    max-width:
        42vw;
}


.sdw-author-export-logo svg {

    display:
        block;

    width:
        100%;

    height:
        auto;
}


.sdw-author-export-note {

    font-family:
        "Roboto Condensed",
        Arial,
        sans-serif;

    font-size:
        13px;

    line-height:
        1.35;

    color:
        #666;

    text-align:
        right;
}


.sdw-author-export-note strong {
    color: #222;
}


/* ==========================================================
   GALERIE
   ========================================================== */

.sdw-author-gallery {

    position:
        relative;

    margin:
        2rem auto;

    width:
        100%;
}


.sdw-author-gallery__viewport {

    position:
        relative;

    width:
        100%;

    overflow:
        hidden;
}


.sdw-author-gallery__slide {
    width: 100%;
}


.sdw-author-gallery__slide[hidden] {

    display:
        none !important;
}


.sdw-author-gallery__slide figure {

    margin-top:
        0;

    margin-bottom:
        0;
}


.sdw-author-gallery__slide img {

    display:
        block;

    width:
        100%;

    height:
        auto;
}


.sdw-author-gallery__slide .img-wrapper {

    height:
        auto !important;

    min-height:
        0 !important;

    padding-bottom:
        0 !important;
}


.sdw-author-gallery__controls {

    display:
        flex;

    align-items:
        center;

    justify-content:
        center;

    gap:
        18px;

    padding:
        8px 0 4px;
}


.sdw-author-gallery__button {

    appearance:
        none;

    -webkit-appearance:
        none;

    border:
        1px solid #555;

    border-radius:
        50%;

    width:
        42px;

    height:
        42px;

    line-height:
        38px;

    font-family:
        Arial,
        sans-serif;

    font-size:
        32px;

    background:
        #fff;

    color:
        #333;

    cursor:
        pointer;

    padding:
        0 0 4px 0;
}


.sdw-author-gallery__button:hover {

    background:
        #eee;
}


.sdw-author-gallery__counter {

    min-width:
        65px;

    text-align:
        center;

    font-family:
        "Roboto Condensed",
        Arial,
        sans-serif;

    font-size:
        13px;

    color:
        #666;
}


.sdw-author-gallery .button__prev,
.sdw-author-gallery .button__next {

    display:
        none !important;
}


/* ==========================================================
   IFRAMES
   ========================================================== */

iframe {

    display:
        block;

    max-width:
        100%;

    margin-left:
        auto;

    margin-right:
        auto;
}


/* ==========================================================
   WERBERESTE
   ========================================================== */

[data-container-ad-unit-id] {

    display:
        none !important;
}


/* ==========================================================
   MOBIL
   ========================================================== */

@media (max-width: 640px) {

    .sdw-author-export-header__inner {
        display: block;
    }

    .sdw-author-export-note {

        margin-top:
            8px;

        text-align:
            left;
    }
}


/* ==========================================================
   DRUCK
   ========================================================== */

@media print {

    .sdw-author-export-header {

        display:
            none !important;
    }

    .sdw-author-gallery__controls {

        display:
            none !important;
    }

    /* Hide export-only online fallback notices, not the actual charts. */
    .sdw-offline-note {
        display: none !important;
    }

    .sdw-author-gallery__viewport,
    .sdw-author-gallery__slides {
        display: block !important;
        overflow: visible !important;
        height: auto !important;
    }

    .sdw-author-gallery__slide,
    .sdw-author-gallery__slide[hidden] {
        display: block !important;
        height: auto !important;
        margin-bottom: 1.5rem;
        page-break-inside: avoid;
        break-inside: avoid;
    }

    .sdw-author-gallery__slide img {
        max-height: 210mm;
        max-width: 100%;
        object-fit: contain;
    }

    .sdw-print-galleries h2 {
        break-after: avoid;
    }
}

${withComments ? reviewCss() : pdfOnlyCss()}
</style>

</head>


<body class="article">




${withComments ? reviewMarkup() : pdfOnlyMarkup()}

<div id="page-wrap">

    <div id="main">

        ${article.outerHTML}

    </div>

</div>


${withComments ? reviewPanel() : ''}
${withComments ? `<script>(${reviewRuntime.toString()})(${JSON.stringify(makeFilename(title, true))});<\/script>` : `<script>(${pdfOnlyRuntime.toString()})();<\/script>`}
<script>(${printGalleryRuntime.toString()})();<\/script>

<script>

(function () {

    'use strict';

    document
        .querySelectorAll(
            '.sdw-author-gallery'
        )
        .forEach(
            function (gallery) {

                var slides =
                    Array.from(
                        gallery.querySelectorAll(
                            '.sdw-author-gallery__slide'
                        )
                    );

                if (!slides.length) {
                    return;
                }

                var index =
                    0;

                var counter =
                    gallery.querySelector(
                        '.sdw-author-gallery__counter'
                    );

                var previous =
                    gallery.querySelector(
                        '[data-gallery-prev]'
                    );

                var next =
                    gallery.querySelector(
                        '[data-gallery-next]'
                    );


                function showSlide(
                    newIndex
                ) {

                    index =
                        newIndex;

                    if (index < 0) {

                        index =
                            slides.length - 1;
                    }

                    if (
                        index >=
                        slides.length
                    ) {

                        index =
                            0;
                    }

                    slides.forEach(
                        function (
                            slide,
                            i
                        ) {

                            slide.hidden =
                                i !== index;
                        }
                    );

                    if (counter) {

                        counter.textContent =
                            (index + 1) +
                            ' / ' +
                            slides.length;
                    }
                }


                if (previous) {

                    previous.addEventListener(
                        'click',
                        function () {

                            showSlide(
                                slides.findIndex(function (slide) { return !slide.hidden; }) - 1
                            );
                        }
                    );
                }


                if (next) {

                    next.addEventListener(
                        'click',
                        function () {

                            showSlide(
                                slides.findIndex(function (slide) { return !slide.hidden; }) + 1
                            );
                        }
                    );
                }


                gallery.tabIndex =
                    0;


                gallery.addEventListener(
                    'keydown',
                    function (event) {

                        if (
                            event.key ===
                            'ArrowLeft'
                        ) {

                            showSlide(
                                slides.findIndex(function (slide) { return !slide.hidden; }) - 1
                            );
                        }

                        if (
                            event.key ===
                            'ArrowRight'
                        ) {

                            showSlide(
                                slides.findIndex(function (slide) { return !slide.hidden; }) + 1
                            );
                        }
                    }
                );


                showSlide(0);
            }
        );

})();

<\/script>

</body>

</html>`;
    }


    function assetDataUrl(url, cache) {
        if (/^data:/i.test(url)) return Promise.resolve(url);
        const absolute = new URL(url, location.href).href;
        if (!cache.has(absolute)) {
            cache.set(absolute, new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method: 'GET', url: absolute, responseType: 'blob', timeout: 45000,
                    onload(response) {
                        if (response.status < 200 || response.status >= 300) {
                            reject(new Error(`Bild/Ressource konnte nicht eingebettet werden: HTTP ${response.status}: ${absolute}`)); return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => resolve(reader.result);
                        reader.onerror = () => reject(new Error(`Ressource konnte nicht gelesen werden: ${absolute}`));
                        reader.readAsDataURL(response.response);
                    },
                    onerror: () => reject(new Error(`Ressource konnte nicht geladen werden: ${absolute}`)),
                    ontimeout: () => reject(new Error(`Zeitüberschreitung beim Laden: ${absolute}`))
                });
            }));
        }
        return cache.get(absolute);
    }

    async function portableCss(css, embedImages, cache) {
        // Fonts are embedded separately. Imports must not trigger later requests.
        css = css.replace(/@font-face\s*\{[^}]*\}/gi, '').replace(/@import\s+(?:url\([^)]*\)|["'][^"']*["'])[^;]*;/gi, '');
        const urls = [...css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)];
        for (const match of urls) {
            const url = match[2].trim();
            if (!url || /^(data:|#)/i.test(url)) continue;
            // The site CSS also contains decorative assets unused in this article.
            // Omit inaccessible decorations; article image failures remain fatal.
            let replacement = 'none';
            if (!embedImages && /^https?:/i.test(url)) replacement = match[0];
            else {
                try { replacement = `url("${await assetDataUrl(url, cache)}")`; }
                catch (error) { console.warn('[Autorenansicht] Dekorative CSS-Ressource ausgelassen:', error); }
            }
            css = css.split(match[0]).join(replacement);
        }
        return css.replace(/<\/style/gi, '<\\/style');
    }

    async function preparePortableContent(root, embedImages, cache, setStatus) {
        root.querySelectorAll('script,style,link,base,meta,object,embed,foreignObject,noscript').forEach(el => el.remove());
        root.querySelectorAll('iframe,video,audio').forEach(node => {
            const rawUrl = node.getAttribute('src') || node.getAttribute('data-src') || node.querySelector('source')?.getAttribute('src');
            let datawrapperUrl = null;
            if (node.tagName === 'IFRAME' && rawUrl) {
                try {
                    const url = new URL(rawUrl, location.href);
                    if (url.protocol === 'https:' && !url.username && !url.password &&
                        ['datawrapper.dwcdn.net', 'charts.datawrapper.de'].includes(url.hostname) &&
                        !url.port) datawrapperUrl = url.href;
                } catch (_) { /* Other/invalid embeds retain the existing link fallback. */ }
            }
            const note = document.createElement('p');
            note.className = 'sdw-offline-note';
            note.textContent = datawrapperUrl
                ? 'Diese interaktive Karte oder Grafik benötigt eine Internetverbindung. Falls sie nicht angezeigt wird: '
                : 'Interaktiver Inhalt / Medium ist in dieser Autorenansicht nicht enthalten. ';
            if (datawrapperUrl || (rawUrl && /^https?:/i.test(rawUrl))) {
                const link = document.createElement('a'); link.href = datawrapperUrl || rawUrl;
                link.textContent = 'Original online öffnen'; link.target = '_blank'; link.rel = 'noopener noreferrer';
                note.appendChild(link);
            }
            if (datawrapperUrl) {
                node.src = datawrapperUrl;
                node.removeAttribute('srcdoc');
                node.setAttribute('loading', 'eager');
                if (!node.getAttribute('title')) node.setAttribute('title', 'Interaktive Datawrapper-Karte oder -Grafik');
                node.classList.add('sdw-datawrapper-embed');
                // Keep the frame and a permanent link, even when loading fails offline.
                node.after(note);
            } else {
                node.replaceWith(note);
            }
        });
        const images = [...root.querySelectorAll('img')];
        for (let i = 0; i < images.length; i++) {
            const img = images[i];
            let src = img.getAttribute('src') || '';
            // Keep the largest offered variant instead of a tiny lazy-load placeholder.
            const candidates = (img.getAttribute('srcset') || '').split(',').map(part => {
                const bits = part.trim().split(/\s+/);
                return {url: bits[0], size: parseFloat(bits[1]) || 0};
            }).filter(item => item.url && !item.url.startsWith('data:'));
            if (candidates.length) src = candidates.sort((a, b) => b.size - a.size)[0].url;
            img.removeAttribute('srcset'); img.removeAttribute('sizes');
            img.closest('picture')?.querySelectorAll('source').forEach(node => node.remove());
            if (src) {
                setStatus(`Bilder ${i + 1}/${images.length} …`);
                img.setAttribute('src', embedImages ? await assetDataUrl(src, cache) : src);
            }
            img.setAttribute('loading', 'eager');
        }
        for (const node of [root, ...root.querySelectorAll('*')]) {
            for (const attr of [...node.attributes]) {
                if (/^on/i.test(attr.name) || /^(srcdoc|ping|autofocus|contenteditable)$/i.test(attr.name) || /^data-(?:src|lazy)/i.test(attr.name)) node.removeAttribute(attr.name);
                else if (/^(href|xlink:href|src|action|formaction)$/i.test(attr.name) && /^\s*(?:javascript|vbscript):/i.test(attr.value)) node.removeAttribute(attr.name);
            }
            if (node.hasAttribute('style')) node.setAttribute('style', await portableCss(absolutizeCssUrls(node.getAttribute('style'), location.href), embedImages, cache));
            if (node.matches('svg image')) {
                for (const attr of ['href', 'xlink:href']) {
                    const value = node.getAttribute(attr);
                    if (value && !value.startsWith('#') && embedImages) node.setAttribute(attr, await assetDataUrl(value, cache));
                }
            }
            if (node.matches('svg use')) {
                for (const attr of ['href', 'xlink:href']) {
                    const value = node.getAttribute(attr);
                    if (value && !value.startsWith('#')) node.removeAttribute(attr);
                }
            }
        }
    }

    // Move existing galleries only during printing, retaining captions,
    // comment marks and slide state without duplicating embedded images.
    // Serialized into both export modes; must remain self-contained.
    function printGalleryRuntime() {
        'use strict';
        var article = document.querySelector('#main article.content');
        if (!article) return;
        var appendix = null;
        var moved = [];

        function prepare() {
            if (appendix) return;
            var galleries = Array.from(article.querySelectorAll('.sdw-author-gallery'));
            if (!galleries.length) return;
            appendix = document.createElement('section');
            appendix.className = 'sdw-print-galleries';
            var heading = document.createElement('h2');
            heading.textContent = galleries.length === 1 ? 'Bildergalerie' : 'Bildergalerien';
            appendix.appendChild(heading);
            galleries.forEach(function (gallery) {
                var placeholder = document.createComment('sdw-gallery-print-position');
                gallery.parentNode.insertBefore(placeholder, gallery);
                moved.push({gallery: gallery, placeholder: placeholder});
                appendix.appendChild(gallery);
            });
            article.appendChild(appendix);
        }

        function restore() {
            moved.forEach(function (item) {
                item.placeholder.replaceWith(item.gallery);
            });
            moved = [];
            if (appendix) appendix.remove();
            appendix = null;
        }

        window.addEventListener('beforeprint', prepare);
        window.addEventListener('afterprint', restore);
    }

    // This function is serialized into the export; it must remain self-contained.
    function reviewRuntime(commentedFilename) {
        'use strict';
        var article = document.querySelector('#main article.content');
        var panel = document.getElementById('sdw-review');
        var list = document.getElementById('sdw-review-list');
        var editor = document.getElementById('sdw-review-editor');
        var name = document.getElementById('sdw-review-name');
        var message = document.getElementById('sdw-review-message');
        var quote = document.getElementById('sdw-review-quote');
        var status = document.getElementById('sdw-review-status');
        var data = document.getElementById('sdw-review-data');
        var state;
        try { state = JSON.parse(data.textContent); }
        catch (_) { status.textContent = 'Kommentardaten konnten nicht gelesen werden. Bitte Originaldatei verwenden.'; return; }
        var pending = null, selected = null, replyTo = null, dirty = false;
        var editTarget = null, initialText = '', initialName = '';
        var excluded = 'script,style,.sdw-author-gallery__controls';
        name.value = state.name || '';
        function el(tag, text, className) {
            var node = document.createElement(tag);
            if (text !== undefined) node.textContent = text;
            if (className) node.className = className;
            return node;
        }
        function button(text, action) {
            var node = el('button', text);
            node.type = 'button';
            node.addEventListener('click', action);
            return node;
        }
        function index() {
            var walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
            var nodes = [], text = '', node;
            while ((node = walker.nextNode())) {
                if (node.parentElement.closest(excluded)) continue;
                nodes.push({node: node, start: text.length, end: text.length + node.length});
                text += node.data;
            }
            return {nodes: nodes, text: text};
        }
        function offset(container, position) {
            var range = document.createRange();
            range.selectNodeContents(article);
            range.setEnd(container, position);
            var fragment = range.cloneContents();
            fragment.querySelectorAll(excluded).forEach(function (node) { node.remove(); });
            return fragment.textContent.length;
        }
        function capture() {
            var selection = window.getSelection();
            if (!selection.rangeCount || selection.isCollapsed) return null;
            var range = selection.getRangeAt(0);
            if (!article.contains(range.startContainer) || !article.contains(range.endContainer)) return null;
            var text = index().text;
            var start = offset(range.startContainer, range.startOffset);
            var end = offset(range.endContainer, range.endOffset);
            if (!text.slice(start, end).trim()) return null;
            return {start: start, end: end, exact: text.slice(start, end), prefix: text.slice(Math.max(0, start - 48), start), suffix: text.slice(end, end + 48)};
        }
        var selectionButton = document.getElementById('sdw-review-selection');
        function updateSelectionButton() {
            var anchor = capture();
            selectionButton.hidden = true;
            if (!anchor) return;
            selected = anchor;
            var range = window.getSelection().getRangeAt(0);
            if (!range.getClientRects) return;
            var rects = Array.from(range.getClientRects()).filter(function (r) { return r.width && r.height; });
            if (!rects.length) return;
            var rect = rects[rects.length - 1];
            var barBottom = document.getElementById('sdw-review-toolbar').getBoundingClientRect().bottom;
            if (rect.bottom < barBottom || rect.top > window.innerHeight) return;
            selectionButton.hidden = false;
            var width = selectionButton.offsetWidth, height = selectionButton.offsetHeight;
            var x = Math.min(rect.right + 8, window.innerWidth - width - 8);
            var y = rect.bottom + 6;
            if (y + height > window.innerHeight - 8) y = rect.top - height - 6;
            selectionButton.style.left = Math.max(8, x) + 'px';
            selectionButton.style.top = Math.max(barBottom + 4, y) + 'px';
        }
        document.addEventListener('selectionchange', updateSelectionButton);
        article.addEventListener('pointerup', updateSelectionButton);
        article.addEventListener('keyup', updateSelectionButton);
        window.addEventListener('scroll', function () { selectionButton.hidden = true; }, true);
        window.addEventListener('resize', function () { selectionButton.hidden = true; });
        document.addEventListener('pointerdown', function (event) {
            if (!selectionButton.contains(event.target)) selectionButton.hidden = true;
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') selectionButton.hidden = true;
        });
        selectionButton.addEventListener('mousedown', function (event) { event.preventDefault(); });
        selectionButton.addEventListener('click', function () {
            var anchor = capture() || selected;
            selectionButton.hidden = true;
            if (anchor) openEditor(anchor, null);
        });
        function locate(anchor, text) {
            if (!anchor || !anchor.exact) return null;
            if (text.slice(anchor.start, anchor.end) === anchor.exact &&
                (!anchor.prefix || text.slice(Math.max(0, anchor.start - anchor.prefix.length), anchor.start) === anchor.prefix) &&
                (!anchor.suffix || text.slice(anchor.end, anchor.end + anchor.suffix.length) === anchor.suffix)) return {start: anchor.start, end: anchor.end};
            var candidates = [], from = 0, pos;
            while ((pos = text.indexOf(anchor.exact, from)) !== -1) {
                candidates.push(pos); from = pos + 1;
            }
            var matches = candidates.filter(function (p) {
                return (!anchor.prefix || text.slice(Math.max(0, p - anchor.prefix.length), p) === anchor.prefix) &&
                    (!anchor.suffix || text.slice(p + anchor.exact.length, p + anchor.exact.length + anchor.suffix.length) === anchor.suffix);
            });
            var chosen = matches.length === 1 ? matches[0] : candidates.length === 1 ? candidates[0] : null;
            return chosen === null ? null : {start: chosen, end: chosen + anchor.exact.length};
        }
        function clearMarks(root) {
            root.querySelectorAll('mark[data-sdw-comments]').forEach(function (mark) { mark.replaceWith(document.createTextNode(mark.textContent)); });
            root.normalize();
        }
        function paint() {
            clearMarks(article);
            var map = index();
            var anchors = state.comments.map(function (comment, n) {
                var range = locate(comment.anchor, map.text);
                comment.unmatched = !range;
                return range && {start: range.start, end: range.end, id: comment.id, number: n + 1};
            }).filter(Boolean);
            map.nodes.forEach(function (entry) {
                var hits = anchors.filter(function (a) { return a.start < entry.end && a.end > entry.start; });
                if (!hits.length) return;
                var cuts = [entry.start, entry.end];
                hits.forEach(function (a) { cuts.push(Math.max(entry.start, a.start), Math.min(entry.end, a.end)); });
                cuts = Array.from(new Set(cuts)).sort(function (a, b) { return a - b; });
                var fragment = document.createDocumentFragment();
                cuts.slice(0, -1).forEach(function (start, n) {
                    var end = cuts[n + 1];
                    var active = hits.filter(function (a) { return a.start < end && a.end > start; });
                    var text = entry.node.data.slice(start - entry.start, end - entry.start);
                    if (!active.length) { fragment.appendChild(document.createTextNode(text)); return; }
                    var mark = el('mark', text);
                    mark.dataset.sdwComments = active.map(function (a) { return a.id; }).join(' ');
                    mark.title = active.map(function (a) {
                        var comment = state.comments.find(function (c) { return c.id === a.id; });
                        function entryText(entry) {
                            return (entry.author ? entry.author + ':\n' : '') + entry.text;
                        }
                        return entryText(comment) + (comment.replies || []).map(function (reply) {
                            return '\n\nAntwort – ' + entryText(reply);
                        }).join('');
                    }).join('\n\n──────────\n\n');
                    mark.setAttribute('aria-label', mark.title);
                    mark.tabIndex = 0;
                    function focusComment() { document.getElementById('sdw-comment-' + active[0].id).focus(); }
                    mark.addEventListener('click', focusComment);
                    mark.addEventListener('keydown', function (event) { if (event.key === 'Enter') focusComment(); });
                    fragment.appendChild(mark);
                });
                entry.node.replaceWith(fragment);
            });
        }
        function reveal(comment) {
            var mark = Array.from(article.querySelectorAll('mark[data-sdw-comments]')).find(function (m) { return m.dataset.sdwComments.split(' ').includes(comment.id); });
            if (!mark) return;
            var slide = mark.closest('.sdw-author-gallery__slide');
            if (slide) {
                var gallery = slide.closest('.sdw-author-gallery');
                var slides = Array.from(gallery.querySelectorAll('.sdw-author-gallery__slide'));
                slides.forEach(function (s) { s.hidden = s !== slide; });
                gallery.querySelector('.sdw-author-gallery__counter').textContent = (slides.indexOf(slide) + 1) + ' / ' + slides.length;
            }
            mark.scrollIntoView({block: 'center'}); mark.focus({preventScroll: true});
        }
        function render() {
            paint(); list.replaceChildren();
            document.getElementById('sdw-review-count').textContent = 'Kommentare (' + state.comments.length + ')';
            if (!state.comments.length) list.appendChild(el('p', 'Noch keine Kommentare. Markieren Sie eine Textstelle im Artikel.'));
            state.comments.forEach(function (comment, n) {
                var card = el('section', undefined, 'sdw-review-card');
                card.id = 'sdw-comment-' + comment.id; card.tabIndex = -1;
                card.appendChild(el('h3', (n + 1) + '. ' + (comment.author || 'Ohne Namen')));
                card.appendChild(el('blockquote', comment.anchor.exact));
                card.appendChild(el('p', comment.text, 'sdw-review-text'));
                (comment.replies || []).forEach(function (reply) {
                    var item = el('div', undefined, 'sdw-review-reply');
                    item.appendChild(el('strong', reply.author || 'Ohne Namen'));
                    item.appendChild(el('p', reply.text, 'sdw-review-text'));
                    var replyActions = el('div', undefined, 'sdw-review-actions');
                    replyActions.appendChild(button('Bearbeiten', function () { openEditor(null, comment.id, reply); }));
                    item.appendChild(replyActions); card.appendChild(item);
                });
                if (comment.unmatched) card.appendChild(el('p', 'Textstelle nicht eindeutig gefunden; der Kommentar bleibt erhalten.'));
                var actions = el('div', undefined, 'sdw-review-actions');
                actions.appendChild(button('Bearbeiten', function () { openEditor(comment.anchor, comment.id, comment); }));
                actions.appendChild(button('Textstelle zeigen', function () { reveal(comment); }));
                actions.appendChild(button('Antworten', function () { openEditor(null, comment.id); }));
                card.appendChild(actions); list.appendChild(card);
            });
        }
        function editorHasChanges() {
            return !editor.hidden && (message.value !== initialText || name.value !== initialName);
        }
        function resetEditor() {
            message.value = ''; editor.hidden = true;
            pending = null; replyTo = null; editTarget = null;
            name.value = state.name || '';
            document.getElementById('sdw-review-submit').textContent = 'Hinzufügen';
        }
        function openEditor(anchor, id, target) {
            if (editorHasChanges() && !window.confirm('Den noch nicht übernommenen Entwurf verwerfen?')) return;
            selectionButton.hidden = true;
            pending = anchor; replyTo = id; editTarget = target || null;
            quote.textContent = anchor ? anchor.exact : 'Antwort auf Kommentar ' + (state.comments.findIndex(function (c) { return c.id === id; }) + 1);
            editor.hidden = false;
            message.value = target ? target.text : '';
            name.value = target ? target.author || '' : state.name || '';
            initialText = message.value; initialName = name.value;
            document.getElementById('sdw-review-submit').textContent = target ? 'Änderungen übernehmen' : 'Hinzufügen';
            editor.scrollIntoView({block: 'nearest'}); message.focus();
        }
        document.getElementById('sdw-review-add').addEventListener('mousedown', function (event) {
            var anchor = capture(); if (anchor) selected = anchor;
            event.preventDefault();
        });
        document.getElementById('sdw-review-add').addEventListener('click', function () {
            var anchor = capture() || selected;
            if (!anchor) { status.textContent = 'Bitte zuerst eine Textstelle im Artikel markieren.'; return; }
            openEditor(anchor, null);
        });
        document.getElementById('sdw-review-cancel').addEventListener('click', function () {
            if (editorHasChanges() && !window.confirm('Diesen Entwurf verwerfen?')) return;
            resetEditor();
        });
        document.getElementById('sdw-review-submit').addEventListener('click', function () {
            if (!message.value.trim()) { message.focus(); return; }
            var entry = {author: name.value.trim(), text: message.value.trim(), date: new Date().toISOString()};
            if (editTarget) {
                editTarget.text = entry.text;
                editTarget.author = entry.author;
                editTarget.editedAt = entry.date;
            } else if (replyTo) state.comments.find(function (c) { return c.id === replyTo; }).replies.push(entry);
            else {
                entry.id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
                entry.anchor = pending; entry.replies = []; state.comments.push(entry);
            }
            if (!editTarget) state.name = name.value;
            dirty = true; resetEditor(); selected = null;
            window.getSelection().removeAllRanges(); render();
            status.textContent = 'Änderungen noch nicht als HTML gespeichert.';
        });
        message.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey &&
                !event.metaKey && !event.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                document.getElementById('sdw-review-submit').click();
            }
        });
        function hasDraft() {
            if (!editor.hidden && (editTarget || message.value.trim() || editorHasChanges())) {
                status.textContent = 'Bitte den Entwurf zuerst übernehmen oder abbrechen.';
                message.focus(); return true;
            }
            return false;
        }
        document.getElementById('sdw-review-save').addEventListener('click', function () {
            if (hasDraft()) return;
            state.name = name.value;
            var clone = document.documentElement.cloneNode(true);
            clearMarks(clone.querySelector('#main article.content'));
            clone.querySelector('#sdw-review-data').textContent = JSON.stringify(state).replace(/</g, '\\u003c');
            clone.querySelector('#sdw-review-list').replaceChildren();
            clone.querySelector('#sdw-review-selection').hidden = true;
            clone.querySelector('#sdw-review-selection').removeAttribute('style');
            clone.querySelector('#sdw-review-editor').hidden = true;
            clone.querySelector('#sdw-review-message').textContent = '';
            clone.querySelector('#sdw-review-name').removeAttribute('value');
            clone.querySelector('#sdw-review-quote').textContent = '';
            clone.querySelector('#sdw-review-status').textContent = '';
            var url = URL.createObjectURL(new Blob(['<!doctype html>\n' + clone.outerHTML], {type: 'text/html;charset=utf-8'}));
            var link = el('a'); link.href = url;
            link.download = commentedFilename;
            document.body.appendChild(link); link.click(); link.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
            dirty = false;
            status.textContent = 'HTML-Download gestartet. Bitte die Datei im Downloadordner prüfen und diese Fassung zurücksenden.';
        });
        document.getElementById('sdw-review-pdf').addEventListener('click', function () {
            if (hasDraft()) return;
            status.textContent = 'Im Druckdialog „Als PDF speichern“ wählen. Kommentare stehen am Ende des Artikels.';
            window.print();
        });
        window.addEventListener('beforeunload', function (event) {
            if (!dirty && !editorHasChanges()) return;
            event.preventDefault(); event.returnValue = '';
        });
        render();
    }

    function reviewMarkup() {
        return '<div id="sdw-review-toolbar">Spektrum – Ansicht für Autorinnen und Autoren</div>';
    }

    function reviewPanel() {
        return `<aside id="sdw-review" aria-label="Kommentare">
<div id="sdw-review-controls">
<p>Text markieren und kommentieren. Anschließend die kommentierte HTML-Datei speichern und zurücksenden.</p>
<button type="button" id="sdw-review-add">Kommentar hinzufügen</button>
<button type="button" id="sdw-review-save">Kommentierte Fassung speichern</button>
<button type="button" id="sdw-review-pdf">Als PDF speichern</button>
<p id="sdw-review-status" role="status" aria-live="polite"></p>
</div>
<h2 id="sdw-review-count">Kommentare</h2>
<div id="sdw-review-editor" hidden>
<label for="sdw-review-name">Ihr Name (optional)</label><input id="sdw-review-name" type="text" autocomplete="name">
<blockquote id="sdw-review-quote"></blockquote>
<label for="sdw-review-message">Kommentar / Antwort</label><textarea id="sdw-review-message" rows="5" aria-describedby="sdw-review-key-hint"></textarea>
<p id="sdw-review-key-hint">Enter übernimmt · Umschalt+Enter fügt einen Zeilenumbruch ein.</p>
<button type="button" id="sdw-review-submit">Hinzufügen</button> <button type="button" id="sdw-review-cancel">Abbrechen</button>
</div><div id="sdw-review-list"></div></aside>
<button type="button" id="sdw-review-selection" hidden>Kommentieren</button>
<script id="sdw-review-data" type="application/json">{"version":1,"name":"","comments":[]}<\/script>`;
    }

    function pdfOnlyMarkup() {
        return '<div id="sdw-export-pdf-toolbar"><button type="button" id="sdw-export-pdf">Als PDF speichern</button></div>';
    }

    function pdfOnlyRuntime() {
        'use strict';
        document.getElementById('sdw-export-pdf').addEventListener('click', function () {
            window.print();
        });
    }

    function pdfOnlyCss() {
        return `
#sdw-export-pdf-toolbar {position:sticky;top:0;z-index:10000;display:flex;justify-content:flex-end;padding:9px 20px;background:#f5f6f7!important;border-bottom:1px solid #bbb;}
#sdw-export-pdf {font:bold 14px/1.3 Arial,sans-serif;padding:9px 12px;background:#235b6c!important;color:#fff!important;border:1px solid #235b6c!important;border-radius:4px;cursor:pointer;color-scheme:light;}
#sdw-export-pdf:focus-visible {outline:3px solid #dc8700;outline-offset:2px;}
@media print {
#sdw-export-pdf-toolbar {display:none!important;}
#main article.content {width:100%!important;max-width:none!important;color:#222!important;}
}
`;
    }
    function reviewCss() {
        return `
#sdw-review-toolbar, #sdw-review {font:16px/1.45 Arial,sans-serif;color:#222;background:#f5f6f7;box-sizing:border-box;text-align:left;}
#sdw-review-toolbar {padding:9px 20px;border-bottom:1px solid #bbb;position:sticky;top:0;z-index:10000;}
#sdw-review-toolbar p {font:14px/1.4 Arial,sans-serif;margin:6px 0;}
#sdw-review-selection, #sdw-review button {font:14px/1.3 Arial,sans-serif;padding:9px 12px;margin:3px 3px 3px 0;color:#fff;background:#235b6c;border:1px solid #235b6c;border-radius:4px;cursor:pointer;height:auto;}
#sdw-review-pdf {background:#235b6c!important;color:#fff!important;border-color:#235b6c!important;color-scheme:light;}
#sdw-review-selection:focus-visible, #sdw-review button:focus-visible, #sdw-review input:focus, #sdw-review textarea:focus {outline:3px solid #dc8700;outline-offset:2px;}
#sdw-review {padding:20px;max-width:1100px;margin:20px auto;}
#sdw-review h2 {font:bold 20px/1.3 Arial,sans-serif;margin:0 0 16px;}
#sdw-review h3 {font:bold 16px/1.4 Arial,sans-serif;margin:0 0 10px;}
#sdw-review p {font:16px/1.45 Arial,sans-serif;margin:8px 0;}
#sdw-review blockquote {font:italic 14px/1.4 Arial,sans-serif;border-left:3px solid #d6a52c;margin:12px 0;padding:6px 10px;color:#555;max-height:140px;overflow:auto;white-space:pre-wrap;}
#sdw-review input, #sdw-review textarea {display:block;box-sizing:border-box;width:100%;font:16px/1.4 Arial,sans-serif;color:#222;background:#fff;border:1px solid #888;padding:8px;margin:6px 0 12px;}
#sdw-review [hidden], #sdw-review-selection[hidden] {display:none!important;}
#sdw-review-selection {position:fixed;z-index:2147483647;margin:0;box-shadow:0 2px 8px #0003;}
#sdw-review-controls {padding-bottom:16px;margin-bottom:20px;border-bottom:1px solid #ccc;}
#sdw-review-controls > button {display:block;width:100%;text-align:left;}
#sdw-review-controls p, #sdw-review #sdw-review-key-hint {font:13px/1.4 Arial,sans-serif;}
#sdw-review-editor {scroll-margin-top:12px;}
.sdw-review-card {background:#fff;border:1px solid #ccc;padding:14px;margin:12px 0;overflow-wrap:anywhere;scroll-margin-top:65px;}
.sdw-review-card:focus {outline:3px solid #d6a52c;}
.sdw-review-text {white-space:pre-wrap;}
.sdw-review-reply {border-left:2px solid #ccc;padding-left:12px;margin-top:16px;}
mark[data-sdw-comments] {background:#ffe19a;color:inherit;cursor:pointer;scroll-margin-top:65px;}
mark[data-sdw-comments]:focus {outline:2px solid #9b6200;}
.sdw-offline-note {padding:16px;border:1px solid #aaa;background:#f5f6f7;color:#333;}
@media(min-width:1100px) {body.article {padding-right:350px;} #sdw-review {position:fixed;right:0;top:0;bottom:0;width:350px;margin:0;overflow:auto;z-index:10001;border-left:1px solid #ccc;}}
@media print {
body.article {padding-right:0!important;}
#sdw-review-toolbar, #sdw-review-controls, #sdw-review-selection, #sdw-review-editor, .sdw-review-actions {display:none!important;}
#sdw-review {position:static!important;width:auto!important;max-width:none!important;overflow:visible!important;background:white;break-before:page;margin:0;padding:0;}
#sdw-review-list, .sdw-review-card, .sdw-review-text, .sdw-review-reply {display:block!important;height:auto!important;max-height:none!important;overflow:visible!important;}
#sdw-review blockquote {max-height:none;overflow:visible;}
.sdw-review-card {break-inside:auto;border:1px solid #aaa;}
#main article.content {width:100%!important;max-width:none!important;color:#222!important;}
mark[data-sdw-comments] {text-decoration:underline;text-decoration-style:dotted;background:#fff2c9!important;print-color-adjust:exact;}
@page {margin:15mm;}
}`;
    }

    // ============================================================
    // DOWNLOAD
    // ============================================================

    function downloadHtml(
        html,
        filename
    ) {

        const blob =
            new Blob(
                [html],
                {
                    type:
                        'text/html;charset=utf-8'
                }
            );

        const url =
            URL.createObjectURL(
                blob
            );

        const a =
            document.createElement(
                'a'
            );

        a.href =
            url;

        a.download =
            filename;

        document.body
            .appendChild(a);

        a.click();

        a.remove();

        setTimeout(
            () => {

                URL.revokeObjectURL(
                    url
                );

            },
            5000
        );
    }


    // ============================================================
    // DATEINAME
    // ============================================================

    function makeFilename(title, commented = false) {

        const safe =
            title
                .normalize('NFKD')
                .replace(
                    /[^\p{L}\p{N}\s_-]/gu,
                    ''
                )
                .trim()
                .replace(
                    /\s+/g,
                    '_'
                )
                .replace(
                    /_+/g,
                    '_'
                )
                .slice(
                    0,
                    100
                );

        return (
            safe ||
            'Artikel'
        ) +
        (commented ? '_Autorenansicht_kommentiert.html' : '_Autorenansicht.html');
    }


    // ============================================================
    // ESCAPING
    // ============================================================

    function escapeHtml(value) {

        return String(value)

            .replace(
                /&/g,
                '&amp;'
            )

            .replace(
                /</g,
                '&lt;'
            )

            .replace(
                />/g,
                '&gt;'
            )

            .replace(
                /"/g,
                '&quot;'
            )

            .replace(
                /'/g,
                '&#039;'
            );
    }

})();
