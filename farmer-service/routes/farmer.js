// routes/farmer.js
const express = require('express');
const router = express.Router();
const Farmer = require('../models/Farmer');
const farmerAuth = require('../middleware/auth');

// Get farmer profile
router.get('/profile', farmerAuth, async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }
    
    res.json(farmer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create/Update farmer profile
router.post('/profile', farmerAuth, async (req, res) => {
  try {
    const {
      name,
      phone,
      farmDetails,
      bankDetails,
      preferences
    } = req.body;
    
    let farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (farmer) {
      // Update existing profile
      farmer.name = name || farmer.name;
      farmer.phone = phone || farmer.phone;
      if (farmDetails) farmer.farmDetails = { ...farmer.farmDetails, ...farmDetails };
      if (bankDetails) farmer.bankDetails = { ...farmer.bankDetails, ...bankDetails };
      if (preferences) farmer.preferences = { ...farmer.preferences, ...preferences };
      
      await farmer.save();
    } else {
      // Create new profile
      farmer = await Farmer.create({
        userId: req.user.id,
        name: name || req.user.name,
        email: req.user.email,
        phone,
        farmDetails,
        bankDetails,
        preferences
      });
    }
    
    res.json(farmer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload document
router.post('/documents', farmerAuth, async (req, res) => {
  try {
    const { type, documentUrl, documentNumber } = req.body;
    
    const farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }
    
    farmer.documents.push({
      type,
      documentUrl,
      documentNumber,
      isVerified: false
    });
    
    await farmer.save();
    
    res.json(farmer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard statistics
router.get('/dashboard', farmerAuth, async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ userId: req.user.id });
    
    if (!farmer) {
      return res.status(404).json({ error: 'Farmer profile not found' });
    }
    
    res.json({
      statistics: farmer.statistics,
      isVerified: farmer.isVerified,
      profileCompleteness: calculateProfileCompleteness(farmer)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function
function calculateProfileCompleteness(farmer) {
  let score = 0;
  const total = 100;
  
  if (farmer.name) score += 10;
  if (farmer.email) score += 10;
  if (farmer.phone) score += 10;
  if (farmer.farmDetails?.farmName) score += 15;
  if (farmer.farmDetails?.address?.city) score += 15;
  if (farmer.bankDetails?.accountNumber) score += 20;
  if (farmer.documents?.length > 0) score += 20;
  
  return { score, total, percentage: (score / total) * 100 };
}

module.exports = router;

