const prisma = require('../config/prisma');

const normalize = (val) => {
  if (!val || typeof val !== 'string') return val;
  const trimmed = val.trim();
  // Keep YouTube URLs and text logo markers intact.
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be') || trimmed.startsWith('logo-text:')) return trimmed;
  return trimmed.replace(/^https?:\/\/(?:api\.elipsestudio\.com|elipsestudio\.com|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)/i, '');
};

const getReviews = async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({ orderBy: { position: 'asc' } });
    const baseUrl = (process.env.BACKEND_URL || process.env.API_URL || process.env.VITE_BACKEND_URL || `http://localhost:${process.env.PORT || 5003}`).replace(/\/+$/, '');
    const buildUrl = (val) => {
      if (!val || typeof val !== 'string') return val;
      if (val.startsWith('http') || val.startsWith('logo-text:') || val.startsWith('data:') || val.startsWith('blob:')) return val;
      const p = val.startsWith('/') ? val : `/${val}`;
      return `${baseUrl}${p}`;
    };
    const reviewsWithUrls = reviews.map(r => ({
      ...r,
      video: r.video ? buildUrl(r.video) : r.video,
      logo: r.logo ? buildUrl(r.logo) : r.logo,
    }));
    res.json(reviewsWithUrls);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createReview = async (req, res) => {
  try {
    const { clientName, company, projectName, projectLink, video, logo, logoWhite, quote, designation } = req.body;
    await prisma.review.updateMany({ data: { position: { increment: 1 } } });
    const review = await prisma.review.create({
      data: {
        clientName,
        company: company || null,
        projectName: projectName || null,
        projectLink: projectLink || null,
        video: normalize(video),
        logo: logo ? normalize(logo) : null,
        logoWhite: !!logoWhite,
        quote: quote || null,
        designation: designation || null,
        position: 0,
      },
    });
    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { clientName, company, projectName, projectLink, video, logo, logoWhite, quote, designation } = req.body;
    const review = await prisma.review.update({
      where: { id: parseInt(id) },
      data: {
        clientName,
        company: company || null,
        projectName: projectName || null,
        projectLink: projectLink || null,
        video: normalize(video),
        logo: logo ? normalize(logo) : null,
        logoWhite: !!logoWhite,
        quote: quote || null,
        designation: designation || null,
      },
    });
    res.json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteReview = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return res.status(404).json({ message: 'Review not found' });
    await prisma.review.delete({ where: { id } });
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const reorderReviews = async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ message: 'items array is required' });
    }
    for (const item of items) {
      await prisma.review.update({
        where: { id: parseInt(item.id) },
        data: { position: parseInt(item.position) },
      });
    }
    const allReviews = await prisma.review.findMany({ orderBy: { position: 'asc' } });
    res.json(allReviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getReviews, createReview, updateReview, deleteReview, reorderReviews };
