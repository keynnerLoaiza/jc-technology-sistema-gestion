// backend/models/ProjectModel.js - Solo Universidad
const dataService = require('../config/dataService');

class ProjectModel {
  static async getAll() {
    try {
      return await dataService.getProjects();
    } catch (error) {
      throw new Error(`Error fetching projects: ${error.message}`);
    }
  }

  static async getById(id) {
    try {
      const result = await dataService.executeQuery(
        'SELECT * FROM project WHERE idproject = ?',
        [id]
      );
      return result.data && result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      throw new Error(`Error fetching project ${id}: ${error.message}`);
    }
  }

  static async create(projectData) {
    try {
      if (!projectData.name && !projectData.nombre && !projectData.projectName) {
        throw new Error('Project name is required');
      }
      
      return await dataService.createProject(projectData);
    } catch (error) {
      throw new Error(`Error creating project: ${error.message}`);
    }
  }

  static async update(id, projectData) {
    try {
      const fields = [];
      const params = [];
      
      if (projectData.projectName || projectData.name) {
        fields.push('projectName = ?');
        params.push(projectData.projectName || projectData.name);
      }
      if (projectData.description) {
        fields.push('description = ?');
        params.push(projectData.description);
      }
      if (projectData.startDate) {
        fields.push('startDate = ?');
        params.push(projectData.startDate);
      }
      if (projectData.endDate) {
        fields.push('endDate = ?');
        params.push(projectData.endDate);
      }
      
      if (fields.length === 0) {
        throw new Error('No fields to update');
      }
      
      params.push(id);
      const query = `UPDATE project SET ${fields.join(', ')} WHERE idproject = ?`;
      
      return await dataService.executeQuery(query, params);
    } catch (error) {
      throw new Error(`Error updating project ${id}: ${error.message}`);
    }
  }

  static async delete(id) {
    try {
      return await dataService.executeQuery('DELETE FROM project WHERE idproject = ?', [id]);
    } catch (error) {
      throw new Error(`Error deleting project ${id}: ${error.message}`);
    }
  }

  static async getTasks(projectId) {
    try {
      const result = await dataService.executeQuery(`
        SELECT t.*, thp.pojectTaskid, ts.statusName
        FROM task t
        JOIN task_has_project thp ON t.idtask = thp.task_idtask
        LEFT JOIN taskStatus ts ON thp.taskStatus_idtaskStatus = ts.idtaskStatus
        WHERE thp.project_idproject = ?
        ORDER BY thp.pojectTaskid DESC
      `, [projectId]);
      
      return result.data || [];
    } catch (error) {
      throw new Error(`Error fetching tasks for project ${projectId}: ${error.message}`);
    }
  }

  static async createTask(projectId, taskData) {
    try {
      // Crear tarea
      const taskResult = await dataService.executeQuery(
        'INSERT INTO task (description) VALUES (?)',
        [taskData.description || taskData.title]
      );
      
      const taskId = taskResult.data.insertId;
      
      // Asociar con proyecto
      await dataService.executeQuery(
        'INSERT INTO task_has_project (task_idtask, project_idproject, taskStatus_idtaskStatus) VALUES (?, ?, ?)',
        [taskId, projectId, 1] // 1 = pendiente por defecto
      );
      
      return { taskId, projectId };
    } catch (error) {
      throw new Error(`Error creating task for project ${projectId}: ${error.message}`);
    }
  }

  static async updateTask(projectId, taskId, taskData) {
    try {
      const fields = [];
      const params = [];
      
      if (taskData.description || taskData.title) {
        fields.push('description = ?');
        params.push(taskData.description || taskData.title);
      }
      
      if (fields.length > 0) {
        params.push(taskId);
        const query = `UPDATE task SET ${fields.join(', ')} WHERE idtask = ?`;
        await dataService.executeQuery(query, params);
      }
      
      // Actualizar estado si se proporciona
      if (taskData.status) {
        const statusMap = { 'todo': 1, 'in_progress': 2, 'review': 3, 'done': 4 };
        const statusId = statusMap[taskData.status] || 1;
        
        await dataService.executeQuery(
          'UPDATE task_has_project SET taskStatus_idtaskStatus = ? WHERE task_idtask = ? AND project_idproject = ?',
          [statusId, taskId, projectId]
        );
      }
      
      return { success: true };
    } catch (error) {
      throw new Error(`Error updating task ${taskId}: ${error.message}`);
    }
  }

  static async deleteTask(projectId, taskId) {
    try {
      // Eliminar relación proyecto-tarea
      await dataService.executeQuery(
        'DELETE FROM task_has_project WHERE task_idtask = ? AND project_idproject = ?',
        [taskId, projectId]
      );
      
      // Eliminar tarea si no tiene más relaciones
      await dataService.executeQuery(
        'DELETE FROM task WHERE idtask = ? AND NOT EXISTS (SELECT 1 FROM task_has_project WHERE task_idtask = ?)',
        [taskId, taskId]
      );
      
      return { success: true };
    } catch (error) {
      throw new Error(`Error deleting task ${taskId}: ${error.message}`);
    }
  }
}

module.exports = ProjectModel;