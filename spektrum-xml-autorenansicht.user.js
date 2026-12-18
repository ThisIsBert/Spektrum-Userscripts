// ==UserScript==
// @name         Spektrum CMS – XML-Profil Autorenansicht
// @namespace    https://www.spektrum.de/
// @version      0.1.1
// @description  Stellt die XML-Exportmaske für lokale Autorenansichten ein. Startet keinen Export.
// @match        https://www.spektrum.de/sixcms/admin/impexp/export/index.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    // Wert: 0 = nur Referenz; 1 = verknüpften Datensatz exportieren.
    // Text- und Systemfelder brauchen keine Ebenen.
    const fields = new Map([
        ['id', 0], ['gsid', 0], ['container', 0],
        // Bei verlinkten Datensätzen auch deren freien Felder ausgeben.
        ['freefields', 0],
        ['title', 0], ['dachzeile', 0], ['untertitel', 0],
        ['vorspann', 0], ['text', 0], ['online_date', 0],
        ['r_mitarbeiter', 1], ['l_translator', 1],
        ['quellen', 0], ['r_sdwv_bild', 1],
        ['r_sdwv_bildergalerie', 1], ['r_sdwv_datei', 1],
        ['r_sdwv_infografiken', 1],
        ['l_sdwv_werbebild', 0], ['l_sdwv_werbebild_quer', 1],
        ['teaser_caption', 0],
        ['teaserbilder', 0], ['textboxen', 0],
        ...Array.from({ length: 10 }, (_, i) => ['txtbox_' + (i + 1), 0]),
        ['summary_title', 0], ['summary_content', 0]
    ]);

    // Mindestanforderungen: Profil nicht auf fremde Container anwenden.
    const required = ['id', 'gsid', 'container', 'freefields', 'title', 'dachzeile',
        'vorspann', 'text', 'r_mitarbeiter', 'r_sdwv_bild'];

    const settings = new Map([
        ['input[format]', 'xml'],
        ['input[media]', 'nofiles'],
        ['input[archive]', 'zip'],
        ['input[configs][structure]', 'data'],
        ['input[configs][encoding]', 'UTF-8'],
        ['input[configs][field_date]', 'db'],
        ['input[configs][cdata]', 'off'],
        ['input[configs][unallowed_xml_1_0_characters]', 'off']
    ]);

    const uncheckedSettings = [
        'input[configs][include][import_set]',
        'input[configs][include][trigger_set]',
        'input[configs][include][emptycontainer]',
        'input[configs][include][externaldata]'
    ];

    function getRows(table) {
        return Array.from(table.querySelectorAll('tbody > tr')).flatMap(row => {
            const checkbox = Array.from(row.querySelectorAll('input[type="checkbox"]'))
                .find(input => input.name.startsWith('input[fields]'));
            if (!checkbox) return [];
            // Die dritte Spalte enthält laut Exportformular den Feldnamen.
            const fieldName = row.cells[2]?.textContent.trim();
            const match = checkbox.value.match(/:name=([^:]+):subname=/);
            const label = row.cells[1]?.textContent.replace(/\s+/g, ' ').trim() || '';
            const linkedFields = /^alle (?:verlinkten |verknüpften )?freien felder$/i.test(label);
            const name = linkedFields ? 'freefields' : (fieldName || match?.[1]);
            if (!name) return [];
            const level = Array.from(row.querySelectorAll('input'))
                .find(input => input.name.startsWith('input[targets][level]'));
            const key = Array.from(row.querySelectorAll('select'))
                .find(select => select.name.startsWith('input[selected]'));
            return [{ name, checkbox, level, key }];
        });
    }

    function change(control, value) {
        if (typeof value === 'boolean') {
            if (control.checked === value) return;
            control.checked = value;
        } else {
            if (control.value === value) return;
            control.value = value;
        }
        control.dispatchEvent(new Event('input', { bubbles: true }));
        control.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function selectByName(form, name) {
        return Array.from(form.querySelectorAll('select')).find(el => el.name === name);
    }

    function hasOption(select, value) {
        return Array.from(select.options).some(option => option.value === value);
    }

    function setProfile(form, table, status) {
        const rows = getRows(table);
        const present = new Set(rows.map(row => row.name));
        const missing = required.filter(name => !present.has(name));
        status.title = '';
        status.setAttribute('role', 'status');
        if (missing.length) {
            status.textContent = 'Nicht das erwartete Artikel-Exportformular. Keine Änderungen.';
            status.title = 'Fehlende Pflichtfelder: ' + missing.join(', ');
            return;
        }

        // Vollständige Vorprüfung, bevor irgendeine Einstellung geändert wird.
        const actions = [];
        const unsupported = [];
        for (const [name, value] of settings) {
            const select = selectByName(form, name);
            if (!select) {
                if (['input[media]', 'input[archive]'].includes(name)) unsupported.push(name);
                continue;
            }
            if (!hasOption(select, value) || select.disabled) unsupported.push(name);
            else actions.push([select, value]);
        }

        for (const name of uncheckedSettings) {
            const input = Array.from(form.querySelectorAll('input[type="checkbox"]'))
                .find(el => el.name === name);
            if (input && !input.disabled) actions.push([input, false]);
        }

        // Zuerst alle unerwünschten Felder deaktivieren, dann genau die
        // benötigten Relationen setzen. Auch unbenutzte Ebenen auf 0 setzen.
        for (const row of rows) {
            const wanted = fields.has(row.name);
            if (row.checkbox.disabled && row.checkbox.checked !== wanted) {
                unsupported.push(row.name);
                continue;
            }
            if (!row.checkbox.disabled) actions.push([row.checkbox, wanted]);
            const depth = wanted ? fields.get(row.name) : 0;
            if (row.level && !row.level.disabled) actions.push([row.level, String(depth)]);
            else if (depth > 0) unsupported.push(row.name + ' (Ebene)');
            if (wanted && row.key) {
                if (!hasOption(row.key, 'gsid') || row.key.disabled) {
                    unsupported.push(row.name + ' (Schlüssel)');
                } else {
                    actions.push([row.key, 'gsid']);
                }
            } else if (depth > 0) unsupported.push(row.name + ' (Schlüssel)');
        }
        if (unsupported.length) {
            status.textContent = 'Unerwartete Formularstruktur. Keine Änderungen.';
            status.title = unsupported.join(', ');
            return;
        }

        try {
            // Ändert ausschließlich Formularelemente im Browser.
            // Kein submit(), keine Klicks auf Start, keine Netzwerkabfragen.
            for (const [control, value] of actions) {
                if (!control.isConnected) throw new Error('Das Formular wurde neu aufgebaut.');
                change(control, value);
            }
            const currentRows = getRows(table);
            const wrong = currentRows.filter(row => row.checkbox.checked !== fields.has(row.name));
            const checked = currentRows.filter(row => row.checkbox.checked);
            const wrongLevels = checked.filter(row =>
                (row.level && row.level.value !== String(fields.get(row.name))) ||
                (row.key && row.key.value !== 'gsid'));
            const wrongSettings = Array.from(settings).filter(([name, value]) => {
                const select = selectByName(form, name);
                return select && select.value !== value;
            });
            if (wrong.length || wrongLevels.length || wrongSettings.length) {
                status.textContent = 'Einstellungen nicht vollständig übernommen. Bitte prüfen.';
                status.title = [...wrong, ...wrongLevels].map(row => row.name)
                    .concat(wrongSettings.map(([name]) => name)).join(', ');
                return;
            }
            // Native onchange-Ereignisse aktualisieren den CMS-Feldzähler.
            const optionalMissing = Array.from(fields.keys()).filter(name => !present.has(name));
            status.textContent = checked.length + ' Felder eingestellt · XML / ohne Dateien / ZIP';
            status.title = optionalMissing.length
                ? 'Nicht angebotene optionale Felder: ' + optionalMissing.join(', ')
                : 'Alle gewünschten Felder vorhanden.';
        } catch (error) {
            status.textContent = 'Formular hat sich geändert. Bitte Einstellungen prüfen.';
            status.title = error.message || String(error);
        }
    }

    function setup() {
        const form = document.getElementById('id6AdminForm_myform');
        const table = document.getElementById('id6AdminFormFieldMapping');
        if (!form || !table || !form.contains(table) ||
            document.getElementById('sdw-xml-author-profile')) return;

        const toolbar = document.createElement('div');
        toolbar.id = 'sdw-xml-author-profile';
        toolbar.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 0;';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cs6Input_button cs6AdminButtonForm';
        button.textContent = 'Autorenansicht';
        button.title = 'XML-Exportprofil für den lokalen Konverter einstellen (startet keinen Export)';
        const status = document.createElement('span');
        status.style.cssText = 'font-size:0.9em;';
        status.setAttribute('aria-live', 'polite');
        toolbar.append(button, status);
        const firstBlock = form.querySelector('details');
        if (firstBlock) firstBlock.before(toolbar);
        else form.prepend(toolbar);
        button.addEventListener('click', () => setProfile(form, table, status));
    }

    setup();
    // Einige Einstellungen können die Maske neu aufbauen. Dann das
    // Bedienelement erneut einfügen, aber niemals das Profil automatisch setzen.
    new MutationObserver(setup).observe(document.documentElement, {
        childList: true, subtree: true
    });
})();
