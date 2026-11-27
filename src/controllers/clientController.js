const prisma = require('../config/prisma');

const { buildUrl, normalize, parseId, handleError } = require('../utils/mediaUrl');

// Builds list/create/update/delete/reorder handlers for a model.
const makeCrud = (model, imageField, pick) => {
  const formatRow = (row) => ({ ...row, [imageField]: buildUrl(row[imageField]) });

  return {
    list: async (req, res) => {
      try {
        const rows = await prisma[model].findMany({ orderBy: { position: 'asc' } });
        res.json(rows.map(formatRow));
      } catch (e) { handleError(res, e); }
    },
    create: async (req, res) => {
      try {
        const data = pick(req.body || {});
        const [, row] = await prisma.$transaction([
          prisma[model].updateMany({ data: { position: { increment: 1 } } }),
          prisma[model].create({ data: { ...data, position: 0 } }),
        ]);
        res.status(201).json(formatRow(row));
      } catch (e) { handleError(res, e); }
    },
    update: async (req, res) => {
      try {
        const id = parseId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Invalid ID' });
        const data = pick(req.body || {});
        const row = await prisma[model].update({ where: { id }, data });
        res.json(formatRow(row));
      } catch (e) { handleError(res, e); }
    },
    remove: async (req, res) => {
      try {
        const id = parseId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Invalid ID' });
        await prisma[model].delete({ where: { id } });
        res.json({ message: 'Deleted successfully' });
      } catch (e) { handleError(res, e); }
    },
    reorder: async (req, res) => {
      try {
        const { items } = req.body || {};
        if (!Array.isArray(items)) return res.status(400).json({ message: 'items array is required' });
        const parsed = items.map((it) => ({ id: parseId(it?.id), position: parseInt(it?.position, 10) }));
        if (parsed.some((it) => !it.id || Number.isNaN(it.position))) {
          return res.status(400).json({ message: 'Each reorder item must have valid numeric id and position' });
        }
        await prisma.$transaction(
          parsed.map((it) => prisma[model].update({ where: { id: it.id }, data: { position: it.position } }))
        );
        res.json({ message: 'Reordered' });
      } catch (e) { handleError(res, e); }
    },
  };
};

const clients = makeCrud('client', 'logo', (b) => {
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const logo = normalize(b.logo);
  const caseStudySlug = typeof b.caseStudySlug === 'string' ? b.caseStudySlug.trim() || null : null;
  if (!name) throw { status: 400, message: 'Client name is required' };
  if (!logo) throw { status: 400, message: 'Client logo is required' };
  if (caseStudySlug && caseStudySlug.length > 191) {
    throw { status: 400, message: 'Redirect URL / Case study slug must be 191 characters or fewer' };
  }
  return {
    name,
    logo,
    logoWhite: !!b.logoWhite,
    industry: typeof b.industry === 'string' ? b.industry.trim() || null : null,
    blurb: typeof b.blurb === 'string' ? b.blurb.trim() || null : null,
    caseStudySlug,
  };
});

const heroCards = makeCrud('clientHeroCard', 'image', (b) => {
  const label = typeof b.label === 'string' ? b.label.trim() : '';
  const image = normalize(b.image);
  const caseStudySlug = typeof b.caseStudySlug === 'string' ? b.caseStudySlug.trim() || null : null;
  if (!label) throw { status: 400, message: 'Hero card label is required' };
  if (!image) throw { status: 400, message: 'Hero card image is required' };
  if (caseStudySlug && caseStudySlug.length > 191) {
    throw { status: 400, message: 'Redirect URL / Case study slug must be 191 characters or fewer' };
  }
  return {
    image,
    label,
    caseStudySlug,
  };
});

module.exports = { clients, heroCards };
