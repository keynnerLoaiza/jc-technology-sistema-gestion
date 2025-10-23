// backend/models/AdvisoryModel.js - Solo Universidad
const dataService = require('../config/dataService');

class AdvisoryModel {
    static async create(advisoryData) {
        try {
            const result = await dataService.executeQuery(
                'INSERT INTO advisories (type, title, description, date, time, user_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
                [
                    advisoryData.type || 'advisory',
                    advisoryData.title || 'Asesoría',
                    advisoryData.description || '',
                    advisoryData.date,
                    advisoryData.time,
                    advisoryData.user_id || advisoryData.userId,
                    advisoryData.status || 'pending'
                ]
            );
            
            return { id: result.data.insertId, ...advisoryData };
        } catch (error) {
            // Si la tabla no existe, crear asesoría mock
            const mockAdvisory = {
                id: Date.now(),
                ...advisoryData,
                status: advisoryData.status || 'pending',
                created_at: new Date().toISOString()
            };
            
            console.warn('Advisories table not available, created mock advisory:', mockAdvisory);
            return mockAdvisory;
        }
    }

    static async checkAvailability(date, type = 'advisory') {
        try {
            const result = await dataService.executeQuery(
                'SELECT COUNT(*) as count FROM advisories WHERE date = ? AND type = ?',
                [date, type]
            );
            
            const count = result.data && result.data.length > 0 ? result.data[0].count : 0;
            
            // Máximo 5 asesorías por día
            return { available: count < 5, slots_available: 5 - count };
        } catch (error) {
            console.error('Error checking availability:', error);
            return { available: true, slots_available: 5 };
        }
    }

    static async getByUser(userId) {
        try {
            const result = await dataService.executeQuery(
                'SELECT * FROM advisories WHERE user_id = ? ORDER BY date DESC, time DESC',
                [userId]
            );
            
            return result.data || [];
        } catch (error) {
            console.error('Error fetching user advisories:', error);
            return [];
        }
    }

    static async getAll() {
        try {
            const result = await dataService.executeQuery(
                'SELECT * FROM advisories ORDER BY date DESC, time DESC'
            );
            
            return result.data || [];
        } catch (error) {
            console.error('Error fetching all advisories:', error);
            return [];
        }
    }

    static async updateStatus(advisoryId, status) {
        try {
            const result = await dataService.executeQuery(
                'UPDATE advisories SET status = ? WHERE id = ?',
                [status, advisoryId]
            );
            
            return result;
        } catch (error) {
            console.error('Error updating advisory status:', error);
            throw error;
        }
    }

    static async getCalendar(month, year) {
        try {
            const result = await dataService.executeQuery(
                'SELECT date, COUNT(*) as count FROM advisories WHERE MONTH(date) = ? AND YEAR(date) = ? GROUP BY date',
                [month, year]
            );
            
            return result.data || [];
        } catch (error) {
            console.error('Error fetching calendar:', error);
            return [];
        }
    }

    static async delete(advisoryId) {
        try {
            return await dataService.executeQuery('DELETE FROM advisories WHERE id = ?', [advisoryId]);
        } catch (error) {
            throw new Error(`Error deleting advisory ${advisoryId}: ${error.message}`);
        }
    }
}

module.exports = AdvisoryModel;