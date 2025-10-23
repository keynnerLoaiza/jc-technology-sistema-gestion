const dataService = require('../config/dataService');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configuración de multer para archivos de hasta 30MB
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = 'uploads/tasks/';
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (error) {
            cb(error);
        }
    },
    filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}-${file.originalname}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { 
        fileSize: 30 * 1024 * 1024, // 30MB
        files: 5 // Máximo 5 archivos por tarea
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|zip|rar|xlsx|pptx/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Tipo de archivo no permitido'));
        }
    }
});

class TaskController {
    // Obtener todas las tareas o por proyecto
    static async getTasks(req, res) {
        try {
            const { projectId } = req.query;
            const result = await dataService.getTasks(projectId);
            
            if (result.success) {
                res.json({
                    success: true,
                    tasks: result.data,
                    source: result.source
                });
            } else {
                res.status(500).json({ success: false, error: 'Error obteniendo tareas' });
            }
        } catch (error) {
            console.error('Error in getTasks:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
    
    // Crear nueva tarea
    static async createTask(req, res) {
        try {
            const { title, description, projectId, assignedTo, priority, dueDate } = req.body;
            
            // Validaciones básicas
            if (!title || !projectId) {
                return res.status(400).json({
                    success: false,
                    error: 'Título y proyecto son requeridos'
                });
            }
            
            const taskData = {
                title,
                description: description || title,
                projectId: parseInt(projectId),
                assignedTo: assignedTo ? parseInt(assignedTo) : null,
                priority: priority || 'medium',
                dueDate: dueDate || null
            };
            
            const result = await dataService.createTask(taskData);
            
            if (result.success) {
                res.json({
                    success: true,
                    taskId: result.taskId,
                    message: 'Tarea creada exitosamente'
                });
            } else {
                res.status(500).json({ success: false, error: 'Error creando tarea' });
            }
        } catch (error) {
            console.error('Error in createTask:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
    
    // Actualizar estado de tarea
    static async updateTaskStatus(req, res) {
        try {
            const { taskId } = req.params;
            const { status } = req.body;
            
            // Mapeo de estados del frontend a IDs de la base de datos
            const statusMap = {
                'todo': 1,
                'in_progress': 2,
                'review': 3,
                'done': 4
            };
            
            const statusId = statusMap[status];
            if (!statusId) {
                return res.status(400).json({
                    success: false,
                    error: 'Estado de tarea inválido'
                });
            }
            
            const query = `
                UPDATE task_has_project 
                SET taskStatus_idtaskStatus = ?, 
                    endDate = ${status === 'done' ? 'NOW()' : 'NULL'}
                WHERE pojectTaskid = ?
            `;
            
            const result = await dataService.executeQuery(query, [statusId, taskId]);
            
            if (result.success) {
                res.json({
                    success: true,
                    message: 'Estado actualizado exitosamente'
                });
            } else {
                res.status(500).json({ success: false, error: 'Error actualizando estado' });
            }
        } catch (error) {
            console.error('Error in updateTaskStatus:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
    
    // Subir archivos a tarea (hasta 30MB)
    static async uploadTaskFiles(req, res) {
        try {
            const { taskId } = req.params;
            
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'No se subieron archivos'
                });
            }
            
            const uploadedFiles = [];
            
            for (const file of req.files) {
                // Guardar información del archivo en base de datos
                const fileData = {
                    filename: file.filename,
                    originalName: file.originalname,
                    size: file.size,
                    mimetype: file.mimetype,
                    path: file.path,
                    taskId: taskId,
                    uploadDate: new Date()
                };
                
                // Insertar en tabla de archivos (si existe)
                try {
                    const query = `
                        INSERT INTO task_files (task_has_project_id, filename, original_name, file_size, mime_type, file_path, upload_date)
                        VALUES (?, ?, ?, ?, ?, ?, NOW())
                    `;
                    
                    await dataService.executeQuery(query, [
                        taskId,
                        file.filename,
                        file.originalname,
                        file.size,
                        file.mimetype,
                        file.path
                    ]);
                } catch (dbError) {
                    console.log('File metadata not saved to DB (table may not exist):', dbError.message);
                }
                
                uploadedFiles.push({
                    filename: file.filename,
                    originalName: file.originalname,
                    size: file.size,
                    url: `/uploads/tasks/${file.filename}`
                });
            }
            
            res.json({
                success: true,
                files: uploadedFiles,
                message: `${uploadedFiles.length} archivo(s) subido(s) exitosamente`
            });
            
        } catch (error) {
            console.error('Error in uploadTaskFiles:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
    
    // Obtener archivos de una tarea
    static async getTaskFiles(req, res) {
        try {
            const { taskId } = req.params;
            
            const query = `
                SELECT filename, original_name, file_size, mime_type, upload_date
                FROM task_files 
                WHERE task_has_project_id = ?
                ORDER BY upload_date DESC
            `;
            
            const result = await dataService.executeQuery(query, [taskId]);
            
            if (result.success) {
                const files = result.data.map(file => ({
                    filename: file.filename,
                    originalName: file.original_name,
                    size: file.file_size,
                    mimeType: file.mime_type,
                    uploadDate: file.upload_date,
                    url: `/uploads/tasks/${file.filename}`
                }));
                
                res.json({ success: true, files });
            } else {
                res.json({ success: true, files: [] }); // Tabla puede no existir
            }
        } catch (error) {
            console.error('Error in getTaskFiles:', error);
            res.json({ success: true, files: [] }); // Fallback graceful
        }
    }
    
    // Eliminar tarea
    static async deleteTask(req, res) {
        try {
            const { taskId } = req.params;
            
            // Eliminar archivos asociados primero
            try {
                const filesQuery = 'SELECT file_path FROM task_files WHERE task_has_project_id = ?';
                const filesResult = await dataService.executeQuery(filesQuery, [taskId]);
                
                if (filesResult.success) {
                    for (const file of filesResult.data) {
                        try {
                            await fs.unlink(file.file_path);
                        } catch (fileError) {
                            console.log('Could not delete file:', file.file_path);
                        }
                    }
                }
                
                // Eliminar registros de archivos
                await dataService.executeQuery('DELETE FROM task_files WHERE task_has_project_id = ?', [taskId]);
            } catch (error) {
                console.log('File cleanup failed (table may not exist)');
            }
            
            // Eliminar asignaciones de usuarios
            await dataService.executeQuery('DELETE FROM sysuser_has_task_has_project WHERE task_has_project_pojectTaskid = ?', [taskId]);
            
            // Eliminar relación proyecto-tarea
            await dataService.executeQuery('DELETE FROM task_has_project WHERE pojectTaskid = ?', [taskId]);
            
            res.json({
                success: true,
                message: 'Tarea eliminada exitosamente'
            });
            
        } catch (error) {
            console.error('Error in deleteTask:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
    
    // Obtener estadísticas de tareas
    static async getTaskStats(req, res) {
        try {
            const { projectId } = req.query;
            
            let query = `
                SELECT 
                    ts.statusName,
                    COUNT(*) as count
                FROM task_has_project thp
                JOIN taskStatus ts ON thp.taskStatus_idtaskStatus = ts.idtaskStatus
            `;
            
            const params = [];
            
            if (projectId) {
                query += ' WHERE thp.project_idproject = ?';
                params.push(projectId);
            }
            
            query += ' GROUP BY ts.idtaskStatus, ts.statusName';
            
            const result = await dataService.executeQuery(query, params);
            
            if (result.success) {
                res.json({ success: true, stats: result.data });
            } else {
                res.status(500).json({ success: false, error: 'Error obteniendo estadísticas' });
            }
        } catch (error) {
            console.error('Error in getTaskStats:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
}

// Middleware de multer para rutas específicas
TaskController.uploadMiddleware = upload.array('files', 5);

module.exports = TaskController;