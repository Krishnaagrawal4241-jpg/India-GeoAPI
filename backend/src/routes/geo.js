const express = require('express');
const router = express.Router();

// Get all states
router.get('/states', async (req, res) => {
    try {
        const states = await req.prisma.state.findMany({
            select: {
                id: true,
                code: true,
                name: true
            },
            orderBy: { name: 'asc' }
        });
        res.json(states);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch states' });
    }
});

// Get districts for a given state
router.get('/states/:stateId/districts', async (req, res) => {
    const { stateId } = req.params;
    try {
        const districts = await req.prisma.district.findMany({
            where: { stateId: parseInt(stateId) },
            select: {
                id: true,
                code: true,
                name: true
            },
            orderBy: { name: 'asc' }
        });
        res.json(districts);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch districts' });
    }
});

// Get sub-districts for a given district
router.get('/districts/:districtId/subdistricts', async (req, res) => {
    const { districtId } = req.params;
    try {
        const subDistricts = await req.prisma.subDistrict.findMany({
            where: { districtId: parseInt(districtId) },
            select: {
                id: true,
                code: true,
                name: true
            },
            orderBy: { name: 'asc' }
        });
        res.json(subDistricts);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch sub-districts' });
    }
});

// Get villages for a given sub-district
router.get('/subdistricts/:subDistrictId/villages', async (req, res) => {
    const { subDistrictId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    try {
        const villages = await req.prisma.village.findMany({
            where: { subDistrictId: parseInt(subDistrictId) },
            select: {
                id: true,
                code: true,
                name: true
            },
            orderBy: { name: 'asc' },
            skip: (parseInt(page) - 1) * parseInt(limit),
            take: parseInt(limit)
        });
        
        // Also get total count for pagination
        const total = await req.prisma.village.count({
            where: { subDistrictId: parseInt(subDistrictId) }
        });

        res.json({
            data: villages,
            meta: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch villages' });
    }
});

// Search villages by name
router.get('/villages/search', async (req, res) => {
    const { q, limit = 10 } = req.query;
    if (!q || q.length < 3) {
        return res.status(400).json({ error: 'Search query must be at least 3 characters long' });
    }

    try {
        // Find villages matching name.
        const villages = await req.prisma.village.findMany({
            where: {
                name: {
                    contains: q,
                    mode: 'insensitive' // Requires PostgreSQL
                }
            },
            take: parseInt(limit),
            include: {
                subDistrict: {
                    include: {
                        district: {
                            include: {
                                state: true
                            }
                        }
                    }
                }
            }
        });
        
        // Format response for frontend/dropdowns
        const formatted = villages.map(v => ({
            id: v.id,
            name: v.name,
            code: v.code,
            hierarchy: `${v.name}, ${v.subDistrict.name}, ${v.subDistrict.district.name}, ${v.subDistrict.district.state.name}, India`
        }));

        res.json(formatted);
    } catch (error) {
        res.status(500).json({ error: 'Failed to search villages' });
    }
});

// Get overall stats
router.get('/stats', async (req, res) => {
    try {
        const [villages, subdistricts, districts, states] = await Promise.all([
            req.prisma.village.count(),
            req.prisma.subDistrict.count(),
            req.prisma.district.count(),
            req.prisma.state.count(),
        ]);
        res.json({ villages, subdistricts, districts, states, requests: 1205342 });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

module.exports = router;
