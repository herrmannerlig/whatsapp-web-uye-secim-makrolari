(() => {
    if (document.getElementById("wa-turbo-v42")) return;

    const INPUT = 'input[role="textbox"][data-tab="3"]';
    const ROW = '[data-testid="cell-frame-container"][role="checkbox"]';
    const TITLE = '[data-testid="cell-frame-title"] span[title]';
    const SEARCH_LABELS = ["ad, numara", "search name, number"];

    const MAX_BATCH = 20;
    const MIN_WAIT = 600;
    const STABLE_TIME = 300;
    const MAX_WAIT = 4000;
    const CHECK_INTERVAL = 100;
    const CLICK_WAIT = 200;

    let numbers = [];
    let running = false;
    let paused = false;
    let stopped = false;
    let used = false;
    let cachedInput = null;

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const visible = el =>
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility === "visible";

    const normalize = v =>
        String(v).replace(/\D/g, "")
            .match(/^(?:0090|90|0)?(5\d{9})$/)?.[1] || null;

    function getInput() {
        if (cachedInput?.isConnected && visible(cachedInput)) {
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

    function search(number) {
        const input = getInput();

        const setter = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype, "value"
        ).set;

        input.focus();
        setter.call(input, number);
        input.dispatchEvent(
            new Event("input", { bubbles: true })
        );
    }

    function getRows() {
        const scope =
            getInput().closest('[role="dialog"]') || document;

        return [...scope.querySelectorAll(ROW)].filter(visible);
    }

    function getName(row) {
        return row.querySelector(TITLE)
            ?.getAttribute("title") || "";
    }

    function signature(rows) {
        return JSON.stringify(rows.map(getName));
    }

    async function checkpoint() {
        while (paused && !stopped) await sleep(100);
        return !stopped;
    }

    async function waitForResult(number, previous) {
        const start = performance.now();

        let last = previous;
        let changedAt = start;

        while (performance.now() - start < MAX_WAIT) {
            if (stopped) return null;

            if (getInput().value !== number) {
                throw new Error("Arama alanı değişti.");
            }

            const rows = getRows();
            const current = signature(rows);
            const now = performance.now();

            if (current !== last) {
                last = current;
                changedAt = now;
            }

            if (
                rows.length === 1 &&
                current !== previous &&
                getName(rows[0]) &&
                now - start >= MIN_WAIT &&
                now - changedAt >= STABLE_TIME
            ) {
                return rows[0];
            }

            await sleep(CHECK_INTERVAL);
        }

        return null;
    }

    const panel = document.createElement("div");
    panel.id = "wa-turbo-v42";

    panel.style.cssText = `
        position:fixed;
        top:20px;
        right:20px;
        width:345px;
        z-index:2147483647;
        background:#fff;
        color:#222;
        padding:16px;
        border-radius:12px;
        box-shadow:0 8px 40px #0005;
        font:14px Arial,sans-serif;
        max-height:90vh;
        overflow:auto;
        box-sizing:border-box;
    `;

    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between">
            <b style="font-size:19px;color:#128C7E">
                WhatsApp Turbo V4.2
            </b>
            <button id="close">✕</button>
        </div>

        <hr>

        <button id="paste" style="
            width:100%;background:#128C7E;color:white">
            Excel'den Panodan Al
        </button>

        <pre id="preview" style="
            height:75px;overflow:auto;background:#f4f4f4;
            padding:8px;font-size:12px">
Liste bekleniyor.</pre>

        <b id="count">0 numara</b>

        <div style="display:flex;justify-content:space-between;
                    align-items:center;margin:14px 0">
            <b>İşlem limiti</b>

            <select id="batch" style="
                background:white;color:#222;
                padding:8px;border:1px solid #ccc;
                border-radius:6px">
                <option value="5">5 kişi</option>
                <option value="10">10 kişi</option>
                <option value="15">15 kişi</option>
                <option value="20" selected>20 kişi</option>
            </select>
        </div>

        <div style="display:flex;gap:6px;margin:12px 0">
            <button id="start" style="
                flex:1;background:#128C7E;color:white">
                Başlat
            </button>

            <button id="pause" style="flex:1">
                Duraklat
            </button>

            <button id="stop" style="flex:1;color:#c00">
                Durdur
            </button>
        </div>

        <progress id="progress" value="0" max="20"
            style="width:100%;accent-color:#128C7E">
        </progress>

        <div id="status" style="margin:10px 0">
            Hazır.
        </div>

        <div style="display:flex;gap:6px;text-align:center">

            <div style="flex:1;background:#e7f5ec;
                        padding:10px;border-radius:6px">
                <b id="success" style="font-size:23px">0</b>
                <div>Tıklanan</div>
            </div>

            <div style="flex:1;background:#fce8e8;
                        padding:10px;border-radius:6px">
                <b id="failed" style="font-size:23px">0</b>
                <div>Atlanan</div>
            </div>

            <div style="flex:1;background:#eee;
                        padding:10px;border-radius:6px">
                <b id="remaining" style="font-size:23px">0</b>
                <div>Kalan</div>
            </div>

        </div>

        <div style="text-align:center;margin-top:14px">
            <b id="speed" style="
                font-size:22px;color:#128C7E">0</b>
            kişi/dakika
        </div>

        <div id="elapsed" style="
            text-align:center;font-size:12px;color:#777">
            Geçen süre: 0 sn
        </div>

        <pre id="log" style="
            height:140px;overflow:auto;background:#f4f4f4;
            padding:8px;font-size:11px;
            white-space:pre-wrap;border-radius:6px"></pre>

        <button id="remainingCopy" style="
            width:100%;background:#333;color:white">
            Kalan Numaraları Kopyala
        </button>

        <button id="report" style="
            width:100%;margin-top:6px">
            Raporu Kopyala
        </button>

        <div style="font-size:11px;color:#777;
                    text-align:center;margin-top:12px">
            Maksimum 20 işlem. Otomatik yeniden başlatma yok.
        </div>
    `;

    document.body.appendChild(panel);

    const $ = id => panel.querySelector("#" + id);

    panel.querySelectorAll("button").forEach(b => {
        b.style.padding = "9px";
        b.style.border = "1px solid #ddd";
        b.style.borderRadius = "6px";
        b.style.cursor = "pointer";
        b.style.fontWeight = "bold";
    });

    function log(text) {
        $("log").textContent += text + "\n";
        $("log").scrollTop = $("log").scrollHeight;
    }

    function updateList() {
        $("preview").textContent =
            numbers.join("\n") || "Bekleyen numara yok.";

        $("count").textContent =
            numbers.length + " bekleyen numara";

        $("remaining").textContent = numbers.length;
    }

    function loadList(text) {
        if (running || used) return;

        const raw = text
            .split(/[\n\r\t;,]+/)
            .map(v => v.trim())
            .filter(Boolean);

        const valid = raw.map(normalize).filter(Boolean);
        numbers = [...new Set(valid)];

        updateList();

        $("success").textContent = "0";
        $("failed").textContent = "0";
        $("speed").textContent = "0";
        $("progress").value = 0;
        $("log").textContent = "";

        $("status").textContent =
            `${numbers.length} numara hazır. ` +
            `${valid.length - numbers.length} mükerrer, ` +
            `${raw.length - valid.length} geçersiz.`;
    }

    $("paste").onclick = async () => {
        if (running || used) return;

        try {
            loadList(await navigator.clipboard.readText());
        } catch (e) {
            $("status").textContent =
                "Pano erişimine izin ver ve tekrar dene.";
        }
    };

    $("start").onclick = async () => {
        if (running || used || !numbers.length) return;

        try {
            getInput();
        } catch (e) {
            $("status").textContent = e.message;
            return;
        }

        const limit = Math.min(
            MAX_BATCH,
            Number($("batch").value) || MAX_BATCH
        );

        const queue = numbers.slice(0, limit);

        running = true;
        used = true;
        stopped = false;
        paused = false;

        let success = 0;
        let failed = 0;
        let processed = 0;

        const started = performance.now();

        $("start").disabled = true;
        $("paste").disabled = true;
        $("batch").disabled = true;

        $("progress").max = queue.length;
        $("progress").value = 0;
        $("log").textContent = "";

        log("Turbo V4.2 başladı.");
        log("İşlem limiti: " + limit);
        log("----------------------");

        try {
            for (const number of queue) {
                if (!(await checkpoint())) break;

                $("status").textContent =
                    `${processed + 1}/${queue.length} — ${number}`;

                const previous = signature(getRows());

                search(number);

                const row = await waitForResult(
                    number, previous
                );

                if (!(await checkpoint())) break;

                if (!row) {
                    failed++;
                    log(`⚠ ${number} — Belirsiz veya bulunamadı`);

                } else {
                    const name = getName(row);
                    const displayedNumber = normalize(name);

                    const checkbox = row.querySelector(
                        'input[type="checkbox"]'
                    );

                    const currentRows = getRows();

                    const validRow =
                        row.isConnected &&
                        currentRows.length === 1 &&
                        currentRows[0] === row &&
                        getInput().value === number &&
                        getName(row) === name;

                    if (!validRow) {
                        failed++;
                        log(`⚠ ${number} — Sonuç değişti`);

                    } else if (
                        checkbox?.checked ||
                        row.getAttribute("aria-checked") === "true"
                    ) {
                        log(`ℹ ${number} — Zaten seçili`);

                    } else if (
                        checkbox?.disabled ||
                        row.getAttribute("aria-disabled") === "true" ||
                        (displayedNumber &&
                         displayedNumber !== number)
                    ) {
                        failed++;
                        log(`⚠ ${number} — Eşleşmedi veya seçilemedi`);

                    } else {
                        row.click();
                        success++;
                        log(`✓ ${number} — ${name} — Tıklandı`);
                    }
                }

                processed++;

                const elapsed =
                    (performance.now() - started) / 1000;

                $("success").textContent = success;
                $("failed").textContent = failed;
                $("remaining").textContent =
                    numbers.length - processed;

                $("progress").value = processed;

                $("speed").textContent = Math.round(
                    processed * 60 / Math.max(elapsed, 1)
                );

                $("elapsed").textContent =
                    `Geçen süre: ${elapsed.toFixed(1)} sn`;

                await sleep(CLICK_WAIT);
            }

        } catch (e) {
            stopped = true;
            log("HATA: " + e.message);

        } finally {
            numbers = numbers.slice(processed);

            running = false;
            paused = false;

            $("pause").textContent = "Duraklat";
            $("pause").disabled = true;
            $("stop").disabled = true;

            // Bu oturumda ikinci aktarım başlatılmaz.
            $("start").disabled = true;
            $("start").textContent = "Bitti";

            updateList();

            log("----------------------");
            log("İşlenen: " + processed);
            log("Tıklanan: " + success);
            log("Atlanan: " + failed);
            log("Kalan: " + numbers.length);

            $("status").textContent = stopped
                ? "İşlem durduruldu."
                : "İşlem tamamlandı. Üyeleri kontrol et.";

            log("Otomatik yeniden başlatma kapalı.");
        }
    };

    $("pause").onclick = () => {
        if (!running) return;

        paused = !paused;

        $("pause").textContent =
            paused ? "Devam Et" : "Duraklat";
    };

    $("stop").onclick = () => {
        stopped = true;
        paused = false;
    };

    $("remainingCopy").onclick = async () => {
        if (running) {
            $("status").textContent =
                "Önce mevcut işlemi durdur.";
            return;
        }

        try {
            await navigator.clipboard.writeText(
                numbers.join("\n")
            );

            $("status").textContent =
                `${numbers.length} kalan numara kopyalandı.`;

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

            $("status").textContent = "Rapor kopyalandı.";

        } catch {
            $("status").textContent =
                "Raporu elle kopyala.";
        }
    };

    $("close").onclick = () => {
        if (running) {
            stopped = true;
            paused = false;
            return;
        }

        panel.remove();
    };

    console.log("WhatsApp Turbo V4.2 hazır.");
})();
