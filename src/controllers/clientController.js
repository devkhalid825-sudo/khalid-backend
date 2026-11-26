const prisma = require('../config/prisma');

const baseUrl = () => (process.env.BACKEND_URL || process.env.VITE_BACKEND_URL || `http://localhost:${process.env.PORT || 5003}`).replace(/\/+$/, '');
const buildUrl = (val) => {
  if (!val) return val;
  if (val.startsWith('http')) return val;
  return `${baseUrl()}${val.startsWith('/') ? val : `/${val}`}`;
};
// Store our own media as a relative path; keep external URLs intact.
const normalize = (val) => (val ? val.replace(/^https?:\/\/api\.elipsestudio\.com/, '') : val);

// Builds list/create/update/delete/reorder handlers for a model.
const makeCrud = (model, imageField, pick) => ({
  list: async (req, res) => {
    try {
      const rows = await prisma[model].findMany({ orderBy: { position: 'asc' } });
      res.json(rows.map((r) => ({ ...r, [imageField]: buildUrl(r[imageField]) })));
    } catch (e) { res.status(500).json({ message: e.message }); }
  },
  create: async (req, res) => {
    try {
      await prisma[model].updateMany({ data: { position: { increment: 1 } } });
      const row = await prisma[model].create({ data: { ...pick(req.body), position: 0 } });
      res.status(201).json(row);
    } catch (e) { res.status(500).json({ message: e.message }); }
  },
  update: async (req, res) => {
    try {
      const row = await prisma[model].update({ where: { id: parseInt(req.params.id) }, data: pick(req.body) });
      res.json(row);
    } catch (e) { res.status(500).json({ message: e.message }); }
  },
  remove: async (req, res) => {
    try {
      await prisma[model].delete({ where: { id: parseInt(req.params.id) } });
      res.json({ message: 'Deleted successfully' });
    } catch (e) { res.status(500).json({ message: e.message }); }
  },
  reorder: async (req, res) => {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) return res.status(400).json({ message: 'items array is required' });
      for (const it of items) {
        await prisma[model].update({ where: { id: parseInt(it.id) }, data: { position: parseInt(it.position) } });
      }
      res.json({ message: 'Reordered' });
    } catch (e) { res.status(500).json({ message: e.message }); }
  },
});

const clients = makeCrud('client', 'logo', (b) => ({
  name: b.name,
  logo: normalize(b.logo),
  logoWhite: !!b.logoWhite,
  industry: b.industry || null,
  blurb: b.blurb || null,
  caseStudySlug: b.caseStudySlug || null,
}));

const heroCards = makeCrud('clientHeroCard', 'image', (b) => ({
  image: normalize(b.image),
  label: b.label,
  caseStudySlug: b.caseStudySlug || null,
}));

module.exports = { clients, heroCards };
