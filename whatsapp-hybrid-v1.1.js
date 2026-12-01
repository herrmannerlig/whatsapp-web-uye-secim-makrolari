(() => {
    if (document.getElementById("wa-hybrid-v11")) return;

    document.getElementById("wa-hybrid-v5")?.remove();

    const INPUT = 'input[role="textbox"][data-tab="3"]';

    // TURKISH & ENGLISH SUPPORT
    const SEARCH_LABELS = [
        "ad, numara",
        "search name, number"
    ];

    let numbers = [];
    let index = 0;
    let completed = 0;
    let skipped = 0;
    let cachedInput = null;
    let searched = false;
    let started = 0;

    const normalize = value =>
        String(value)
            .replace(/\D/g, "")
            .match(/^(?:0090|90|0)?(5\d{9})$/)?.[1] || null;

    const visible = el =>
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility === "visible";

    function getInput() {
        if (
            cachedInput?.isConnected &&
            visible(cachedInput)
        ) {
            return cachedInput;
        }

        const matches = [...document.querySelectorAll(INPUT)]
            .filter(visible)
            .filter(el =>
                [
                    el.getAttribute("aria-label"),
                    el.getAttribute("placeholder")
                ].some(value =>
                    SEARCH_LABELS.some(label =>
                        (value || "")
                            .trim()
                            .toLowerCase()
                            .startsWith(label)
                    )
                )
            );

        const modalMatches = matches.filter(el =>
            el.closest('[role="dialog"]')
        );

        const candidates = modalMatches.length
            ? modalMatches
            : matches;

        if (candidates.length !== 1) {
            throw new Error(
                "Üye ekleme arama kutusu bulunamadı. " +
                "Add members / Üye ekle ekranını aç."
            );
        }

        return cachedInput = candidates[0];
    }

    const panel = document.createElement("div");
    panel.id = "wa-hybrid-v11";

    panel.style.cssText = `
        position:fixed;top:20px;right:20px;
        width:330px;padding:16px;
        background:#fff;color:#222;
        z-index:2147483647;
        border-radius:12px;
        box-shadow:0 8px 40px #0005;
        font:14px Arial,sans-serif;
        box-sizing:border-box;
        max-height:90vh;overflow:auto;
    `;

    panel.innerHTML = `
        <div style="display:flex;
                    justify-content:space-between;
                    align-items:center">
            <b style="font-size:19px;color:#128C7E">
                WhatsApp Hybrid V1.1
            </b>
            <button id="close">×</button>
        </div>

        <div style="font-size:11px;color:#777;
                    margin-top:6px">
            Turkish & English Support
        </div>

        <hr>

        <button id="load" style="width:100%">
            Excel'den Panodan Al
        </button>

        <button id="manual" style="
            width:100%;margin-top:6px">
            Listeyi Elle Gir
        </button>

        <div id="number" style="
            text-align:center;font-size:25px;
            font-weight:bold;padding:20px 0;
            color:#128C7E">
            Liste bekleniyor
        </div>

        <button id="search" style="
            width:100%;background:#128C7E;color:white">
            Numarayı Arat
        </button>

        <button id="done" style="
            width:100%;margin-top:8px;
            background:#167C43;color:white;
            font-size:16px">
            ✓ Seçtim → Sonraki
        </button>

        <button id="skip" style="
            width:100%;margin:8px 0">
            Atla → Sonraki
        </button>

        <progress id="progress" max="1" value="0"
            style="width:100%;accent-color:#128C7E">
        </progress>

        <div id="status" style="
            text-align:center;margin:12px 0">
            Hazır.
        </div>

        <div style="display:flex;gap:6px;
                    text-align:center">

            <div style="flex:1;background:#e7f5ec;
                        padding:10px;border-radius:6px">
                <b id="success"
                    style="font-size:22px">0</b>
                <div>Seçilen</div>
            </div>

            <div style="flex:1;background:#fce8e8;
                        padding:10px;border-radius:6px">
                <b id="failed"
                    style="font-size:22px">0</b>
                <div>Atlanan</div>
            </div>

            <div style="flex:1;background:#eee;
                        padding:10px;border-radius:6px">
                <b id="remaining"
                    style="font-size:22px">0</b>
                <div>Kalan</div>
            </div>
        </div>

        <div id="speed" style="
            text-align:center;margin:12px 0;
            color:#128C7E;font-weight:bold">
            0 kişi/dakika
        </div>

        <pre id="log" style="
            height:120px;overflow:auto;
            background:#f4f4f4;padding:8px;
            font-size:11px;white-space:pre-wrap;
            border-radius:6px"></pre>

        <button id="remainingCopy"
            style="width:100%">
            Kalan Numaraları Kopyala
        </button>

        <button id="report"
            style="width:100%;margin-top:6px">
            Raporu Kopyala
        </button>
    `;

    document.body.appendChild(panel);

    const $ = id => panel.querySelector("#" + id);

    panel.querySelectorAll("button").forEach(b => {
        b.style.padding = "10px";
        b.style.border = "1px solid #ddd";
        b.style.borderRadius = "6px";
        b.style.cursor = "pointer";
        b.style.fontWeight = "bold";
    });

    function log(message) {
        $("log").textContent += message + "\n";
        $("log").scrollTop = $("log").scrollHeight;
    }

    function update() {
        const finished = index >= numbers.length;

        $("number").textContent =
            numbers[index] ||
            (numbers.length
                ? "Tamamlandı"
                : "Liste bekleniyor");

        $("success").textContent = completed;
        $("failed").textContent = skipped;
        $("remaining").textContent =
            numbers.length - index;

        $("progress").max = numbers.length || 1;
        $("progress").value = index;

        $("search").disabled = finished;
        $("done").disabled = finished || !searched;
        $("skip").disabled = finished;

        $("status").textContent =
            `${index}/${numbers.length} işlendi`;

        if (started && index > 0) {
            const seconds =
                (performance.now() - started) / 1000;

            const speed = Math.round(
                index * 60 / Math.max(seconds, 1)
            );

            $("speed").textContent =
                `${speed} kişi/dakika`;
        }
    }

    function searchCurrent() {
        if (!numbers[index]) return;

        searched = false;

        try {
            const input = getInput();

            const setter =
                Object.getOwnPropertyDescriptor(
                    HTMLInputElement.prototype,
                    "value"
                ).set;

            input.focus();
            setter.call(input, numbers[index]);

            input.dispatchEvent(
                new Event("input", {
                    bubbles: true
                })
            );

            if (!started) {
                started = performance.now();
            }

            searched = true;
            update();

            $("status").textContent =
                `${index + 1}/${numbers.length} — Kişiyi seç`;

        } catch (e) {
            cachedInput = null;
            update();
            $("status").textContent = e.message;
        }
    }

    function loadList(text) {
        const raw = text
            .split(/[\n\r\t;,]+/)
            .map(s => s.trim())
            .filter(Boolean);

        const valid = raw
            .map(normalize)
            .filter(Boolean);

        numbers = [...new Set(valid)];

        index = 0;
        completed = 0;
        skipped = 0;
        searched = false;
        cachedInput = null;
        started = 0;

        $("log").textContent = "";
        $("speed").textContent = "0 kişi/dakika";

        update();

        log("WhatsApp Hybrid V1.1");
        log("TR / EN dil desteği aktif");
        log(`Toplam: ${numbers.length}`);
        log(`Mükerrer: ${valid.length - numbers.length}`);
        log(`Geçersiz: ${raw.length - valid.length}`);
        log("----------------------");

        $("status").textContent =
            `${numbers.length} numara hazır.`;
    }

    $("load").onclick = async () => {
        try {
            loadList(
                await navigator.clipboard.readText()
            );
        } catch {
            $("status").textContent =
                "Pano erişimi sağlanamadı.";
        }
    };

    $("manual").onclick = () => {
        const text = prompt("Numaraları yapıştır:");
        if (text) loadList(text);
    };

    $("search").onclick = searchCurrent;

    function advance(selected) {
        if (!numbers[index]) return;
        if (selected && !searched) return;

        if (selected) {
            completed++;
            log(`✓ ${numbers[index]} — Seçildi`);
        } else {
            skipped++;
            log(`✗ ${numbers[index]} — Atlandı`);
        }

        index++;
        searched = false;
        update();

        if (index < numbers.length) {
            searchCurrent();
        } else {
            $("status").textContent =
                "Tamamlandı. WhatsApp'tan üyeleri onayla.";

            log("----------------------");
            log("Seçilen: " + completed);
            log("Atlanan: " + skipped);
        }
    }

    $("done").onclick = () => advance(true);
    $("skip").onclick = () => advance(false);

    $("remainingCopy").onclick = async () => {
        try {
            await navigator.clipboard.writeText(
                numbers.slice(index).join("\n")
            );

            $("status").textContent =
                `${numbers.length - index} numara kopyalandı.`;

        } catch {
            $("status").textContent =
                "Pano erişimi sağlanamadı.";
        }
    };

    $("report").onclick = async () => {
        try {
            await navigator.clipboard.writeText(
                $("log").textContent
            );

            $("status").textContent =
                "Rapor kopyalandı.";

        } catch {
            $("status").textContent =
                "Raporu elle kopyala.";
        }
    };

    $("close").onclick = () => panel.remove();

    update();

    console.log(
        "%c WhatsApp Hybrid V1.1 | TR / EN ",
        "background:#128C7E;color:white;padding:8px"
    );
})();
