/* Based on David Coulson's NUT-unRAID fork. */
/* nut-dw shared helpers: poll scheduling that pauses in hidden tabs, and the dashboard tile renderer. */
(function () {
    if (window.nutSchedule) return; // loaded more than once on the same page
    window.timers = window.timers || {};
    var skipped = {}, pollers = {};

    /* ms before an unanswered status poll counts as failed: a server that lost power never answers nor refuses.
     * An answer runs its upsc calls one after another, each allowed 15 s (one per UPS), so leave room for several. */
    window.nutPollTimeout = 120000;

    /* (re)arm the next run of poller `name`; ms of 0 means auto-refresh is off */
    window.nutSchedule = function (name, fn, ms) {
        pollers[name] = fn;
        clearTimeout(window.timers[name]);
        if (ms) window.timers[name] = setTimeout(fn, ms);
    };

    /* call first in a poll function: while the tab is hidden no request is made, the timer chain
     * stays alive, and the poll runs again as soon as the tab becomes visible. Returns true if skipped. */
    window.nutSkipIfHidden = function (name, fn, ms) {
        if (!document.hidden || !ms) return false;
        skipped[name] = true;
        window.nutSchedule(name, fn, ms);
        return true;
    };

    /* the skip armed a timer: disarm it, or it fires a second poll while the resumed one is still in flight */
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) return;
        Object.keys(skipped).forEach(function (n) { delete skipped[n]; clearTimeout(window.timers[n]); pollers[n](); });
    });

    function setIcon($i, cls, title) {
        $i.attr({ 'class': 'nutdsicon fa ' + cls, 'title': title, 'aria-label': title, 'role': 'img' });
    }

    /* tooltipster reads the title only when it attaches: attach once, then hand it each new title.
     * Unchanged content is left alone (an open tooltip would replay its update animation), and null closes an open one. */
    function syncTooltip($els, options) {
        if (typeof $.fn.tooltipster !== 'function') return;
        $els.each(function () {
            var $e = $(this), title = $e.attr('title') || null;
            if (!$.tooltipster.instances(this).length) { $e.tooltipster(options); return; }
            if ($e.tooltipster('content') !== title) $e.tooltipster('content', title);
            $e.removeAttr('title');
        });
    }

    /* fill the dashboard tile under `root` ("#tblUPSNUTDash" or the legacy "#db-box1") from nut_status.php?all=false */
    window.nutRenderDash = function (root, data, messages = {}) {
        var $r = $(root);
        /* class in the dashboard tiles, id in the legacy (Unraid before 6.12) tile */
        var $alarms = $('.nutalarms, #nutalarms');
        if (data && data.success && data.success.response) {
            var d = data.success.response.replace(/<\/?tr>/g, '').replace(/<td/g, '<span').replace(/td>/g, 'span>').split('</span>');
            $r.find('.nut_status').html(d[0]);
            $r.find('.nut_bcharge').html(d[1]);
            $r.find('.nut_timeleft').html(d[2]);
            $r.find('.nut_nompower').html(d[3]);
            $r.find('.nut_loadpct').html(d[5] + ' - ' + d[4]);
            var ol = data.success.upsline || '';
            $r.find('.nut_others').html(ol).toggle(!!ol);

            var st = $r.find('.nut_status').text(), $icon = $('.nutdsicon');
            if (d[0].includes('red-text')) setIcon($icon, 'fa-exclamation-circle red-text', st);
            else if (d[0].includes('orange-text')) setIcon($icon, 'fa-exclamation-circle orange-text', st);
            else if (d[0].includes('green-text')) setIcon($icon, 'fa-check-circle green-text', st);
            else setIcon($icon, 'fa-question-circle black-text', st || messages.unknownStatus || 'Unknown Status');

            var bc = $r.find('.nut_bcharge').text(), cc = d[1].includes('red-text') ? 'red-text' : d[1].includes('orange-text') ? 'orange-text' : d[1].includes('green-text') ? 'green-text' : 'black-text';
            $('.nutdcc').attr('class', 'nutdcc ' + cc).text(bc || '-');

            if (data.success.alarms) {
                $alarms.html("<i class='red-text fa fa-bell faa-ring animated'></i><span class='nut-sr'></span> ")
                    .attr('title', '<b>' + (messages.alarmTitle || 'NUT Active UPS Alarm(s):') + '</b><br>- ' + data.success.alarms.join('<br>- ')).show();
                $alarms.find('.nut-sr').text(messages.alarmActive || 'UPS alarm active');
            } else {
                $alarms.html('').attr('title', '').hide();
            }
        } else {
            var errorText = messages.error || 'Error (check logs)';
            var err = $("<span><i class='red-text fa fa-times-circle'></i> <em></em></span>");
            err.find('em').text(errorText);
            setIcon($('.nutdsicon'), 'fa-times-circle red-text', errorText);
            $('.nutdcc').html("<i class='red-text fa fa-times-circle'></i>");
            $r.find('.nut_status, .nut_bcharge, .nut_timeleft, .nut_nompower').html(err.html());
            $r.find('.nut_loadpct').html("<i class='red-text fa fa-times-circle'></i>");
            // nothing from the last good answer may stay on show: secondary UPSes and the alarm bell
            $r.find('.nut_others').empty().hide();
            $alarms.html('').attr('title', '').hide();
        }
        syncTooltip($('.nutdsicon'));
        syncTooltip($alarms, { contentAsHTML: true });
    };
})();
