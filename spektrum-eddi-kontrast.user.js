// ==UserScript==
// @name         Spektrum CMS – Eddi-Kontrast
// @namespace    https://www.spektrum.de/
// @version      1.0.0
// @description  Macht Eddi-Korrekturmarkierungen durch dunkles Ocker und weiße Schrift besser lesbar.
// @match        https://www.spektrum.de/sixcms/*
// @run-at       document-idle
// @noframes
// @grant        none
// @homepageURL  https://thisisbert.github.io/Spektrum-Userscripts/
// @supportURL   https://github.com/ThisIsBert/Spektrum-Userscripts/issues
// @updateURL    https://raw.githubusercontent.com/ThisIsBert/Spektrum-Userscripts/main/spektrum-eddi-kontrast.user.js
// @downloadURL  https://raw.githubusercontent.com/ThisIsBert/Spektrum-Userscripts/main/spektrum-eddi-kontrast.user.js
// ==/UserScript==

(() => {
    'use strict';

    const styleId = 'sdw-eddi-kontrast-css';
    const css = `
        span.eddi-suggestion-highlight {
            background-color: #795400 !important;
            color: #ffffff !important;
        }
    `;
    const documents = new WeakSet();
    const frames = new WeakSet();
    const frameSelector = 'iframe, frame';

    function attachFrame(frame) {
        function onLoad() {
            try {
                const doc = frame.contentDocument;
                if (doc) attachDocument(doc);
            } catch {
                // Fremde oder nicht zugängliche Frames ignorieren.
            }
        }
        if (!frames.has(frame)) {
            frames.add(frame);
            frame.addEventListener('load', onLoad);
        }
        onLoad();
    }

    function attachDocument(doc) {
        if (!doc.documentElement) return;

        if (!doc.getElementById(styleId)) {
            const style = doc.createElement('style');
            style.id = styleId;
            style.textContent = css;
            (doc.head || doc.documentElement).appendChild(style);
        }

        if (documents.has(doc)) return;
        documents.add(doc);

        // TinyMCE kann Editor-Frames erst nach dem Seitenaufbau erzeugen.
        const observer = new MutationObserver(records => {
            for (const record of records) {
                for (const node of record.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.matches(frameSelector)) attachFrame(node);
                    node.querySelectorAll(frameSelector).forEach(attachFrame);
                }
            }
        });
        observer.observe(doc.documentElement, { childList: true, subtree: true });
        doc.querySelectorAll(frameSelector).forEach(attachFrame);
    }

    attachDocument(document);
})();
