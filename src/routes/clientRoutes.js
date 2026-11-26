const express = require('express');
const router = express.Router();
const { clients, heroCards } = require('../controllers/clientController');
const { protect } = require('../middleware/authMiddleware');

// Hero cards (declared first so '/hero-cards' is not read as an :id)
router.get('/hero-cards', heroCards.list);
router.post('/hero-cards', protect, heroCards.create);
router.put('/hero-cards/reorder', protect, heroCards.reorder);
router.put('/hero-cards/:id', protect, heroCards.update);
router.delete('/hero-cards/:id', protect, heroCards.remove);

router.get('/', clients.list);
router.post('/', protect, clients.create);
router.put('/reorder', protect, clients.reorder);
router.put('/:id', protect, clients.update);
router.delete('/:id', protect, clients.remove);

module.exports = router;
