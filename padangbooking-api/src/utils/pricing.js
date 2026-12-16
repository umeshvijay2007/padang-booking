function calculatePrice(config, fieldId, day, start, options = {}) {
    if (typeof config === "string") {
        config = JSON.parse(config);
    }

    const field = config.fields.find(f => f.id === fieldId);

    if (!field || field.active === false) {
        throw new Error("Court is not available");
    }

    const date = new Date(day + "T00:00:00Z");

    if (!Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== day) {
        throw new Error("Invalid booking date");
    }

    const weekday = date.getUTCDay();
    const type = config.types[field.type];
    const grid = type?.grid?.[weekday] || {};

    const starts = Object.keys(grid)
        .map(Number)
        .filter(s => Number(grid[s]) > 0)
        .sort((a, b) => a - b);

    const index = starts.indexOf(start);

    if (index === -1) {
        throw new Error("Invalid booking slot");
    }

    const end = starts[index + 1] ??
        (start + (index > 0
            ? start - starts[index - 1]
            : 120));

    const blocked = (config.blocks || []).some(b =>
        b.field === fieldId &&
        b.day === day &&
        (b.start == null || b.start === start)
    );

    if (blocked) {
        throw new Error("Court is blocked");
    }

    const base = Number(grid[start]);

    let disc = null;

    const applyDiscount = (kind, rule) => {
        const pct = Number(rule.pct);

        if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
            throw new Error("Invalid discount configuration");
        }

        const amt = Math.round(base * pct / 100);

        if (!disc || amt > disc.amt) {
            disc = {
                kind,
                name: rule.name,
                pct,
                amt
            };
        }
    };

    // Membership discount
    const membership = options.membership;

    if (membership &&
        membership.from <= day &&
        membership.until >= day) {

        const tier = (config.tiers || [])
            .find(t => t.id === membership.tier);

        if (tier &&
            tier.types.includes(field.type) &&
            start >= tier.from &&
            start < tier.to &&
            (!tier.quota || options.memberUsed < tier.quota)) {

            applyDiscount("member", tier);
        }
    }

    // Off-peak discount
    for (const rule of config.offpeak || []) {
        if (rule.days.includes(weekday) &&
            rule.types.includes(field.type) &&
            start >= rule.from &&
            start < rule.to) {

            applyDiscount("offpeak", rule);
        }
    }

    let total = base - (disc?.amt || 0);

    // Promotional discount
    let promo = null;

    if (options.code) {
        const code = String(options.code).trim().toUpperCase();

        const p = (config.promos || []).find(x =>
            x.code.toUpperCase() === code
        );

        if (!p || !p.on ||
            p.until < options.today ||
            p.used >= p.max) {

            throw new Error("Invalid or expired promo code");
        }

        const value = Number(p.value);

        if (!Number.isFinite(value) || value < 0 ||
            (p.kind === "pct" && value > 100)) {
            throw new Error("Invalid promo configuration");
        }

        const amt = Math.min(total,
            p.kind === "pct"
                ? Math.round(total * value / 100)
                : value
        );

        promo = { code: p.code, amt };
        total -= amt;
    }

    // Additional charges
    const extras = [];
    const answers = options.answers || {};

    for (const q of config.questions || []) {
        if (!q.on || q.type !== "yesno" ||
            !(Number(q.fee) > 0)) {
            continue;
        }

        if (q.id === "ref" &&
            type.refFrom != null &&
            start >= type.refFrom) {
            continue;
        }

        if (answers[q.id] === true) {
            extras.push({
                label: q.id === "ball" ? "Ball" :
                    q.id === "ref" ? "Referee" :
                        q.label.replace(/\?$/, ""),
                fee: Number(q.fee)
            });

            total += Number(q.fee);
        }
    }

    return {
        base,
        disc,
        promo,
        extras,
        total,
        start,
        end,
        deposit: Math.min(Number(config.deposit), total)
    };
}

module.exports = { calculatePrice };