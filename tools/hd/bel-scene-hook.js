/* studio: keeps the parts HD.use registers, and lets HD say it is on (between 31a and the Belfry's files) */
window.__parts = {}; { const u = HD.use; HD.use = (id, name, o) => { window.__parts[name] = o; return u(id, name, o); }; HD.on = () => true; HD.ctx = () => window.__ctx || null; window.__BEL_SEA = 2; }
