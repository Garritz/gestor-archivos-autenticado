// controllers/fileController.js - Lógica de negocio para archivos
const fs = require('fs');
const path = require('path');

// Directorio para almacenar archivos
const UPLOAD_DIR = path.join(__dirname, '../uploads');

// Crear directorio si no existe
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Base de datos de archivos (metadata)
const filesDB = path.join(__dirname, '../data/files.json');

const readFilesDB = () => {
    try {
        if (!fs.existsSync(filesDB)) {
            fs.mkdirSync(path.dirname(filesDB), { recursive: true });
            fs.writeFileSync(filesDB, JSON.stringify([]));
        }
        const data = fs.readFileSync(filesDB, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
};

const saveFilesDB = (files) => {
    fs.writeFileSync(filesDB, JSON.stringify(files, null, 2));
};

// Subir archivo
exports.uploadFile = async (req, res) => {
    try {
        // Verificar que se haya enviado un archivo
        if (!req.files || Object.keys(req.files).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No se ha enviado ningún archivo'
            });
        }

        // Obtener el archivo (puede venir con cualquier nombre de campo)
        const uploadedFile = req.files.file || req.files[Object.keys(req.files)[0]];
        
        if (!uploadedFile) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo procesar el archivo. Asegúrate de usar el campo "file"'
            });
        }
        
        // Validar tamaño (50MB máximo)
        const maxSize = 50 * 1024 * 1024;
        if (uploadedFile.size > maxSize) {
            return res.status(400).json({
                success: false,
                message: 'El archivo excede el tamaño máximo permitido (50MB)'
            });
        }

        // Tipos de archivo permitidos
        const allowedTypes = [
            'image/jpeg', 'image/png', 'image/gif', 'image/webp',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain',
            'application/zip'
        ];

        if (!allowedTypes.includes(uploadedFile.mimetype)) {
            return res.status(400).json({
                success: false,
                message: 'Tipo de archivo no permitido',
                allowedTypes: ['jpg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'txt', 'zip']
            });
        }

        // Generar nombre único para el archivo
        const timestamp = Date.now();
        const fileExtension = path.extname(uploadedFile.name);
        const fileName = `${timestamp}-${uploadedFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        const filePath = path.join(UPLOAD_DIR, fileName);

        // Mover archivo al directorio de uploads
        await uploadedFile.mv(filePath);

        // Guardar metadata en la base de datos
        const filesData = readFilesDB();
        const fileMetadata = {
            id: timestamp.toString(),
            originalName: uploadedFile.name,
            fileName: fileName,
            mimeType: uploadedFile.mimetype,
            size: uploadedFile.size,
            uploadedBy: req.user.username,
            userId: req.user.id,
            uploadedAt: new Date().toISOString(),
            path: filePath
        };

        filesData.push(fileMetadata);
        saveFilesDB(filesData);

        res.status(201).json({
            success: true,
            message: 'Archivo subido exitosamente',
            data: {
                id: fileMetadata.id,
                originalName: fileMetadata.originalName,
                fileName: fileMetadata.fileName,
                size: fileMetadata.size,
                mimeType: fileMetadata.mimeType,
                uploadedAt: fileMetadata.uploadedAt
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al subir archivo',
            error: error.message
        });
    }
};

// Listar archivos del usuario
exports.listFiles = (req, res) => {
    try {
        const filesData = readFilesDB();
        
        // Filtrar archivos del usuario actual
        const userFiles = filesData
            .filter(file => file.userId === req.user.id)
            .map(({ path, ...fileData }) => fileData);

        res.status(200).json({
            success: true,
            count: userFiles.length,
            data: userFiles
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al listar archivos',
            error: error.message
        });
    }
};

// Descargar/obtener archivo
exports.getFile = (req, res) => {
    try {
        const { filename } = req.params;
        const filesData = readFilesDB();

        // Buscar archivo por nombre
        const file = filesData.find(f => f.fileName === filename);

        if (!file) {
            return res.status(404).json({
                success: false,
                message: 'Archivo no encontrado'
            });
        }

        // Verificar que el archivo pertenece al usuario
        if (file.userId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para acceder a este archivo'
            });
        }

        // Verificar que el archivo existe físicamente
        if (!fs.existsSync(file.path)) {
            return res.status(404).json({
                success: false,
                message: 'El archivo físico no existe en el servidor'
            });
        }

        // Enviar archivo
        res.download(file.path, file.originalName);

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener archivo',
            error: error.message
        });
    }
};

// Eliminar archivo
exports.deleteFile = (req, res) => {
    try {
        const { filename } = req.params;
        const filesData = readFilesDB();

        // Buscar archivo
        const fileIndex = filesData.findIndex(f => f.fileName === filename);

        if (fileIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Archivo no encontrado'
            });
        }

        const file = filesData[fileIndex];

        // Verificar permisos
        if (file.userId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para eliminar este archivo'
            });
        }

        // Eliminar archivo físico
        if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }

        // Eliminar metadata de la base de datos
        filesData.splice(fileIndex, 1);
        saveFilesDB(filesData);

        res.status(200).json({
            success: true,
            message: 'Archivo eliminado exitosamente'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar archivo',
            error: error.message
        });
    }
};