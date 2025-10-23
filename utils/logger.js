// utils/logger.js - Sistema de logging mejorado
const fs = require('fs');
const path = require('path');

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '..', 'logs');
    this.ensureLogDirectory();
    this.levels = {
      ERROR: 0,
      WARN: 1,
      INFO: 2,
      DEBUG: 3
    };
    this.currentLevel = process.env.LOG_LEVEL || 'INFO';
  }

  ensureLogDirectory() {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true });
      }
    } catch (error) {
      console.error('Error creando directorio de logs:', error.message);
    }
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...meta,
      pid: process.pid,
      hostname: require('os').hostname()
    };
    return JSON.stringify(logEntry);
  }

  shouldLog(level) {
    return this.levels[level] <= this.levels[this.currentLevel];
  }

  writeToFile(level, formattedMessage) {
    try {
      const date = new Date().toISOString().split('T')[0];
      const filename = `${date}-${level.toLowerCase()}.log`;
      const filepath = path.join(this.logDir, filename);
      
      fs.appendFileSync(filepath, formattedMessage + '\n');
    } catch (error) {
      console.error('Error escribiendo log:', error.message);
    }
  }

  log(level, message, meta = {}) {
    if (!this.shouldLog(level)) return;

    const formattedMessage = this.formatMessage(level, message, meta);
    
    // Escribir a consola
    console.log(formattedMessage);
    
    // Escribir a archivo
    this.writeToFile(level, formattedMessage);
  }

  error(message, meta = {}) {
    this.log('ERROR', message, meta);
  }

  warn(message, meta = {}) {
    this.log('WARN', message, meta);
  }

  info(message, meta = {}) {
    this.log('INFO', message, meta);
  }

  debug(message, meta = {}) {
    this.log('DEBUG', message, meta);
  }

  // Método para limpiar logs antiguos
  cleanOldLogs(daysToKeep = 30) {
    try {
      const files = fs.readdirSync(this.logDir);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      files.forEach(file => {
        const filePath = path.join(this.logDir, file);
        const stats = fs.statSync(filePath);
        
        if (stats.mtime < cutoffDate) {
          fs.unlinkSync(filePath);
          this.info(`Log antiguo eliminado: ${file}`);
        }
      });
    } catch (error) {
      this.error('Error limpiando logs antiguos:', { error: error.message });
    }
  }
}

// Singleton instance
const logger = new Logger();

// Limpiar logs antiguos al iniciar
logger.cleanOldLogs();

module.exports = logger;