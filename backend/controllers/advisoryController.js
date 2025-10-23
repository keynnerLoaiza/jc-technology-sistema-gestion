const AdvisoryModel = require('../models/AdvisoryModel');

class AdvisoryController {
    static async createAdvisory(req, res) {
        try {
            const { date, type, description, priority } = req.body;
            
            // Verificar disponibilidad
            const availability = await AdvisoryModel.checkAvailability(date, type);
            if (!availability.available) {
                return res.status(400).json({ 
                    success: false, 
                    msg: 'Fecha no disponible. Horarios ocupados.',
                    suggestions: availability.suggestions || []
                });
            }
            
            const advisoryData = {
                userId: req.user.id,
                date,
                type, // 'advisory' o 'audit'
                description,
                priority: priority || 'medium',
                status: 'pending'
            };
            
            const advisory = await AdvisoryModel.create(advisoryData);
            res.json({ success: true, advisory });
        } catch (error) {
            res.status(500).json({ success: false, msg: 'Error al crear solicitud' });
        }
    }

    static async checkAvailability(req, res) {
        try {
            const { date, type } = req.query;
            const availability = await AdvisoryModel.checkAvailability(date, type);
            res.json({ success: true, ...availability });
        } catch (error) {
            res.status(500).json({ success: false, msg: 'Error al verificar disponibilidad' });
        }
    }

    static async getUserAdvisories(req, res) {
        try {
            const userId = req.params.userId || req.user.id;
            const advisories = await AdvisoryModel.getByUser(userId);
            res.json({ success: true, advisories });
        } catch (error) {
            res.status(500).json({ success: false, msg: 'Error al obtener asesorías' });
        }
    }

    static async updateStatus(req, res) {
        try {
            const { advisoryId } = req.params;
            const { status } = req.body;
            
            const advisory = await AdvisoryModel.updateStatus(advisoryId, status);
            res.json({ success: true, advisory });
        } catch (error) {
            res.status(500).json({ success: false, msg: 'Error al actualizar estado' });
        }
    }

    static async getCalendar(req, res) {
        try {
            const { month, year } = req.query;
            const currentMonth = month || new Date().getMonth() + 1;
            const currentYear = year || new Date().getFullYear();
            
            const calendar = await AdvisoryModel.getCalendar(currentMonth, currentYear);
            res.json({ success: true, calendar });
        } catch (error) {
            res.status(500).json({ success: false, msg: 'Error al obtener calendario' });
        }
    }
}

module.exports = AdvisoryController;