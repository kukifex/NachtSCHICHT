/* NachtSCHICHT - kernel: version, parameters, storage. Classic script, loaded first; everything else is an ES module.
   Public code: only the alias kukifex may appear anywhere in this folder. */
(function () {
    'use strict';
    var param = new URLSearchParams(location.search);
    var NS = window.NS = {
        VERSION: '1.0.1',
        fehler: [],
        param: function (n, sonst) { return param.has(n) ? param.get(n) : (sonst === undefined ? null : sonst); },
        zahl: function (n, sonst) { return param.has(n) ? +param.get(n) : sonst; },
        // storage: one key per topic, prefix ns- (all kukifex apps share one origin)
        lies: function (k, sonst) { try { var t = localStorage.getItem('ns-' + k); return t === null ? sonst : JSON.parse(t); } catch (e) { return sonst; } },
        merke: function (k, w) { try { localStorage.setItem('ns-' + k, JSON.stringify(w)); return true; } catch (e) { return false; } },
        vergiss: function (k) { try { localStorage.removeItem('ns-' + k); } catch (e) { /* private mode */ } }
    };
    function melde(t) { if (NS.fehler.length < 40) { NS.fehler.push(String(t)); } if (NS.param('zeig')) { NS.zeig(t); } }
    NS.zeig = function (t) {
        var d = document.getElementById('fehlerkasten');
        if (!d) { d = document.createElement('pre'); d.id = 'fehlerkasten'; d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;max-width:90vw;max-height:50vh;overflow:auto;background:#a00;color:#fff;padding:8px;font:12px monospace'; document.body.appendChild(d); }
        d.textContent += t + '\n';
    };
    window.addEventListener('error', function (e) { melde((e.message || e.type) + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
    window.addEventListener('unhandledrejection', function (e) { melde('Promise: ' + (e.reason && e.reason.stack || e.reason)); });
})();
