const prisma = require('../config/prisma');
const { buildUrl, normalize, parseId, handleError } = require('../utils/mediaUrl');

const formatReview = (r) => ({
  ...r,
  video: r.video ? buildUrl(r.video) : r.video,
  logo: r.logo ? buildUrl(r.logo) : r.logo,
});

// Validates + cleans the request body. Throws {status,message} on bad input.
const pickReview = (b = {}) => {
  const clientName = typeof b.clientName === 'string' ? b.clientName.trim() : '';
  const video = normalize(b.video);
  if (!clientName) throw { status: 400, message: 'Client name is required' };
  if (!video) throw { status: 400, message: 'Review video is required' };
  return {
    clientName,
    company: b.company || null,
    projectName: b.projectName || null,
    projectLink: b.projectLink || null,
    video,
    logo: b.logo ? normalize(b.logo) : null,
    logoWhite: !!b.logoWhite,
    quote: b.quote || null,
    designation: b.designation || null,
  };
};

const getReviews = async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({ orderBy: { position: 'asc' } });
    res.json(reviews.map(formatReview));
  } catch (error) {
    handleError(res, error);
  }
};

const createReview = async (req, res) => {
  try {
    const data = pickReview(req.body);
    const [, review] = await prisma.$transaction([
      prisma.review.updateMany({ data: { position: { increment: 1 } } }),
      prisma.review.create({ data: { ...data, position: 0 } }),
    ]);
    res.status(201).json(formatReview(review));
  } catch (error) {
    handleError(res, error);
  }
};

const updateReview = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid ID' });
    const data = pickReview(req.body);
    const review = await prisma.review.update({ where: { id }, data });
    res.json(formatReview(review));
  } catch (error) {
    handleError(res, error);
  }
};

const deleteReview = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid ID' });
    await prisma.review.delete({ where: { id } });
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    if (error?.code === 'P2025') return res.status(404).json({ message: 'Review not found' });
    handleError(res, error);
  }
};

const reorderReviews = async (req, res) => {
  try {
    const { items } = req.body || {};
    if (!Array.isArray(items)) {
      return res.status(400).json({ message: 'items array is required' });
    }
    const parsed = items.map((it) => ({ id: parseId(it?.id), position: parseInt(it?.position, 10) }));
    if (parsed.some((it) => !it.id || Number.isNaN(it.position))) {
      return res.status(400).json({ message: 'Each reorder item must have valid numeric id and position' });
    }
    await prisma.$transaction(
      parsed.map((it) => prisma.review.update({ where: { id: it.id }, data: { position: it.position } }))
    );
    const allReviews = await prisma.review.findMany({ orderBy: { position: 'asc' } });
    res.json(allReviews.map(formatReview));
  } catch (error) {
    handleError(res, error);
  }
};

module.exports = { getReviews, createReview, updateReview, deleteReview, reorderReviews };
