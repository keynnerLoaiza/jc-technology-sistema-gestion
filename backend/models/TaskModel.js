// backend/models/TaskModel.js - Solo Universidad
const dataService = require('../config/dataService');

class TaskModel {
    static async create(taskData) {
        try {
            // Crear tarea
            const taskResult = await dataService.executeQuery(
                'INSERT INTO task (description) VALUES (?)',
                [taskData.description || taskData.title]
            );
            
            const taskId = taskResult.data.insertId;
            
            // Asociar con proyecto si se proporciona
            if (taskData.projectId) {
                await dataService.executeQuery(
                    'INSERT INTO task_has_project (task_idtask, project_idproject, taskStatus_idtaskStatus) VALUES (?, ?, ?)',
                    [taskId, taskData.projectId, 1] // 1 = pendiente por defecto
                );
            }
            
            return { taskId, ...taskData };
        } catch (error) {
            console.error('Error creating task:', error);
            throw error;
        }
    }

    static async getByProject(projectId) {
        try {
            const result = await dataService.executeQuery(`
                SELECT t.*, thp.pojectTaskid, ts.statusName, thp.startDate, thp.endDate
                FROM task t
                JOIN task_has_project thp ON t.idtask = thp.task_idtask
                LEFT JOIN taskStatus ts ON thp.taskStatus_idtaskStatus = ts.idtaskStatus
                WHERE thp.project_idproject = ?
                ORDER BY thp.pojectTaskid DESC
            `, [projectId]);
            
            return result.data || [];
        } catch (error) {
            console.error('Error fetching project tasks:', error);
            return [];
        }
    }

    static async getAll() {
        try {
            return await dataService.getTasks();
        } catch (error) {
            console.error('Error fetching all tasks:', error);
            return { data: [] };
        }
    }

    static async update(taskId, updateData) {
        try {
            const fields = [];
            const params = [];
            
            if (updateData.description || updateData.title) {
                fields.push('description = ?');
                params.push(updateData.description || updateData.title);
            }
            
            if (fields.length > 0) {
                params.push(taskId);
                const query = `UPDATE task SET ${fields.join(', ')} WHERE idtask = ?`;
                await dataService.executeQuery(query, params);
            }
            
            return { success: true };
        } catch (error) {
            console.error('Error updating task:', error);
            throw error;
        }
    }

    static async updateStatus(taskId, status) {
        try {
            const statusMap = {
                'todo': 1,
                'in_progress': 2,
                'review': 3,
                'done': 4
            };
            
            const statusId = statusMap[status] || 1;
            
            const result = await dataService.executeQuery(
                'UPDATE task_has_project SET taskStatus_idtaskStatus = ? WHERE task_idtask = ?',
                [statusId, taskId]
            );
            
            return result;
        } catch (error) {
            console.error('Error updating task status:', error);
            throw error;
        }
    }

    static async assignUser(taskId, userId) {
        try {
            // Verificar si ya existe la asignación
            const existing = await dataService.executeQuery(
                'SELECT * FROM sysuser_has_task_has_project WHERE sysuser_idsysuser = ? AND task_has_project_task_idtask = ?',
                [userId, taskId]
            );
            
            if (existing.data && existing.data.length === 0) {
                await dataService.executeQuery(
                    'INSERT INTO sysuser_has_task_has_project (sysuser_idsysuser, task_has_project_task_idtask, task_has_project_project_idproject) VALUES (?, ?, (SELECT project_idproject FROM task_has_project WHERE task_idtask = ? LIMIT 1))',
                    [userId, taskId, taskId]
                );
            }
            
            return { success: true };
        } catch (error) {
            console.error('Error assigning task:', error);
            throw error;
        }
    }

    static async delete(taskId) {
        try {
            // Eliminar asignaciones de usuarios
            await dataService.executeQuery(
                'DELETE FROM sysuser_has_task_has_project WHERE task_has_project_task_idtask = ?',
                [taskId]
            );
            
            // Eliminar relación proyecto-tarea
            await dataService.executeQuery(
                'DELETE FROM task_has_project WHERE task_idtask = ?',
                [taskId]
            );
            
            // Eliminar tarea
            await dataService.executeQuery('DELETE FROM task WHERE idtask = ?', [taskId]);
            
            return { success: true };
        } catch (error) {
            console.error('Error deleting task:', error);
            throw error;
        }
    }
}

module.exports = TaskModel;