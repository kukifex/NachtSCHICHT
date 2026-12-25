/* Usage statistics of this game, on this device only (js/nutzung.js, the same file in all kukifex web apps; kept one year, nothing is sent).
   nacht  was = 1..7 | tag | endlos | menue    time; result 'überstanden' or 'gescheitert: <reason>'
   fund   was = hidden object                  'gefunden'
   ergebnis was = 1..7 | tag | endlos          'geteilt' */
(function () {
    var N = window.NUTZUNG, TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
    function name(art, was) { if (art === 'fund') { return 'Fundstück: ' + was; } var n = was === 'menue' ? 'Startbild' : was === 'tag' ? 'Nacht des Tages' : was === 'endlos' ? 'Dauerbereitschaft' : 'Nacht ' + was + ' (' + (TAGE[was - 1] || '') + ')'; return art === 'ergebnis' ? 'Ergebnis ' + n : n; }
    NS.nutzung = {
        aktiv: function (art, was) { if (N) { try { N.aktiv(art, String(was), name(art, was)); } catch (e) { /* statistics never break the game */ } } },
        ereignis: function (art, was, erg) { if (N) { try { N.ereignis(art, String(was), erg, name(art, was)); } catch (e) { /* ignore */ } } },
        ansicht: function () { if (N) { N.ansicht(true); } }
    };
    if (N) { N.start('NachtSCHICHT', { farbe: '#0f5560', name: name, arten: { nacht: 'Nacht', fund: 'Fundbüro', ergebnis: 'Ergebnis' }, bericht: function () { return { fortschritt: NS.lies('stand', {}), einstellungen: NS.lies('einst', {}), geraet: NS.messung || null }; } }); }
})();
