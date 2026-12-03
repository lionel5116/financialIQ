const express = require('express');
const {
  listTravels,
  getTravel,
  createTravel,
  updateTravel,
  deleteTravel,
} = require('../controllers/travelsController');

const router = express.Router();

router.get('/', listTravels);
router.get('/:id', getTravel);
router.post('/', createTravel);
router.put('/:id', updateTravel);
router.delete('/:id', deleteTravel);

module.exports = router;
